import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  inject,
  OnInit,
  ViewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';
import { OrdenCompraLista } from '../../../../core/models/compras/orden-compra';
import { Proveedor } from '../../../../core/models/compras/proveedor';
import {
  ComprobanteProveedorListaDto,
  ConfirmacionFacturaProveedorRespuestaDto,
  CuentaPorPagarListaDto,
  EstadoProcesoComprobanteProveedor,
  GenerarCuentaPorPagarRespuestaDto,
  PrecargaRecepcionFacturaDto,
  RecepcionPendienteFacturacionDto,
} from '../../../../core/models/finanzas';
import { SucursalAutorizadaDto } from '../../../../core/models/seguridad/sucursal-contexto';
import { AuthService } from '../../../../core/services/auth';
import { OrdenCompraService } from '../../../../core/services/compras/orden-compra.service';
import { ProveedorService } from '../../../../core/services/compras/proveedor.service';
import {
  ComprobantesProveedorService,
  CuentasPorPagarService,
  ErrorFinanzasService,
  IngresoFacturaProveedorService,
} from '../../../../core/services/finanzas';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';
import { AsistenteImportarXml } from './components/asistente-importar-xml/asistente-importar-xml';
import { SimuladorFacturaProveedor } from './components/simulador-factura-proveedor/simulador-factura-proveedor';

@Component({
  selector: 'app-comprobantes-proveedor',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    TieneRolDirective,
    FormatoMonedaPipe,
    AsistenteImportarXml,
    SimuladorFacturaProveedor,
  ],
  templateUrl: './comprobantes-proveedor.html',
  styleUrl: './comprobantes-proveedor.css',
})
export class ComprobantesProveedor implements OnInit {
  private readonly comprobantesService = inject(ComprobantesProveedorService);
  private readonly cuentasPorPagarService = inject(CuentasPorPagarService);
  private readonly ingresoService = inject(IngresoFacturaProveedorService);
  private readonly ordenCompraService = inject(OrdenCompraService);
  private readonly proveedorService = inject(ProveedorService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  private readonly recargar$ = new Subject<number | null>();
  private iniciado = false;
  private sucursalConsultaActualId: number | null = null;

  @ViewChild(AsistenteImportarXml) asistenteXmlRef?: AsistenteImportarXml;
  @ViewChild(SimuladorFacturaProveedor) simuladorRef?: SimuladorFacturaProveedor;

  readonly rolesImportarXml = ['ANALISTA_CXP', 'OPERADOR_RECEPCION', ROL_GENERAL_PRUEBAS];

  tabActivo: 'comprobantes' | 'recepciones' = 'comprobantes';
  mostrarAsistenteXml = false;
  mostrarSimulador = false;
  precargaIngreso: PrecargaRecepcionFacturaDto | null = null;

  comprobantes: ComprobanteProveedorListaDto[] = [];
  recepcionesPendientes: RecepcionPendienteFacturacionDto[] = [];
  ordenesCompra: OrdenCompraLista[] = [];
  proveedores: Proveedor[] = [];
  private mapaCxpPorComprobante = new Map<number, CuentaPorPagarListaDto>();
  private mapaValidacionLocal = new Map<number, string>();

  cargando = false;
  cargandoRecepciones = false;
  procesandoId: number | null = null;

  comprobanteConfirmarCxp: ComprobanteProveedorListaDto | null = null;
  resultadoCxpReciente: GenerarCuentaPorPagarRespuestaDto | null = null;
  resultadoCxpTipo: 'CREADO' | 'EXISTENTE' | null = null;

  mensajeError = '';
  mensajeExito = '';
  mensajeInfo = '';
  requiereRecargar = false;

  get sucursalesDisponibles(): SucursalAutorizadaDto[] {
    return this.sucursalContext.sucursales();
  }

  get sucursalActivaId(): number | null {
    return this.sucursalContext.sucursalActivaId();
  }

  get rolesUsuario(): string[] {
    return this.auth.usuario?.()?.roles ?? [];
  }

  get puedeUsarSimulador(): boolean {
    return this.ingresoService.puedeUsarSimulador(this.rolesUsuario);
  }

  get puedeLeerCxp(): boolean {
    return this.rolesUsuario.some((r) =>
      [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
        ROL_GENERAL_PRUEBAS,
      ].includes(r),
    );
  }

  get puedeEscribirCxp(): boolean {
    return this.rolesUsuario.some(
      (r) => r === 'ANALISTA_CXP' || r === ROL_GENERAL_PRUEBAS,
    );
  }

  get puedeLeerOrdenesCompra(): boolean {
    return this.rolesUsuario.some((r) =>
      [
        'ANALISTA_CXP',
        'OPERADOR_RECEPCION',
        'CONTROL_INVENTARIO',
        'CONTROL_PATRIMONIAL',
        'JEFATURA_AREA',
        'ANALISTA_COMPRAS',
        'COMITE_COMPRAS',
        ROL_GENERAL_PRUEBAS,
      ].includes(r),
    );
  }

  get puedeLeerRecepcionesPendientes(): boolean {
    return this.rolesUsuario.some((r) =>
      [
        'ANALISTA_CXP',
        'OPERADOR_RECEPCION',
        'INSPECTOR_CALIDAD',
        'CONTROL_INVENTARIO',
        'CONTROL_PATRIMONIAL',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
        ROL_GENERAL_PRUEBAS,
      ].includes(r),
    );
  }

  ngOnInit(): void {
    this.iniciado = true;

    this.sucursalContext.registrarProtectorCambios(
      () =>
        (this.mostrarAsistenteXml && Boolean(this.asistenteXmlRef?.tieneCambiosSinGuardar())) ||
        (this.mostrarSimulador && Boolean(this.simuladorRef?.tieneCambiosSinGuardar())),
      this.destroyRef,
    );

    this.recargar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.cargandoRecepciones = true;
          this.mensajeError = '';
          this.requiereRecargar = false;
          this.comprobantes = [];
          this.recepcionesPendientes = [];
          this.comprobanteConfirmarCxp = null;
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          forkJoin({
            comprobantes: this.comprobantesService.listar(sucursalId),
            recepciones: this.puedeLeerRecepcionesPendientes
              ? this.ingresoService
                  .listarRecepcionesPendientes({ sucursalId })
                  .pipe(catchError(() => of([] as RecepcionPendienteFacturacionDto[])))
              : of([] as RecepcionPendienteFacturacionDto[]),
            cuentasPorPagar: this.puedeLeerCxp
              ? this.cuentasPorPagarService
                  .listar(sucursalId)
                  .pipe(catchError(() => of([] as CuentaPorPagarListaDto[])))
              : of([] as CuentaPorPagarListaDto[]),
            ordenes: this.puedeLeerOrdenesCompra
              ? this.ordenCompraService
                  .listar(sucursalId)
                  .pipe(catchError(() => of([] as OrdenCompraLista[])))
              : of([] as OrdenCompraLista[]),
            proveedores: this.proveedores.length > 0
              ? of(this.proveedores)
              : this.proveedorService
                  .getProveedores()
                  .pipe(catchError(() => of([] as Proveedor[]))),
          }).pipe(
            catchError((error) => {
              const det = this.errorService.procesarError(error);
              this.mensajeError = det.mensaje;
              this.requiereRecargar = det.requiereRecargar;
              return EMPTY;
            }),
            finalize(() => {
              this.cargando = false;
              this.cargandoRecepciones = false;
              this.cdr.detectChanges();
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ comprobantes, recepciones, cuentasPorPagar, ordenes, proveedores }) => {
        this.mapaCxpPorComprobante.clear();
        for (const cxp of Array.isArray(cuentasPorPagar) ? cuentasPorPagar : []) {
          this.mapaCxpPorComprobante.set(cxp.comprobanteProveedorId, cxp);
        }

        const listaCruda = Array.isArray(comprobantes) ? comprobantes : [];
        this.comprobantes = listaCruda.map((c) => this.enriquecerComprobante(c));
        this.recepcionesPendientes = Array.isArray(recepciones) ? recepciones : [];
        this.ordenesCompra = Array.isArray(ordenes) ? ordenes : [];
        if (Array.isArray(proveedores) && proveedores.length > 0) {
          this.proveedores = proveedores;
        }
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => {
        this.sucursalConsultaActualId = ctx.sucursalId;
        this.mostrarAsistenteXml = false;
        this.mostrarSimulador = false;
        this.precargaIngreso = null;
        this.comprobanteConfirmarCxp = null;
        this.resultadoCxpReciente = null;
        this.resultadoCxpTipo = null;
        this.recargar$.next(this.sucursalConsultaActualId);
      });
  }

  listar(): void {
    if (this.iniciado) {
      this.recargar$.next(this.sucursalConsultaActualId);
      return;
    }

    this.cargando = true;
    this.mensajeError = '';
    this.requiereRecargar = false;
    this.comprobantes = [];

    this.comprobantesService
      .listar(this.sucursalConsultaActualId)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (respuesta) => {
          this.comprobantes = Array.isArray(respuesta)
            ? respuesta.map((c) => this.enriquecerComprobante(c))
            : [];
          this.cdr.markForCheck();
        },
        error: (error) => {
          const det = this.errorService.procesarError(error);
          this.mensajeError = det.mensaje;
          this.requiereRecargar = det.requiereRecargar;
        },
      });
  }

  abrirAsistenteXml(precarga: PrecargaRecepcionFacturaDto | null = null): void {
    this.precargaIngreso = precarga;
    this.mostrarSimulador = false;
    this.mostrarAsistenteXml = true;
    this.mensajeError = '';
  }

  abrirSimulador(precarga: PrecargaRecepcionFacturaDto | null = null): void {
    if (!this.puedeUsarSimulador) {
      this.mensajeError =
        'Acceso denegado: el simulador solo está habilitado en Development/Testing con el rol ACCESO_GENERAL_PRUEBAS.';
      return;
    }
    this.precargaIngreso = precarga;
    this.mostrarAsistenteXml = false;
    this.mostrarSimulador = true;
    this.mensajeError = '';
  }

  recibirFacturaDesdeRecepcion(r: RecepcionPendienteFacturacionDto): void {
    const precarga: PrecargaRecepcionFacturaDto = {
      sucursalId: r.sucursalId,
      sucursalNombre: r.sucursalNombre,
      proveedorId: r.proveedorId,
      proveedorRuc: r.proveedorRuc,
      proveedorNombre: r.proveedorRazonSocial,
      monedaCodigo: r.monedaCodigo,
      tipoCambio: r.tipoCambioOc,
      ordenCompraId: r.ordenCompraId,
      numeroOrdenCompra: r.numeroOrdenCompra,
      recepcionIds: [r.recepcionId],
      numeroRecepcion: r.numero,
      lineas: r.lineas,
    };
    this.tabActivo = 'comprobantes';
    this.abrirAsistenteXml(precarga);
  }

  onFacturaConfirmada(conf: ConfirmacionFacturaProveedorRespuestaDto): void {
    this.mapaValidacionLocal.set(conf.comprobanteProveedorId, 'PENDIENTE');
    this.mensajeInfo =
      conf.resultadoConfirmacion === 'EXISTENTE'
        ? `Confirmación idempotente (EXISTENTE): comprobante ${conf.serieNumero} en estado ${conf.estado}.`
        : '';
    if (conf.resultadoConfirmacion !== 'EXISTENTE') {
      this.mensajeExito = `Factura ${conf.serieNumero} registrada (${conf.estado}). Siguiente acción: Validar comprobante.`;
    }
    this.listar();
  }

  validarDesdeAsistente(comprobanteProveedorId: number): void {
    this.mostrarAsistenteXml = false;
    this.mostrarSimulador = false;
    this.precargaIngreso = null;
    this.tabActivo = 'comprobantes';
    this.validarDocumento(comprobanteProveedorId);
  }

  validarDocumento(id: number): void {
    if (this.procesandoId !== null) return;

    this.procesandoId = id;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.mensajeInfo = '';

    this.comprobantesService
      .validar(id)
      .pipe(
        finalize(() => {
          this.procesandoId = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (val) => {
          const estadoRes = (val?.resultadoCodigo || 'CONFORME').toUpperCase();
          this.mapaValidacionLocal.set(id, estadoRes);
          if (estadoRes === 'OBSERVADO' || estadoRes === 'DISCREPANTE') {
            this.mensajeInfo = `Validación completada con observaciones para el comprobante #${id} (${val.resultadoCodigo}). Revisa las diferencias antes de continuar.`;
          } else {
            this.mensajeExito = `Validación ejecutada exitosamente para el comprobante #${id}. Resultado: ${val.resultadoCodigo}`;
          }
          this.listar();
        },
        error: (error) => {
          const httpErr = error instanceof HttpErrorResponse ? error : null;
          const body = httpErr?.error && typeof httpErr.error === 'object' ? httpErr.error : null;
          const msgRaw = String(body?.mensaje ?? body?.detail ?? '');
          if (
            (httpErr?.status === 400 || httpErr?.status === 409) &&
            msgRaw.toLowerCase().includes('ya fue validado')
          ) {
            const resPrevio = String(body?.resultadoCodigo || 'CONFORME').toUpperCase();
            this.mapaValidacionLocal.set(id, resPrevio);
            this.mensajeInfo = `El comprobante #${id} ya estaba validado (${resPrevio}). Acción idempotente.`;
            this.listar();
            return;
          }

          const det = this.errorService.procesarError(error);
          this.mensajeError = det.mensaje;
          this.requiereRecargar = det.requiereRecargar;
          this.cdr.detectChanges();
        },
      });
  }

  puedeGenerarCuentaPorPagar(c: ComprobanteProveedorListaDto): boolean {
    if (c.habilitado === false) return false;
    const estado = this.obtenerEstadoProceso(c);
    return (
      estado === 'VALIDADO' &&
      !c.tieneCuentaPorPagar &&
      this.procesandoId !== c.comprobanteProveedorId
    );
  }

  solicitarConfirmacionCxP(c: ComprobanteProveedorListaDto): void {
    if (!this.puedeGenerarCuentaPorPagar(c)) return;
    this.comprobanteConfirmarCxp = c;
    this.mensajeError = '';
  }

  cancelarConfirmacionCxP(): void {
    if (this.procesandoId !== null) return;
    this.comprobanteConfirmarCxp = null;
  }

  confirmarGenerarCxP(): void {
    if (!this.comprobanteConfirmarCxp || this.procesandoId !== null) return;
    const id = this.comprobanteConfirmarCxp.comprobanteProveedorId;
    this.generarCxP(id);
  }

  generarCxP(id: number): void {
    if (this.procesandoId !== null) return;

    this.procesandoId = id;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.mensajeInfo = '';

    this.comprobantesService
      .generarCuentaPorPagar(id)
      .pipe(
        finalize(() => {
          this.procesandoId = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (res) => {
          const tipo = res.tipo === 'EXISTENTE' || res.tipo === 'CONFLICTO' ? 'EXISTENTE' : 'CREADO';
          this.aplicarResultadoCxP(id, res, tipo);
        },
        error: (error) => {
          const httpErr = error instanceof HttpErrorResponse ? error : null;
          const body =
            httpErr?.error && typeof httpErr.error === 'string'
              ? (() => {
                  try {
                    return JSON.parse(httpErr.error);
                  } catch {
                    return null;
                  }
                })()
              : httpErr?.error;
          const msgRaw = String(body?.mensaje ?? body?.detail ?? '');

          if (
            httpErr?.status === 409 &&
            (body?.cuentaPorPagarId ||
              body?.codigo ||
              msgRaw.toLowerCase().includes('ya tiene una cuenta por pagar') ||
              msgRaw.toLowerCase().includes('cxp existente'))
          ) {
            const resExistente: GenerarCuentaPorPagarRespuestaDto = {
              tipo: 'EXISTENTE',
              mensaje: msgRaw || 'El comprobante ya tenía una cuenta por pagar generada.',
              cuentaPorPagarId: Number(body?.cuentaPorPagarId ?? 0),
              codigo: String(body?.codigo ?? ''),
              comprobanteProveedorId: id,
            };
            this.aplicarResultadoCxP(id, resExistente, 'EXISTENTE');
            return;
          }

          const det = this.errorService.procesarError(error);
          this.mensajeError = det.mensaje;
          this.requiereRecargar = det.requiereRecargar;
          this.cdr.detectChanges();
        },
      });
  }

  private aplicarResultadoCxP(
    comprobanteId: number,
    res: GenerarCuentaPorPagarRespuestaDto,
    tipo: 'CREADO' | 'EXISTENTE',
  ): void {
    this.comprobanteConfirmarCxp = null;
    this.resultadoCxpReciente = res;
    this.resultadoCxpTipo = tipo;

    if (res.cuentaPorPagarId) {
      this.mapaCxpPorComprobante.set(comprobanteId, {
        cuentaPorPagarId: res.cuentaPorPagarId,
        codigo: res.codigo,
        proveedorId: res.proveedorId ?? 0,
        proveedorNombre: '',
        proveedorRuc: '',
        comprobanteProveedorId: comprobanteId,
        comprobante: '',
        fechaRegistro: res.fechaRegistro ?? '',
        fechaVencimiento: res.fechaVencimiento ?? '',
        monedaCodigo: res.monedaCodigo ?? 'PEN',
        importeOriginal: res.importeOriginal ?? 0,
        saldoPendiente: res.saldoPendiente ?? 0,
        cantidadCuotas: res.cantidadCuotas ?? 1,
        estado: res.estado ?? 'Pendiente',
        bloqueada: false,
      });
    }

    this.comprobantes = this.comprobantes.map((c) =>
      c.comprobanteProveedorId === comprobanteId
        ? {
            ...c,
            tieneCuentaPorPagar: true,
            cuentaPorPagarId: res.cuentaPorPagarId || c.cuentaPorPagarId,
            cuentaPorPagarCodigo: res.codigo || c.cuentaPorPagarCodigo,
            estadoProceso: 'CXP_GENERADA',
          }
        : c,
    );

    if (tipo === 'EXISTENTE') {
      this.mensajeInfo = `CxP existente (${res.codigo || '#' + res.cuentaPorPagarId}): el comprobante ya contaba con una obligación generada.`;
    } else {
      this.mensajeExito = `Cuenta por pagar generada (${tipo}): ${res.codigo} (ID #${res.cuentaPorPagarId}).`;
    }
    this.listar();
  }

  irACuentaPorPagar(cuentaPorPagarId?: number | null): void {
    if (cuentaPorPagarId && cuentaPorPagarId > 0) {
      this.router.navigate(['/contabilidad/cuentas-por-pagar/cuentas', cuentaPorPagarId]);
      return;
    }
    this.router.navigate(['/contabilidad/cuentas-por-pagar/cuentas']);
  }

  obtenerEstadoProceso(c: ComprobanteProveedorListaDto): EstadoProcesoComprobanteProveedor {
    if (c.habilitado === false || c.estadoProceso === 'INACTIVO') {
      return 'INACTIVO';
    }
    if (c.estadoProceso === 'CONTABILIZADO' || Boolean(c.asientoContableId)) {
      return 'CONTABILIZADO';
    }

    const cxp = this.mapaCxpPorComprobante.get(c.comprobanteProveedorId);
    if (c.estadoProceso === 'CXP_GENERADA' || c.tieneCuentaPorPagar || Boolean(c.cuentaPorPagarId) || Boolean(cxp)) {
      return 'CXP_GENERADA';
    }

    const val = (
      c.estadoValidacion ??
      this.mapaValidacionLocal.get(c.comprobanteProveedorId) ??
      c.estadoProceso ??
      ''
    )
      .trim()
      .toUpperCase();

    if (val === 'VALIDADO' || val === 'CONFORME') {
      return 'VALIDADO';
    }
    if (val === 'OBSERVADO' || val === 'DISCREPANTE') {
      return 'OBSERVADO';
    }
    return 'PENDIENTE_VALIDACION';
  }

  etiquetaEstadoProceso(estado: EstadoProcesoComprobanteProveedor): string {
    switch (estado) {
      case 'PENDIENTE_VALIDACION':
        return 'Pendiente validación';
      case 'OBSERVADO':
        return 'Observado';
      case 'VALIDADO':
        return 'Validado (3 vías)';
      case 'CXP_GENERADA':
        return 'CxP generada';
      case 'CONTABILIZADO':
        return 'Contabilizado';
      case 'INACTIVO':
      default:
        return 'Inactivo / Anulado';
    }
  }

  claseEstadoProceso(estado: EstadoProcesoComprobanteProveedor): string {
    switch (estado) {
      case 'PENDIENTE_VALIDACION':
        return 'bg-warning-subtle text-dark border border-warning';
      case 'OBSERVADO':
        return 'bg-danger-subtle text-danger border border-danger';
      case 'VALIDADO':
        return 'bg-info-subtle text-info-emphasis border border-info';
      case 'CXP_GENERADA':
      case 'CONTABILIZADO':
        return 'bg-success-subtle text-success border border-success';
      case 'INACTIVO':
      default:
        return 'bg-secondary-subtle text-secondary border';
    }
  }

  obtenerEtiquetaSucursal(sucursalId?: number | null, sucursalNombre?: string | null): string {
    if (sucursalNombre?.trim()) return sucursalNombre.trim();
    if (!sucursalId) return '-';
    const encontrada = this.sucursalesDisponibles.find((s) => s.sucursalId === sucursalId);
    return encontrada ? `${encontrada.codigo} — ${encontrada.nombre}` : `Sucursal #${sucursalId}`;
  }

  formatearRecepciones(c: ComprobanteProveedorListaDto): string {
    if (c.recepcionNumero?.trim()) {
      return c.recepcionNumero.trim();
    }
    if (c.recepcionIds?.length) {
      return c.recepcionIds.map((r) => `#${r}`).join(', ');
    }
    return c.recepcionId ? `#${c.recepcionId}` : '-';
  }

  private enriquecerComprobante(c: ComprobanteProveedorListaDto): ComprobanteProveedorListaDto {
    const cxp = this.mapaCxpPorComprobante.get(c.comprobanteProveedorId);
    const valLocal = this.mapaValidacionLocal.get(c.comprobanteProveedorId);
    return {
      ...c,
      tieneCuentaPorPagar: c.tieneCuentaPorPagar || Boolean(cxp),
      cuentaPorPagarId: c.cuentaPorPagarId ?? cxp?.cuentaPorPagarId ?? null,
      cuentaPorPagarCodigo: c.cuentaPorPagarCodigo ?? cxp?.codigo ?? null,
      estadoValidacion: c.estadoValidacion ?? valLocal,
    };
  }

  identificarComprobante(_indice: number, item: ComprobanteProveedorListaDto): number {
    return item.comprobanteProveedorId;
  }

  identificarRecepcion(_indice: number, item: RecepcionPendienteFacturacionDto): number {
    return item.recepcionId;
  }
}
