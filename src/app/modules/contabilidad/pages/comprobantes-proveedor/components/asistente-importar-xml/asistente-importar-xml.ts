import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { OrdenCompraLista } from '../../../../../../core/models/compras/orden-compra';
import {
  ConfirmacionFacturaProveedorRespuestaDto,
  PrecargaRecepcionFacturaDto,
  RecepcionPendienteFacturacionDto,
  SimulacionFacturaProveedorRespuestaDto,
} from '../../../../../../core/models/finanzas';
import { SucursalAutorizadaDto } from '../../../../../../core/models/seguridad/sucursal-contexto';
import {
  ErrorFinanzasService,
  IngresoFacturaProveedorService,
  TAMANO_MAXIMO_ARCHIVO_FACTURA_BYTES,
} from '../../../../../../core/services/finanzas';
import { FormatoMonedaPipe } from '../../../../../../shared/pipes/formato-moneda.pipe';

@Component({
  selector: 'app-asistente-importar-xml',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatoMonedaPipe],
  templateUrl: './asistente-importar-xml.html',
  styleUrl: './asistente-importar-xml.css',
})
export class AsistenteImportarXml implements OnChanges {
  private readonly ingresoService = inject(IngresoFacturaProveedorService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() precarga: PrecargaRecepcionFacturaDto | null = null;
  @Input() sucursalesDisponibles: SucursalAutorizadaDto[] = [];
  @Input() sucursalActivaId: number | null = null;
  @Input() ordenesCompra: OrdenCompraLista[] = [];
  @Input() recepcionesPendientes: RecepcionPendienteFacturacionDto[] = [];
  @Input() puedeSimularFallback = false;

  @Output() cerrar = new EventEmitter<void>();
  @Output() abrirSimuladorDesdeRecepcion = new EventEmitter<PrecargaRecepcionFacturaDto | null>();
  @Output() facturaConfirmada = new EventEmitter<ConfirmacionFacturaProveedorRespuestaDto>();
  @Output() solicitarValidar = new EventEmitter<number>();

  readonly tamanoMaximoBytes = TAMANO_MAXIMO_ARCHIVO_FACTURA_BYTES;
  readonly pasos = [
    { numero: 1, titulo: 'Archivo' },
    { numero: 2, titulo: 'Datos interpretados' },
    { numero: 3, titulo: 'Relación' },
    { numero: 4, titulo: 'Simulación' },
    { numero: 5, titulo: 'Confirmación' },
  ] as const;

  pasoActual: 1 | 2 | 3 | 4 | 5 = 1;

  archivoXml: File | null = null;
  archivoCdr: File | null = null;
  errorArchivoXml = '';
  errorArchivoCdr = '';

  sucursalId: number | null = null;
  ordenCompraId: number | null = null;
  recepcionIdsSeleccionadas: number[] = [];
  tipoCambio: number | null = null;

  simulando = false;
  confirmando = false;
  simulacion: SimulacionFacturaProveedorRespuestaDto | null = null;
  confirmacion: ConfirmacionFacturaProveedorRespuestaDto | null = null;
  private firmaRelacionSimulada = '';
  private idempotencyKeyActual = '';

  mensajeError = '';
  codigoError = '';
  simulacionExpiradaOConflicto = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['precarga'] || changes['sucursalActivaId']) {
      this.aplicarPrecargaInicial();
    }
  }

  private aplicarPrecargaInicial(): void {
    if (this.precarga) {
      this.sucursalId = this.precarga.sucursalId ?? this.sucursalActivaId ?? null;
      this.ordenCompraId = this.precarga.ordenCompraId ?? null;
      this.recepcionIdsSeleccionadas = [...(this.precarga.recepcionIds ?? [])];
      this.tipoCambio =
        this.precarga.monedaCodigo &&
        this.precarga.monedaCodigo.toUpperCase() !== 'PEN' &&
        this.precarga.tipoCambio
          ? this.precarga.tipoCambio
          : null;
    } else if (this.sucursalId === null && this.sucursalActivaId) {
      this.sucursalId = this.sucursalActivaId;
    }
  }

  tieneCambiosSinGuardar(): boolean {
    if (this.confirmacion) return false;
    return Boolean(this.archivoXml || this.archivoCdr || this.simulacion);
  }

  onArchivoXmlSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files && input.files.length > 0 ? input.files[0] : null;
    this.errorArchivoXml = '';
    this.mensajeError = '';
    this.simulacionExpiradaOConflicto = false;

    if (!archivo) {
      this.archivoXml = null;
      return;
    }

    const nombreLower = archivo.name.toLowerCase();
    if (!nombreLower.endsWith('.xml')) {
      this.archivoXml = null;
      this.errorArchivoXml = 'El archivo de factura debe tener extensión .xml.';
      input.value = '';
      return;
    }

    if (archivo.size <= 0) {
      this.archivoXml = null;
      this.errorArchivoXml = 'El archivo XML está vacío (0 bytes).';
      input.value = '';
      return;
    }

    if (archivo.size > this.tamanoMaximoBytes) {
      this.archivoXml = null;
      this.errorArchivoXml = 'El archivo XML supera el tamaño máximo permitido de 5 MB.';
      input.value = '';
      return;
    }

    this.archivoXml = archivo;
    this.simulacion = null;
    this.confirmacion = null;
  }

  onArchivoCdrSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files && input.files.length > 0 ? input.files[0] : null;
    this.errorArchivoCdr = '';
    this.mensajeError = '';

    if (!archivo) {
      this.archivoCdr = null;
      return;
    }

    const nombreLower = archivo.name.toLowerCase();
    if (!nombreLower.endsWith('.xml') && !nombreLower.endsWith('.zip')) {
      this.archivoCdr = null;
      this.errorArchivoCdr = 'El CDR opcional debe ser un archivo .xml o .zip.';
      input.value = '';
      return;
    }

    if (archivo.size <= 0) {
      this.archivoCdr = null;
      this.errorArchivoCdr = 'El archivo CDR seleccionado está vacío (0 bytes).';
      input.value = '';
      return;
    }

    if (archivo.size > this.tamanoMaximoBytes) {
      this.archivoCdr = null;
      this.errorArchivoCdr = 'El archivo CDR supera el tamaño máximo permitido de 5 MB.';
      input.value = '';
      return;
    }

    this.archivoCdr = archivo;
    this.simulacion = null;
    this.confirmacion = null;
  }

  limpiarArchivoCdr(input?: HTMLInputElement): void {
    this.archivoCdr = null;
    this.errorArchivoCdr = '';
    if (input) input.value = '';
  }

  interpretarXmlPaso1(): void {
    if (this.simulando) return;
    if (!this.archivoXml) {
      this.errorArchivoXml = 'Debe seleccionar un archivo XML de factura antes de continuar.';
      return;
    }
    this.ejecutarSimulacion(2);
  }

  reSimularRelacionPaso3(): void {
    if (this.simulando || !this.archivoXml) return;
    const firmaActual = this.construirFirmaRelacion();
    if (this.simulacion && firmaActual === this.firmaRelacionSimulada && !this.simulacionExpiradaOConflicto) {
      this.pasoActual = 4;
      return;
    }
    this.ejecutarSimulacion(4);
  }

  volverASimular(): void {
    if (this.simulando || !this.archivoXml) return;
    this.ejecutarSimulacion(4);
  }

  private ejecutarSimulacion(pasoDestino: 2 | 4): void {
    if (!this.archivoXml) return;

    this.simulando = true;
    this.mensajeError = '';
    this.codigoError = '';
    this.simulacionExpiradaOConflicto = false;
    this.confirmacion = null;
    const firmaUsada = this.construirFirmaRelacion();

    this.ingresoService
      .simularXml(this.archivoXml, {
        archivoCdr: this.archivoCdr,
        ordenCompraId: this.ordenCompraId,
        recepcionIds: this.recepcionIdsSeleccionadas,
        sucursalId: this.sucursalId,
        tipoCambio: this.tipoCambio,
      })
      .pipe(
        finalize(() => {
          this.simulando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (res) => {
          this.simulacion = res;
          this.firmaRelacionSimulada = firmaUsada;
          this.idempotencyKeyActual = `XML-${res.simulacionId}`;

          if (res.sucursalId && !this.sucursalId) {
            this.sucursalId = res.sucursalId;
          }
          if (res.ordenCompraId && !this.ordenCompraId) {
            this.ordenCompraId = res.ordenCompraId;
          }
          if (res.recepcionIds?.length > 0 && this.recepcionIdsSeleccionadas.length === 0) {
            this.recepcionIdsSeleccionadas = [...res.recepcionIds];
          }
          if (res.tipoCambio && !this.tipoCambio && res.monedaCodigo !== 'PEN') {
            this.tipoCambio = res.tipoCambio;
          }

          this.firmaRelacionSimulada = this.construirFirmaRelacion();
          this.pasoActual = pasoDestino;
        },
        error: (err) => {
          this.manejarErrorHttp(err, 'No fue posible simular la importación del XML.');
        },
      });
  }

  confirmarImportacion(): void {
    if (!this.simulacion || !this.simulacion.puedeConfirmar || this.confirmando) return;

    this.confirmando = true;
    this.mensajeError = '';
    this.codigoError = '';
    this.simulacionExpiradaOConflicto = false;

    const idempotencyKey = this.idempotencyKeyActual || `XML-${this.simulacion.simulacionId}`;

    this.ingresoService
      .confirmarSimulacion(this.simulacion.simulacionId, {
        hashContenidoValidado: this.simulacion.hashContenidoValidado,
        idempotencyKey,
        sucursalId: this.sucursalId ?? this.simulacion.sucursalId ?? null,
      })
      .pipe(
        finalize(() => {
          this.confirmando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (res) => {
          this.confirmacion = res;
          this.pasoActual = 5;
          this.facturaConfirmada.emit(res);
        },
        error: (err) => {
          this.manejarErrorHttp(err, 'No fue posible confirmar la factura simulada.');
        },
      });
  }

  irAPaso(paso: 1 | 2 | 3 | 4 | 5): void {
    if (this.simulando || this.confirmando) return;
    if (paso === 1) {
      this.pasoActual = 1;
      return;
    }
    if ((paso === 2 || paso === 3 || paso === 4) && this.simulacion) {
      this.pasoActual = paso;
      return;
    }
    if (paso === 5 && this.confirmacion) {
      this.pasoActual = 5;
    }
  }

  toggleRecepcion(recepcionId: number): void {
    const existe = this.recepcionIdsSeleccionadas.includes(recepcionId);
    this.recepcionIdsSeleccionadas = existe
      ? this.recepcionIdsSeleccionadas.filter((id) => id !== recepcionId)
      : [...this.recepcionIdsSeleccionadas, recepcionId];
  }

  aplicarPropuestaBackend(prop: RecepcionPendienteFacturacionDto): void {
    if (prop.sucursalId) this.sucursalId = prop.sucursalId;
    if (prop.ordenCompraId) this.ordenCompraId = prop.ordenCompraId;
    if (!this.recepcionIdsSeleccionadas.includes(prop.recepcionId)) {
      this.recepcionIdsSeleccionadas = [...this.recepcionIdsSeleccionadas, prop.recepcionId];
    }
  }

  get recepcionesDisponiblesRelacion(): RecepcionPendienteFacturacionDto[] {
    const mapa = new Map<number, RecepcionPendienteFacturacionDto>();
    for (const r of this.simulacion?.recepcionesPropuestas ?? []) {
      mapa.set(r.recepcionId, r);
    }
    for (const r of this.recepcionesPendientes ?? []) {
      if (!mapa.has(r.recepcionId)) {
        mapa.set(r.recepcionId, r);
      }
    }
    return Array.from(mapa.values()).filter((r) => {
      if (this.ordenCompraId && r.ordenCompraId !== this.ordenCompraId) return false;
      if (this.sucursalId && r.sucursalId && r.sucursalId !== this.sucursalId) return false;
      return true;
    });
  }

  get etiquetaFirmaDigital(): string {
    const estado = this.simulacion?.estadoFirmaDigital;
    if (estado === 'PRESENTE_NO_VERIFICADA') return 'Presente, no verificada';
    if (estado === 'SIN_FIRMA') return 'Sin firma digital';
    if (estado === 'NO_APLICA') return 'No aplica';
    return estado || 'No determinada';
  }

  get etiquetaEstadoCdr(): string {
    const estado = this.simulacion?.estadoSunatCdr;
    if (estado === 'SIN_EVIDENCIA_CDR') {
      return 'Sin CDR adjunto (el sistema no afirma aceptación por SUNAT)';
    }
    if (estado === 'CDR_ACEPTADO_CON_EVIDENCIA_DOCUMENTAL') {
      return 'CDR presente con código de aceptación documental (firma criptográfica no verificada)';
    }
    if (estado === 'CDR_OBSERVADO_O_RECHAZADO') {
      return 'CDR observado o rechazado (el sistema no acredita aceptación SUNAT)';
    }
    return estado || 'Sin evidencia CDR';
  }

  get documentoNoDuplicado(): boolean {
    if (!this.simulacion) return false;
    return !this.simulacion.duplicadoPorHash && !this.simulacion.duplicadoPorSerieNumero;
  }

  get ocYRecepcionCompatibles(): boolean {
    if (!this.simulacion) return false;
    return !this.simulacion.diferencias.some((d) =>
      ['OC_REFERENCIA_NO_ENCONTRADA', 'RECEPCION_REFERENCIA_NO_ENCONTRADA', 'OC_RECEPCION_INCOMPATIBLE', 'PROVEEDOR_OC_INCOMPATIBLE', 'MONEDA_OC_INCOMPATIBLE', 'SUCURSAL_INCOMPATIBLE'].includes(
        d.codigo,
      ),
    );
  }

  private construirFirmaRelacion(): string {
    const recs = [...this.recepcionIdsSeleccionadas].sort((a, b) => a - b).join(',');
    return `${this.sucursalId ?? ''}|${this.ordenCompraId ?? ''}|${recs}|${this.tipoCambio ?? ''}`;
  }

  private manejarErrorHttp(err: unknown, fallback: string): void {
    const det = this.errorService.procesarError(err);
    const httpErr = err instanceof HttpErrorResponse ? err : null;
    const rawBody = httpErr?.error && typeof httpErr.error === 'object' ? httpErr.error : null;
    this.codigoError = String(rawBody?.codigoError ?? '');

    if (httpErr?.status === 409 || httpErr?.status === 422) {
      this.simulacionExpiradaOConflicto = true;
    }

    if (httpErr?.status === 400) {
      this.mensajeError = `Solicitud o archivo inválido (400): ${det.mensaje}`;
    } else if (httpErr?.status === 403) {
      this.mensajeError = `Acceso denegado (403): ${det.mensaje}`;
    } else if (httpErr?.status === 404) {
      this.mensajeError = `Referencia no encontrada (404): ${det.mensaje}`;
    } else if (httpErr?.status === 409) {
      this.mensajeError = `Conflicto o duplicado (409): ${det.mensaje}`;
    } else if (httpErr?.status === 422) {
      this.mensajeError =
        this.codigoError === 'SIMULACION_EXPIRADA'
          ? 'La simulación expiró antes de confirmar (422). Conservamos tus archivos y relación; presiona "Volver a simular".'
          : `Regla de negocio incumplida (422): ${det.mensaje}`;
    } else {
      this.mensajeError = det.mensaje || fallback;
    }
  }
}
