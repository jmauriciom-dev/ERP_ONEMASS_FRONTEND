import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../../core/services/sucursal-context.service';
import { SucursalCatalogo } from '../../../../../core/models/compras/catalogos';
import { CuentaBancariaDto, MovimientoBancarioDto } from '../../../../../core/models/finanzas';
import { CatalogosService } from '../../../../../core/services/compras/catalogos.service';
import {
  BancosTesoreriaService,
  CuentasBancariasService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import {
  etiquetaCuentaBancaria,
  exportarTablaCsv,
} from '../../../../../shared/utils/finanzas-fase3.util';

@Component({
  selector: 'app-movimientos-bancarios',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FormatoMonedaPipe],
  templateUrl: './movimientos-bancarios.html',
})
export class MovimientosBancarios implements OnInit {
  private readonly bancosService = inject(BancosTesoreriaService);
  private readonly cuentasService = inject(CuentasBancariasService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly etiquetaCuenta = etiquetaCuentaBancaria;

  movimientos: MovimientoBancarioDto[] = [];
  cuentasBancarias: CuentaBancariaDto[] = [];
  sucursales: SucursalCatalogo[] = [];
  seleccionado: MovimientoBancarioDto | null = null;

  cargando = false;
  mensajeError = '';

  filtros = {
    cuentaBancariaId: null as number | null,
    desde: '',
    hasta: '',
    tipoMovimiento: '',
    busqueda: '',
  };
  pagina = 1;
  readonly tamanoPagina = 15;

  ngOnInit(): void {
    this.recargar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = '';
          this.movimientos = [];
          this.seleccionado = null;
          this.pagina = 1;
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          forkJoin({
            movimientos: this.bancosService.listarMovimientosBancarios({
              cuentaBancariaId: this.filtros.cuentaBancariaId,
              desde: this.filtros.desde || null,
              hasta: this.filtros.hasta || null,
              sucursalId,
            }),
            cuentas: this.cuentasService.listar().pipe(catchError(() => of([]))),
            sucursales: this.catalogosService.sucursales().pipe(catchError(() => of([]))),
          }).pipe(
            catchError((err) => {
              this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
              return EMPTY;
            }),
            finalize(() => {
              this.cargando = false;
              this.cdr.detectChanges();
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((res) => {
        this.movimientos = res.movimientos;
        this.cuentasBancarias = res.cuentas;
        this.sucursales = res.sucursales;
        this.pagina = 1;
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => this.recargar$.next(ctx.sucursalId));
  }

  get movimientosFiltrados(): MovimientoBancarioDto[] {
    const q = this.filtros.busqueda.trim().toLowerCase();
    return this.movimientos.filter((m) => {
      if (this.filtros.tipoMovimiento && m.tipoMovimiento !== this.filtros.tipoMovimiento) {
        return false;
      }
      if (q) {
        const txt = [
          m.codigo,
          m.referencia,
          m.descripcion,
          m.documentoOrigenTipo,
          String(m.documentoOrigenId),
        ]
          .join(' ')
          .toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    });
  }

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.movimientosFiltrados.length / this.tamanoPagina));
  }

  get movimientosPaginados(): MovimientoBancarioDto[] {
    const pag = Math.min(this.pagina, this.totalPaginas);
    const ini = (pag - 1) * this.tamanoPagina;
    return this.movimientosFiltrados.slice(ini, ini + this.tamanoPagina);
  }

  get totalCargos(): number {
    return this.movimientosFiltrados.reduce((acc, m) => acc + m.cargo, 0);
  }

  get totalAbonos(): number {
    return this.movimientosFiltrados.reduce((acc, m) => acc + m.abono, 0);
  }

  cargarTodo(): void {
    this.recargar$.next(this.sucursalContext.sucursalConsultaEfectivaId());
  }

  consultarMovimientos(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.bancosService
      .listarMovimientosBancarios({
        cuentaBancariaId: this.filtros.cuentaBancariaId,
        desde: this.filtros.desde || null,
        hasta: this.filtros.hasta || null,
        sucursalId: this.sucursalContext.sucursalConsultaEfectivaId(),
      })
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (lista) => {
          this.movimientos = lista;
          this.pagina = 1;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  verDetalle(m: MovimientoBancarioDto): void {
    this.bancosService.obtenerMovimientoBancarioPorId(m.movimientoBancarioId).subscribe({
      next: (det) => {
        this.seleccionado = det;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
        this.cdr.detectChanges();
      },
    });
  }

  nombreCuenta(cuentaId: number): string {
    const cb = this.cuentasBancarias.find((c) => c.cuentaBancariaId === cuentaId);
    return cb ? this.etiquetaCuenta(cb) : `Cuenta #${cuentaId}`;
  }

  nombreSucursal(id: number): string {
    return this.sucursales.find((s) => s.id === id)?.codigo ?? `#${id}`;
  }

  exportarCsv(): void {
    exportarTablaCsv(
      ['Código', 'Cuenta', 'Fecha', 'Tipo', 'Cargo', 'Abono', 'Moneda', 'Referencia', 'Origen', 'Estado'],
      this.movimientosFiltrados.map((m) => [
        m.codigo,
        this.nombreCuenta(m.cuentaBancariaId),
        m.fechaOperacion,
        m.tipoMovimiento,
        m.cargo.toFixed(2),
        m.abono.toFixed(2),
        m.monedaCodigo,
        m.referencia,
        `${m.documentoOrigenTipo} #${m.documentoOrigenId}`,
        m.estado,
      ]),
      'movimientos-bancarios.csv',
    );
  }
}
