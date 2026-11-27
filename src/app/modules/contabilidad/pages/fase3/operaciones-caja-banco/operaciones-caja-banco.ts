import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../../core/services/sucursal-context.service';
import { MATRIZ_ACCESO_FASE3 } from '../../../../../core/config/acceso.config';
import {
  CajaDto,
  CuentaBancariaDto,
  MovimientoBancarioDto,
  OperacionCajaBancoDto,
  OperacionCajaBancoRespuestaDto,
} from '../../../../../core/models/finanzas';
import { AuthService } from '../../../../../core/services/auth';
import {
  BancosTesoreriaService,
  CajaFondoFijoService,
  CuentasBancariasService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import {
  etiquetaCuentaBancaria,
  fechaHoyIso,
  normalizarReferencia,
} from '../../../../../shared/utils/finanzas-fase3.util';

@Component({
  selector: 'app-operaciones-caja-banco',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './operaciones-caja-banco.html',
})
export class OperacionesCajaBanco implements OnInit {
  private readonly bancosService = inject(BancosTesoreriaService);
  private readonly cajaService = inject(CajaFondoFijoService);
  private readonly cuentasService = inject(CuentasBancariasService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly etiquetaCuenta = etiquetaCuentaBancaria;
  readonly rolesOperar = [...MATRIZ_ACCESO_FASE3.CAJA_BANCO_OPERAR];

  tipoOperacion: 'DEPOSITO' | 'RETIRO' = 'DEPOSITO';
  cajas: CajaDto[] = [];
  cuentasBancarias: CuentaBancariaDto[] = [];
  movimientosCajaBanco: MovimientoBancarioDto[] = [];
  resultado: OperacionCajaBancoRespuestaDto | null = null;

  cargando = false;
  procesando = false;
  confirmando = false;
  mensajeError = '';
  mensajeExito = '';

  form = {
    cajaId: null as number | null,
    cuentaBancariaId: null as number | null,
    fecha: fechaHoyIso(),
    importe: null as number | null,
    referencia: '',
    concepto: '',
  };

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () =>
        (Boolean(this.form.cajaId) || Boolean(this.form.importe) || Boolean(this.form.referencia.trim())) &&
        !this.procesando,
      this.destroyRef,
    );

    this.recargar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = '';
          this.cajas = [];
          this.movimientosCajaBanco = [];
          this.form.cajaId = null;
          this.confirmando = false;
          this.resultado = null;
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          forkJoin({
            cajas: this.cajaService.listarCajas(sucursalId).pipe(catchError(() => of([]))),
            cuentas: this.cuentasService.listar().pipe(catchError(() => of([]))),
            movimientos: this.bancosService.listarMovimientosBancarios().pipe(catchError(() => of([]))),
          }).pipe(
            finalize(() => {
              this.cargando = false;
              this.cdr.detectChanges();
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res) => {
          this.cajas = res.cajas;
          this.cuentasBancarias = res.cuentas;
          this.movimientosCajaBanco = res.movimientos.filter((m) => {
            const texto = `${m.tipoMovimiento} ${m.documentoOrigenTipo}`.toUpperCase();
            return texto.includes('CAJA') || texto.includes('DEPOSITO') || texto.includes('RETIRO');
          });
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });

    this.sucursalContext
      .alcanceConsulta$('POR_SUCURSAL')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => this.recargar$.next(ctx.sucursalId));
  }

  get tieneRolOperar(): boolean {
    return this.auth.tieneRol(...MATRIZ_ACCESO_FASE3.CAJA_BANCO_OPERAR);
  }

  get movimientosFiltrados(): MovimientoBancarioDto[] {
    const clave = this.tipoOperacion === 'DEPOSITO' ? 'DEPOSITO' : 'RETIRO';
    return this.movimientosCajaBanco.filter((m) => {
      const texto = `${m.tipoMovimiento} ${m.documentoOrigenTipo}`.toUpperCase();
      return texto.includes(clave);
    });
  }

  get cajasAbiertas(): CajaDto[] {
    return this.cajas.filter((c) => c.estado === 'Activa' && Boolean(c.sesionAbiertaId));
  }

  get cuentasActivas(): CuentaBancariaDto[] {
    const caja = this.cajasAbiertas.find((c) => c.cajaId === Number(this.form.cajaId));
    return this.cuentasBancarias.filter(
      (cb) => cb.habilitado && (!caja || cb.monedaCodigo === caja.monedaCodigo),
    );
  }

  get cuentasBancariasActivas(): CuentaBancariaDto[] {
    return this.cuentasBancarias.filter((cb) => cb.habilitado);
  }

  etiquetaCuentaPorId(id: number): string {
    const cb = this.cuentasBancarias.find((x) => x.cuentaBancariaId === id);
    return cb ? etiquetaCuentaBancaria(cb) : `Cuenta #${id}`;
  }

  get formularioValido(): boolean {
    return Boolean(
      this.form.cajaId &&
        this.form.cuentaBancariaId &&
        this.form.importe &&
        Number(this.form.importe) > 0 &&
        normalizarReferencia(this.form.referencia).length >= 2 &&
        this.form.concepto.trim().length >= 2,
    );
  }

  cargarCatalogos(): void {
    this.recargar$.next(this.sucursalContext.sucursalActivaId());
  }

  ejecutarOperacion(): void {
    if (!this.formularioValido || this.procesando) return;

    const dto: OperacionCajaBancoDto = {
      cajaId: Number(this.form.cajaId),
      cuentaBancariaId: Number(this.form.cuentaBancariaId),
      fecha: this.form.fecha || null,
      importe: Number(this.form.importe),
      referencia: normalizarReferencia(this.form.referencia),
      concepto: this.form.concepto.trim(),
    };

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    const peticion =
      this.tipoOperacion === 'DEPOSITO'
        ? this.bancosService.registrarDepositoCajaBanco(dto)
        : this.bancosService.registrarRetiroBancoCaja(dto);

    peticion
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (res) => {
          this.resultado = res;
          this.form.importe = null;
          this.form.referencia = '';
          this.form.concepto = '';
          this.mensajeExito = `${res.operacion} ejecutado correctamente. Asiento generado: ${res.numeroAsiento} (${res.estadoAsiento}).`;
          this.cargarCatalogos();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  puedeContabilizar(): boolean {
    return this.auth.tieneRol('CONTADOR', 'CONTADOR_GENERAL', 'ACCESO_GENERAL_PRUEBAS');
  }
}
