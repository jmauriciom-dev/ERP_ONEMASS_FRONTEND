import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, Observable, of } from 'rxjs';
import { MATRIZ_ACCESO_FASE3 } from '../../../../../core/config/acceso.config';
import {
  AsientoTesoreriaRespuestaDto,
  ComisionBancariaDto,
  EgresoTesoreriaDto,
  IngresoTesoreriaDto,
  LineaAsientoContableDto,
  RendicionFondoFijoDto,
  TipoOperacionFase3,
  TransferenciaBancariaDto,
} from '../../../../../core/models/finanzas';
import { AuthService } from '../../../../../core/services/auth';
import {
  AsientosContablesService,
  BancosTesoreriaService,
  CajaFondoFijoService,
  ContabilidadFase3Service,
  ErrorFinanzasService,
  IngresosEgresosTesoreriaService,
} from '../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import { obtenerReferenciaLineaAsiento } from '../../../../../shared/utils/finanzas-fase2.util';

@Component({
  selector: 'app-operaciones-contables-fase3',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './operaciones-contables-fase3.html',
})
export class OperacionesContablesFase3 implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly contabilidadFase3 = inject(ContabilidadFase3Service);
  private readonly asientosService = inject(AsientosContablesService);
  private readonly ingresosEgresosService = inject(IngresosEgresosTesoreriaService);
  private readonly cajaFondoService = inject(CajaFondoFijoService);
  private readonly bancosService = inject(BancosTesoreriaService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly referenciaLinea = obtenerReferenciaLineaAsiento;
  readonly rolesContabilizar = [...MATRIZ_ACCESO_FASE3.ASIENTOS_FASE3_CONTABILIZAR];

  readonly operaciones: { codigo: TipoOperacionFase3; titulo: string; dinamica: string }[] = [
    { codigo: 'INGRESO_TESORERIA', titulo: 'Ingreso de tesorería', dinamica: '1011/1041 vs Categoría ingreso' },
    { codigo: 'EGRESO_TESORERIA', titulo: 'Egreso de tesorería', dinamica: 'Categoría egreso vs 1011/1041' },
    { codigo: 'CIERRE_CAJA_DIFERENCIA', titulo: 'Diferencia cierre de caja', dinamica: '6591 / 1011 o 1011 / 7591' },
    { codigo: 'RENDICION_FONDO_FIJO', titulo: 'Rendición de fondo fijo', dinamica: 'Gastos por categoría/CC vs 1021' },
    { codigo: 'REPOSICION_FONDO_FIJO', titulo: 'Reposición de fondo fijo', dinamica: '1021 vs 1041/1011' },
    { codigo: 'TRANSFERENCIA_BANCARIA', titulo: 'Transferencia bancaria', dinamica: 'Cuenta destino (1042) vs origen (1041)' },
    { codigo: 'DEPOSITO_CAJA_BANCO', titulo: 'Depósito caja → banco', dinamica: 'Automático al operar (1041 / 1011)' },
    { codigo: 'RETIRO_BANCO_CAJA', titulo: 'Retiro banco → caja', dinamica: 'Automático al operar (1011 / 1041)' },
    { codigo: 'COMISION_BANCARIA', titulo: 'Comisión bancaria', dinamica: '6391 vs 1041' },
  ];

  operacionActiva: TipoOperacionFase3 = 'INGRESO_TESORERIA';
  documentoIdInput: number | null = null;
  asientoConsultaIdInput: number | null = null;

  ingresosPendientes: IngresoTesoreriaDto[] = [];
  egresosPendientes: EgresoTesoreriaDto[] = [];
  rendicionesPendientes: RendicionFondoFijoDto[] = [];
  transferenciasPendientes: TransferenciaBancariaDto[] = [];
  comisionesPendientes: ComisionBancariaDto[] = [];

  asiento: AsientoTesoreriaRespuestaDto | null = null;
  cargando = false;
  generando = false;
  contabilizando = false;
  confirmandoContabilizacion = false;
  errorConcurrencia = false;
  mensajeError = '';
  mensajeExito = '';

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const tipo = qp.get('tipo') as TipoOperacionFase3 | null;
    const id = Number(qp.get('id'));
    const asientoId = Number(qp.get('asientoId'));

    if (tipo && this.operaciones.some((o) => o.codigo === tipo)) {
      this.operacionActiva = tipo;
    }
    if (id > 0) this.documentoIdInput = id;
    if (asientoId > 0) {
      this.asientoConsultaIdInput = asientoId;
      this.consultarAsientoPorId(asientoId);
    }

    this.cargarPendientes();
  }

  get detallesAsiento(): LineaAsientoContableDto[] {
    return this.asiento?.detalles ?? [];
  }

  get diferenciaAsiento(): number {
    if (!this.asiento) return 0;
    return Math.round(Math.abs(this.asiento.totalDebe - this.asiento.totalHaber) * 100) / 100;
  }

  get estaCuadrado(): boolean {
    if (!this.asiento) return false;
    return Math.abs(this.asiento.totalDebe - this.asiento.totalHaber) < 0.001;
  }

  get tieneRolContador(): boolean {
    return this.auth.tieneRol('CONTADOR', 'CONTADOR_GENERAL', 'ACCESO_GENERAL_PRUEBAS');
  }

  get puedeContabilizar(): boolean {
    return Boolean(
      this.asiento &&
        this.asiento.estado === 'Propuesto' &&
        this.estaCuadrado &&
        this.asiento.rowVersionAsiento?.trim() &&
        this.tieneRolContador &&
        !this.contabilizando,
    );
  }

  get esOperacionAutomatica(): boolean {
    return (
      this.operacionActiva === 'DEPOSITO_CAJA_BANCO' ||
      this.operacionActiva === 'RETIRO_BANCO_CAJA'
    );
  }

  cargarPendientes(): void {
    forkJoin({
      ingresos: this.ingresosEgresosService.listarIngresos().pipe(catchError(() => of([]))),
      egresos: this.ingresosEgresosService.listarEgresos().pipe(catchError(() => of([]))),
      rendiciones: this.cajaFondoService.listarRendiciones().pipe(catchError(() => of([]))),
      transferencias: this.bancosService.listarTransferencias().pipe(catchError(() => of([]))),
      comisiones: this.bancosService.listarComisiones().pipe(catchError(() => of([]))),
    }).subscribe((res) => {
      this.ingresosPendientes = res.ingresos.filter(
        (i) => i.estado === 'Confirmado' || i.estado === 'Contabilizado',
      );
      this.egresosPendientes = res.egresos.filter(
        (e) => e.estado === 'Ejecutado' || e.estado === 'Contabilizado',
      );
      this.rendicionesPendientes = res.rendiciones.filter(
        (r) => r.estado === 'Aprobada' || r.estado === 'Contabilizada' || r.estado === 'Repuesta',
      );
      this.transferenciasPendientes = res.transferencias.filter((t) => t.estado === 'Ejecutada');
      this.comisionesPendientes = res.comisiones;
      this.cdr.detectChanges();
    });
  }

  seleccionarOperacion(codigo: TipoOperacionFase3): void {
    this.operacionActiva = codigo;
    this.documentoIdInput = null;
  }

  generarAsiento(idDirecto?: number): void {
    const id = idDirecto ?? this.documentoIdInput;
    if (!id || id <= 0 || this.generando || this.esOperacionAutomatica) return;

    this.documentoIdInput = id;
    let obs$: Observable<AsientoTesoreriaRespuestaDto>;
    switch (this.operacionActiva) {
      case 'INGRESO_TESORERIA':
        obs$ = this.contabilidadFase3.generarAsientoIngreso(id);
        break;
      case 'EGRESO_TESORERIA':
        obs$ = this.contabilidadFase3.generarAsientoEgreso(id);
        break;
      case 'CIERRE_CAJA_DIFERENCIA':
        obs$ = this.contabilidadFase3.generarAsientoDiferenciaCaja(id);
        break;
      case 'RENDICION_FONDO_FIJO':
        obs$ = this.contabilidadFase3.generarAsientoRendicionFondo(id);
        break;
      case 'REPOSICION_FONDO_FIJO':
        obs$ = this.contabilidadFase3.generarAsientoReposicionFondo(id);
        break;
      case 'TRANSFERENCIA_BANCARIA':
        obs$ = this.contabilidadFase3.generarAsientoTransferenciaBancaria(id);
        break;
      case 'COMISION_BANCARIA':
        obs$ = this.contabilidadFase3.generarAsientoComisionBancaria(id);
        break;
      default:
        return;
    }

    this.generando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;
    this.confirmandoContabilizacion = false;

    obs$
      .pipe(
        finalize(() => {
          this.generando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.asiento = resp;
          if (resp.tipoResultado === 'EXISTENTE') {
            this.mensajeExito = `El asiento ${resp.numeroAsiento} (#${resp.asientoContableId}) ya existía (EXISTENTE). Se muestra el registro vigente.`;
          } else {
            this.mensajeExito =
              resp.mensaje || `Asiento ${resp.numeroAsiento} (#${resp.asientoContableId}) generado correctamente.`;
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          const det = this.errorService.procesarError(err);
          this.mensajeError = det.mensaje;
          this.errorConcurrencia = det.esConflictoRowVersion;
          this.cdr.detectChanges();
        },
      });
  }

  consultarAsientoPorId(id: number | null): void {
    if (!id || id <= 0) return;
    this.cargando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;
    this.confirmandoContabilizacion = false;

    this.asientosService
      .obtenerPorId(id)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (c) => {
          this.asiento = {
            asientoContableId: c.asientoContableId,
            numeroAsiento: c.numeroAsiento,
            documentoTipo: 'CONSULTA',
            documentoId: c.asientoContableId,
            sucursalId: 0,
            fechaContable: c.fechaContable,
            tipoOperacionCodigo: c.tipoOperacionCodigo || this.operacionActiva,
            monedaCodigo: c.monedaCodigo || 'PEN',
            tipoCambio: 1,
            glosa: c.glosa,
            totalDebe: c.totalDebe,
            totalHaber: c.totalHaber,
            estado: c.estado,
            tipoResultado: c.esExistente ? 'EXISTENTE' : 'CONSULTA',
            mensaje: '',
            rowVersionAsiento: c.rowVersion,
            detalles: c.detalles ?? c.lineas ?? c.asientoContableDetalles ?? [],
          };
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  ejecutarContabilizacion(): void {
    if (!this.asiento || !this.puedeContabilizar) return;

    this.contabilizando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.asientosService
      .contabilizar(this.asiento.asientoContableId, {
        rowVersion: this.asiento.rowVersionAsiento,
      })
      .pipe(
        finalize(() => {
          this.contabilizando = false;
          this.confirmandoContabilizacion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          if (this.asiento) {
            this.asiento = {
              ...this.asiento,
              estado: resp.estado,
              rowVersionAsiento: resp.rowVersion,
            };
          }
          this.mensajeExito =
            resp.mensaje || `Asiento ${resp.numeroAsiento} contabilizado correctamente.`;
          this.cargarPendientes();
          this.cdr.detectChanges();
        },
        error: (err) => {
          const det = this.errorService.procesarError(err);
          this.mensajeError = det.mensaje;
          this.errorConcurrencia = det.esConflictoRowVersion;
          this.cdr.detectChanges();
        },
      });
  }
}
