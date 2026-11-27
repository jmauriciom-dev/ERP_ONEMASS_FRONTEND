import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, Subject, switchMap, tap } from 'rxjs';
import { CuentaPorPagarListaDto } from '../../../../core/models/finanzas';
import { CuentasPorPagarService, ErrorFinanzasService } from '../../../../core/services/finanzas';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-cuentas-por-pagar-lista',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FormatoMonedaPipe],
  templateUrl: './cuentas-por-pagar-lista.html',
  styleUrl: './cuentas-por-pagar-lista.css',
})
export class CuentasPorPagarLista implements OnInit {
  private readonly service = inject(CuentasPorPagarService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<void>();

  cuentas: CuentaPorPagarListaDto[] = [];
  textoFiltro = '';
  estadoFiltro = '';
  vencimientoFiltro = 'todas';
  cargando = false;
  mensajeError = '';
  requiereRecargar = false;

  ngOnInit(): void {
    this.recargar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = '';
          this.requiereRecargar = false;
          this.cuentas = [];
          this.cdr.detectChanges();
        }),
        switchMap(() =>
          this.service.listar().pipe(
            catchError((error) => {
              const det = this.errorService.procesarError(error);
              this.mensajeError = det.mensaje;
              this.requiereRecargar = det.requiereRecargar;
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
      .subscribe((respuesta) => {
        this.cuentas = Array.isArray(respuesta) ? respuesta : [];
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.recargar$.next();
      });
  }

  listar(): void {
    this.recargar$.next();
  }

  get cuentasFiltradas(): CuentaPorPagarListaDto[] {
    const texto = this.textoFiltro.trim().toLowerCase();
    const hoy = this.inicioDelDia(new Date());
    const limite = new Date(hoy);
    limite.setDate(limite.getDate() + 7);

    return this.cuentas.filter(cuenta => {
      const coincideTexto =
        !texto ||
        cuenta.codigo.toLowerCase().includes(texto) ||
        cuenta.proveedorNombre.toLowerCase().includes(texto) ||
        cuenta.proveedorRuc.toLowerCase().includes(texto) ||
        cuenta.comprobante.toLowerCase().includes(texto);

      const coincideEstado = !this.estadoFiltro || cuenta.estado === this.estadoFiltro;

      const vencimiento = this.inicioDelDia(new Date(cuenta.fechaVencimiento));
      const coincideVencimiento =
        this.vencimientoFiltro === 'todas' ||
        (this.vencimientoFiltro === 'vencidas' && this.estaVencida(cuenta)) ||
        (this.vencimientoFiltro === 'proximas' &&
          !this.estaVencida(cuenta) &&
          cuenta.saldoPendiente > 0 &&
          cuenta.estado !== 'Pagada' &&
          vencimiento >= hoy &&
          vencimiento <= limite);

      return coincideTexto && coincideEstado && coincideVencimiento;
    });
  }

  get estados(): string[] {
    return [...new Set(this.cuentas.map(cuenta => cuenta.estado))];
  }

  estaVencida(cuenta: CuentaPorPagarListaDto | null | undefined): boolean {
    if (!cuenta) return false;
    if (cuenta.habilitado === false) return false;
    if (cuenta.estado === 'Pagada') return false;
    if (!cuenta.saldoPendiente || cuenta.saldoPendiente <= 0) return false;
    if (!cuenta.fechaVencimiento) return false;

    const vencimiento = this.inicioDelDia(new Date(cuenta.fechaVencimiento));
    const hoy = this.inicioDelDia(new Date());
    return vencimiento < hoy;
  }

  esVencida(cuenta: CuentaPorPagarListaDto): boolean {
    return this.estaVencida(cuenta);
  }

  identificarCuenta(_indice: number, cuenta: CuentaPorPagarListaDto): number {
    return cuenta.cuentaPorPagarId;
  }

  claseEstado(estado: string, bloqueada: boolean): string {
    return obtenerClaseBadgeEstado(estado, bloqueada);
  }

  private inicioDelDia(fecha: Date): Date {
    const f = new Date(fecha);
    f.setHours(0, 0, 0, 0);
    return f;
  }
}
