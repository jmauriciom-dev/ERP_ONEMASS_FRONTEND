import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { MATRIZ_ACCESO_FASE3 } from '../../../../../core/config/acceso.config';
import { SucursalCatalogo } from '../../../../../core/models/compras/catalogos';
import {
  ArqueoDenominacionDto,
  CajaDto,
  CajaSesionDto,
  CerrarCajaDto,
  CrearCajaDto,
  CuentaContableDto,
} from '../../../../../core/models/finanzas';
import { AuthService } from '../../../../../core/services/auth';
import { CatalogosService } from '../../../../../core/services/compras/catalogos.service';
import {
  CajaFondoFijoService,
  CuentasContablesService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { ContextoSucursalFinanzasService } from '../../../../../core/services/finanzas/contexto-sucursal-finanzas.service';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import {
  calcularSubtotalDenominacion,
  calcularTotalDenominaciones,
  DENOMINACIONES_PEN,
  exportarTablaCsv,
  normalizarReferencia,
} from '../../../../../shared/utils/finanzas-fase3.util';

@Component({
  selector: 'app-cajas-operacion',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './cajas-operacion.html',
})
export class CajasOperacion implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly cajaService = inject(CajaFondoFijoService);
  private readonly cuentasContablesService = inject(CuentasContablesService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly contextoSucursal = inject(ContextoSucursalFinanzasService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<{ sucursalId: number | null; seleccionarId?: number }>();
  private paramIdInicial?: number;

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly calcularSubtotal = calcularSubtotalDenominacion;
  readonly rolesMaestro = [...MATRIZ_ACCESO_FASE3.CAJAS_MAESTRO_ESCRITURA];
  readonly rolesOperar = [...MATRIZ_ACCESO_FASE3.CAJAS_OPERAR];

  cajas: CajaDto[] = [];
  sesiones: CajaSesionDto[] = [];
  cuentasContables: CuentaContableDto[] = [];
  sucursales: SucursalCatalogo[] = [];

  cajaSeleccionada: CajaDto | null = null;
  sesionSeleccionada: CajaSesionDto | null = null;
  tabActiva: 'apertura' | 'movimientos' | 'arqueo' | 'cierre' = 'movimientos';

  cargando = false;
  cargandoSesiones = false;
  procesando = false;
  errorConcurrencia = false;
  mensajeError = '';
  mensajeExito = '';

  mostrarCrearCaja = false;
  avisoCuentasContables = '';
  nuevaCaja: CrearCajaDto = {
    codigo: '',
    nombre: '',
    sucursalId: 0,
    monedaCodigo: 'PEN',
    cuentaContableId: 0,
    responsableUsuarioId: null,
    toleranciaDiferencia: 5.0,
  };

  formApertura = { saldoInicial: 0, observacion: '' };
  confirmandoApertura = false;

  formMovimiento = {
    tipoMovimiento: 'INGRESO',
    esIngreso: true,
    importe: null as number | null,
    referencia: '',
    concepto: '',
  };
  confirmandoMovimiento = false;

  lineasArqueo: ArqueoDenominacionDto[] = DENOMINACIONES_PEN.map((d) => ({
    denominacion: d,
    cantidad: 0,
  }));
  arqueoOtrosMedios = 0;
  arqueoObservacion = '';
  confirmandoArqueo = false;

  formCierre = {
    saldoContado: 0,
    motivoDiferencia: '',
    observacion: '',
  };
  confirmandoCierre = false;

  ngOnInit(): void {
    this.contextoSucursal.registrarProtectorCambios?.(
      () =>
        (this.mostrarCrearCaja && Boolean(this.nuevaCaja.codigo.trim() || this.nuevaCaja.nombre.trim())) ||
        this.confirmandoApertura ||
        this.confirmandoMovimiento ||
        this.confirmandoArqueo ||
        this.confirmandoCierre,
      this.destroyRef,
    );

    const paramId = Number(this.route.snapshot.paramMap.get('id'));
    this.paramIdInicial = paramId > 0 ? paramId : undefined;

    this.recargar$
      .pipe(
        tap(({ sucursalId }) => {
          this.cargando = true;
          this.mensajeError = '';
          this.errorConcurrencia = false;
          this.cajas = [];
          this.sesiones = [];
          this.cajaSeleccionada = null;
          this.sesionSeleccionada = null;
          this.mostrarCrearCaja = false;
          this.confirmandoApertura = false;
          this.confirmandoMovimiento = false;
          this.confirmandoArqueo = false;
          this.confirmandoCierre = false;
          if (sucursalId && sucursalId > 0) {
            this.nuevaCaja.sucursalId = sucursalId;
          }
          this.cdr.detectChanges();
        }),
        switchMap(({ sucursalId, seleccionarId }) =>
          forkJoin({
            cajas: this.cajaService.listarCajas(sucursalId).pipe(catchError(() => of([]))),
            sucursales: this.catalogosService.sucursales().pipe(catchError(() => of([]))),
            seleccionarId: of(seleccionarId),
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
          this.sucursales = res.sucursales;

          if (!this.nuevaCaja.sucursalId && this.sucursalesOperables.length > 0) {
            this.nuevaCaja.sucursalId = this.sucursalesOperables[0].sucursalId;
          }

          const idObjetivo = res.seleccionarId;
          if (idObjetivo) {
            const encontrada = this.cajas.find((c) => c.cajaId === idObjetivo);
            if (encontrada) {
              this.seleccionarCaja(encontrada);
            }
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });

    if (typeof this.contextoSucursal.alcanceConsulta$ === 'function') {
      this.contextoSucursal
        .alcanceConsulta$('POR_SUCURSAL')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((ctx) => {
          const sel = this.paramIdInicial;
          this.paramIdInicial = undefined;
          this.recargar$.next({ sucursalId: ctx.sucursalId, seleccionarId: sel });
        });
    } else {
      const sel = this.paramIdInicial;
      this.paramIdInicial = undefined;
      this.recargar$.next({ sucursalId: this.contextoSucursal.sucursalActivaId(), seleccionarId: sel });
    }
  }

  get sesionAbierta(): CajaSesionDto | null {
    return this.sesiones.find((s) => s.estado === 'Abierta' || s.estado === 'EnCierre') ?? null;
  }

  get tieneSesionAbierta(): boolean {
    return Boolean(this.cajaSeleccionada?.sesionAbiertaId || this.sesionAbierta);
  }

  get cuentasCaja1011(): CuentaContableDto[] {
    const filtradas = this.cuentasContables.filter(
      (c) => c.permiteMovimiento && c.habilitado && c.codigo.startsWith('101'),
    );
    return filtradas.length > 0
      ? filtradas
      : this.cuentasContables.filter((c) => c.permiteMovimiento && c.habilitado);
  }

  get efectivoContadoPreview(): number {
    return calcularTotalDenominaciones(this.lineasArqueo);
  }

  get totalContadoPreview(): number {
    return Math.round((this.efectivoContadoPreview + (Number(this.arqueoOtrosMedios) || 0)) * 100) / 100;
  }

  get diferenciaArqueoPreview(): number {
    const teorico = this.sesionAbierta?.saldoTeorico ?? this.cajaSeleccionada?.saldoTeoricoActual ?? 0;
    return Math.round((this.totalContadoPreview - teorico) * 100) / 100;
  }

  get diferenciaCierrePreview(): number {
    const teorico = this.sesionAbierta?.saldoTeorico ?? 0;
    return Math.round(((Number(this.formCierre.saldoContado) || 0) - teorico) * 100) / 100;
  }

  get cierreSuperaTolerancia(): boolean {
    const tol = this.cajaSeleccionada?.toleranciaDiferencia ?? 0;
    return Math.abs(this.diferenciaCierrePreview) > tol;
  }

  get faltaMotivoCierre(): boolean {
    return this.diferenciaCierrePreview !== 0 && !this.formCierre.motivoDiferencia.trim();
  }

  get puedeCerrarSesion(): boolean {
    return Boolean(
      this.cajaSeleccionada &&
        this.sesionAbierta &&
        !this.faltaMotivoCierre &&
        !this.procesando,
    );
  }

  get sucursalesOperables(): { sucursalId: number; etiqueta: string }[] {
    const autorizadas = this.contextoSucursal.sucursales();
    if (autorizadas.length > 0 && !this.contextoSucursal.tieneAlcanceGlobalOperacion()) {
      return autorizadas
        .filter((s) => s.puedeOperar)
        .map((s) => ({ sucursalId: s.sucursalId, etiqueta: `${s.codigo} - ${s.nombre}` }));
    }
    return this.sucursales
      .filter((s) => s.activo)
      .map((s) => ({ sucursalId: s.id, etiqueta: `${s.codigo} - ${s.nombre}` }));
  }

  cargarCajas(seleccionarId?: number): void {
    const sucursalId = this.contextoSucursal.sucursalActivaId();
    this.recargar$.next({
      sucursalId,
      seleccionarId: seleccionarId ?? this.cajaSeleccionada?.cajaId,
    });
  }

  seleccionarCaja(caja: CajaDto): void {
    this.cajaSeleccionada = caja;
    this.confirmandoApertura = false;
    this.confirmandoMovimiento = false;
    this.confirmandoArqueo = false;
    this.confirmandoCierre = false;
    this.errorConcurrencia = false;
    this.cargarSesiones(caja.cajaId);
  }

  cargarSesiones(cajaId: number): void {
    this.cargandoSesiones = true;
    this.cajaService
      .listarSesionesCaja(cajaId)
      .pipe(
        finalize(() => {
          this.cargandoSesiones = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (sesiones) => {
          this.sesiones = sesiones;
          const abierta = this.sesionAbierta;
          this.sesionSeleccionada = abierta ?? sesiones[0] ?? null;
          if (abierta) {
            this.formCierre.saldoContado = abierta.saldoTeorico;
          } else {
            this.tabActiva = sesiones.length > 0 ? 'movimientos' : 'apertura';
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  toggleCrearCaja(): void {
    this.mostrarCrearCaja = !this.mostrarCrearCaja;
    if (!this.mostrarCrearCaja || this.cuentasContables.length > 0) return;

    this.avisoCuentasContables = '';
    this.cuentasContablesService.listar().subscribe({
      next: (cuentas) => {
        this.cuentasContables = cuentas;
        if (!this.nuevaCaja.cuentaContableId && this.cuentasCaja1011.length > 0) {
          this.nuevaCaja.cuentaContableId = this.cuentasCaja1011[0].cuentaContableId;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.avisoCuentasContables =
          'Tu rol no tiene lectura sobre /api/cuentas-contables; ingresa manualmente el ID de cuenta contable (1011).';
        this.cdr.detectChanges();
      },
    });
  }

  crearCaja(): void {
    if (
      this.procesando ||
      this.nuevaCaja.codigo.trim().length < 2 ||
      this.nuevaCaja.nombre.trim().length < 2 ||
      !this.nuevaCaja.sucursalId ||
      !this.nuevaCaja.cuentaContableId
    ) {
      return;
    }

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.cajaService
      .crearCaja({
        ...this.nuevaCaja,
        codigo: this.nuevaCaja.codigo.trim().toUpperCase(),
        nombre: this.nuevaCaja.nombre.trim(),
        sucursalId: Number(this.nuevaCaja.sucursalId),
        cuentaContableId: Number(this.nuevaCaja.cuentaContableId),
        responsableUsuarioId: this.nuevaCaja.responsableUsuarioId
          ? Number(this.nuevaCaja.responsableUsuarioId)
          : null,
        toleranciaDiferencia: Number(this.nuevaCaja.toleranciaDiferencia) || 0,
      })
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (creada) => {
          this.cajas = [...this.cajas, creada];
          this.mostrarCrearCaja = false;
          this.nuevaCaja.codigo = '';
          this.nuevaCaja.nombre = '';
          this.mensajeExito = `Caja ${creada.codigo} creada correctamente.`;
          this.seleccionarCaja(creada);
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  abrirCaja(): void {
    if (!this.cajaSeleccionada || this.tieneSesionAbierta || this.procesando) return;

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.cajaService
      .abrirCaja(this.cajaSeleccionada.cajaId, {
        saldoInicial: Number(this.formApertura.saldoInicial) || 0,
        observacion: this.formApertura.observacion.trim() || null,
      })
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoApertura = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (sesion) => {
          this.formApertura = { saldoInicial: 0, observacion: '' };
          this.mensajeExito = `Sesión #${sesion.cajaSesionId} abierta correctamente.`;
          this.tabActiva = 'movimientos';
          this.cargarCajas(this.cajaSeleccionada?.cajaId);
        },
        error: (err) => {
          const det = this.errorService.procesarError(err);
          this.mensajeError = det.mensaje;
          this.cdr.detectChanges();
        },
      });
  }

  alCambiarTipoMovimiento(): void {
    if (this.formMovimiento.tipoMovimiento === 'INGRESO') {
      this.formMovimiento.esIngreso = true;
    } else if (this.formMovimiento.tipoMovimiento === 'EGRESO') {
      this.formMovimiento.esIngreso = false;
    }
  }

  registrarMovimiento(): void {
    if (
      !this.cajaSeleccionada ||
      !this.sesionAbierta ||
      this.procesando ||
      !this.formMovimiento.importe ||
      this.formMovimiento.importe <= 0 ||
      normalizarReferencia(this.formMovimiento.referencia).length < 2 ||
      this.formMovimiento.concepto.trim().length < 2
    ) {
      return;
    }

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.cajaService
      .registrarMovimientoCaja(this.cajaSeleccionada.cajaId, {
        tipoMovimiento: this.formMovimiento.tipoMovimiento,
        importe: Number(this.formMovimiento.importe),
        esIngreso: Boolean(this.formMovimiento.esIngreso),
        referencia: normalizarReferencia(this.formMovimiento.referencia),
        concepto: this.formMovimiento.concepto.trim(),
      })
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoMovimiento = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (mov) => {
          this.formMovimiento.importe = null;
          this.formMovimiento.referencia = '';
          this.formMovimiento.concepto = '';
          this.mensajeExito = `Movimiento ${mov.codigo} registrado. Saldo posterior: ${mov.saldoPosterior.toFixed(2)}.`;
          this.cargarCajas(this.cajaSeleccionada?.cajaId);
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  registrarArqueo(): void {
    if (!this.cajaSeleccionada || !this.sesionAbierta || this.procesando) return;

    const detalles = this.lineasArqueo
      .filter((l) => Number(l.cantidad) > 0)
      .map((l) => ({ denominacion: l.denominacion, cantidad: Math.floor(Number(l.cantidad)) }));

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.cajaService
      .registrarArqueo(this.cajaSeleccionada.cajaId, {
        efectivoContado: this.efectivoContadoPreview,
        otrosMedios: Number(this.arqueoOtrosMedios) || 0,
        observacion: this.arqueoObservacion.trim() || null,
        detalles: detalles.length > 0 ? detalles : null,
      })
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoArqueo = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (arqueo) => {
          this.formCierre.saldoContado = arqueo.totalContado;
          this.mensajeExito = `Arqueo #${arqueo.arqueoCajaId} registrado (${arqueo.estado}). Diferencia validada: ${arqueo.diferencia.toFixed(2)}.`;
          this.cargarSesiones(this.cajaSeleccionada!.cajaId);
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  cerrarCaja(): void {
    if (!this.cajaSeleccionada || !this.sesionAbierta || !this.puedeCerrarSesion) return;

    const dto: CerrarCajaDto = {
      rowVersion: this.sesionAbierta.rowVersion,
      saldoContado: Number(this.formCierre.saldoContado) || 0,
      motivoDiferencia: this.formCierre.motivoDiferencia.trim() || null,
      observacion: this.formCierre.observacion.trim() || null,
    };

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.cajaService
      .cerrarCaja(this.cajaSeleccionada.cajaId, dto)
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoCierre = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (cerrada) => {
          this.formCierre = { saldoContado: 0, motivoDiferencia: '', observacion: '' };
          this.mensajeExito = `Sesión #${cerrada.cajaSesionId} cerrada (${cerrada.estado}). Movimientos bloqueados.`;
          this.cargarCajas(this.cajaSeleccionada?.cajaId);
        },
        error: (err) => {
          const det = this.errorService.procesarError(err);
          this.mensajeError = det.mensaje;
          this.errorConcurrencia = det.esConflictoRowVersion;
          this.cdr.detectChanges();
        },
      });
  }

  ultimoArqueo(sesion: CajaSesionDto | null) {
    if (!sesion || sesion.arqueos.length === 0) return null;
    return sesion.arqueos[sesion.arqueos.length - 1];
  }

  nombreSucursal(id: number): string {
    return this.sucursales.find((s) => s.id === id)?.codigo ?? `#${id}`;
  }

  puedeContabilizar(): boolean {
    return this.auth.tieneRol('CONTADOR', 'CONTADOR_GENERAL', 'ACCESO_GENERAL_PRUEBAS');
  }

  exportarMovimientosCsv(): void {
    if (!this.sesionSeleccionada) return;
    exportarTablaCsv(
      ['Código', 'Fecha/Hora', 'Tipo', 'Concepto', 'Referencia', 'Saldo Anterior', 'Importe', 'Saldo Posterior'],
      this.sesionSeleccionada.movimientos.map((m) => [
        m.codigo,
        m.fechaHora,
        m.tipoMovimiento,
        m.concepto,
        m.referencia,
        m.saldoAnterior.toFixed(2),
        (m.esIngreso ? '+' : '-') + m.importe.toFixed(2),
        m.saldoPosterior.toFixed(2),
      ]),
      `movimientos-caja-${this.cajaSeleccionada?.codigo || 'sesion'}.csv`,
    );
  }
}
