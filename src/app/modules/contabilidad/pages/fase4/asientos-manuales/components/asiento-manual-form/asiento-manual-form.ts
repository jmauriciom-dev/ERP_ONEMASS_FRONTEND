import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AsientoContableConsultaDto,
  CentroCostoListaDto,
  CrearAsientoManualDto,
  CuentaContableDto,
  EditarAsientoManualDto,
  PeriodoContableDto,
  TipoOperacionAsientoManual,
} from '../../../../../../../core/models/finanzas';
import { SucursalCatalogo } from '../../../../../../../core/models/compras/catalogos';
import { fechaHoyIso } from '../../../../../../../shared/utils/finanzas-fase3.util';
import {
  LineaEditorAsiento,
  MONEDAS_ASIENTO,
  TIPOS_OPERACION_MANUAL,
  aFechaInputIso,
  esPeriodoAbiertoParaFecha,
  mapearLineasParaPayload,
  obtenerLineasAsiento,
  obtenerPeriodoParaFecha,
  validarFormularioAsientoManual,
} from '../../../../../../../shared/utils/asientos-manuales.util';
import { AsientoLineasEditor } from '../asiento-lineas-editor/asiento-lineas-editor';

export interface GuardarAsientoManualEvento {
  esEdicion: boolean;
  asientoContableId?: number;
  payloadCrear?: CrearAsientoManualDto;
  payloadEditar?: EditarAsientoManualDto;
}

@Component({
  selector: 'app-asiento-manual-form',
  standalone: true,
  imports: [CommonModule, FormsModule, AsientoLineasEditor],
  templateUrl: './asiento-manual-form.html',
})
export class AsientoManualForm implements OnChanges {
  @Input() asientoEditar: AsientoContableConsultaDto | null = null;
  @Input() cuentas: CuentaContableDto[] = [];
  @Input() centrosCosto: CentroCostoListaDto[] = [];
  @Input() periodos: PeriodoContableDto[] = [];
  @Input() sucursales: SucursalCatalogo[] = [];
  @Input() sucursalPredeterminadaId: number | null = null;
  @Input() tieneAlcanceGlobal = true;
  @Input() procesando = false;
  @Input() mensajeError: string | null = null;
  @Input() requiereRecarga = false;

  @Output() guardar = new EventEmitter<GuardarAsientoManualEvento>();
  @Output() recargar = new EventEmitter<number>();
  @Output() cancelar = new EventEmitter<void>();

  readonly tiposOperacion = TIPOS_OPERACION_MANUAL;
  readonly monedas = MONEDAS_ASIENTO;

  tipoOperacionCodigo: TipoOperacionAsientoManual = 'ASIENTO_MANUAL';
  fechaContable = fechaHoyIso();
  monedaCodigo = 'PEN';
  tipoCambio: number | null = 1;
  sucursalId: number | null = null;
  glosa = '';
  lineas: LineaEditorAsiento[] = this.crearLineasIniciales();

  erroresValidacion: string[] = [];
  private ultimoAsientoCargadoKey: string | null = null;

  get esEdicion(): boolean {
    return Boolean(this.asientoEditar?.asientoContableId);
  }

  get periodoParaFecha(): PeriodoContableDto | null {
    return obtenerPeriodoParaFecha(this.fechaContable, this.periodos);
  }

  get periodoFechaAbierto(): boolean {
    return esPeriodoAbiertoParaFecha(this.fechaContable, this.periodos);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['asientoEditar']) {
      if (this.asientoEditar) {
        const nuevaKey = `${this.asientoEditar.asientoContableId}|${this.asientoEditar.rowVersion}`;
        // Evita sobreescribir los cambios del usuario si acaba de ocurrir un 409 Conflict sin recargar.
        if (!this.requiereRecarga && this.ultimoAsientoCargadoKey !== nuevaKey) {
          this.cargarDesdeAsiento(this.asientoEditar);
          this.ultimoAsientoCargadoKey = nuevaKey;
        }
      } else {
        this.ultimoAsientoCargadoKey = null;
        this.reiniciarNuevo();
      }
    }

    if (!this.esEdicion && changes['sucursalPredeterminadaId'] && !this.sucursalId) {
      this.sucursalId = this.sucursalPredeterminadaId;
    }
  }

  recargarCambiosServidor(): void {
    if (!this.asientoEditar) return;
    this.ultimoAsientoCargadoKey = null;
    this.recargar.emit(this.asientoEditar.asientoContableId);
  }

  onCambioMoneda(): void {
    if (this.monedaCodigo === 'PEN') {
      this.tipoCambio = 1;
    } else if (!this.tipoCambio || this.tipoCambio <= 0) {
      this.tipoCambio = null;
    }
  }

  enviarFormulario(): void {
    if (this.procesando) return;

    const validacion = validarFormularioAsientoManual({
      tipoOperacionCodigo: this.tipoOperacionCodigo,
      fechaContable: this.fechaContable,
      monedaCodigo: this.monedaCodigo,
      tipoCambio: this.monedaCodigo === 'PEN' ? (this.tipoCambio ?? 1) : this.tipoCambio,
      glosa: this.glosa,
      lineas: this.lineas,
      cuentas: this.cuentas,
      periodos: this.periodos,
      sucursalId: this.sucursalId,
      requiereSucursal: !this.tieneAlcanceGlobal,
    });

    this.erroresValidacion = validacion.errores;
    if (!validacion.valido) {
      return;
    }

    const basePayload: CrearAsientoManualDto = {
      tipoOperacionCodigo: this.tipoOperacionCodigo,
      fechaContable: this.fechaContable,
      monedaCodigo: this.monedaCodigo,
      tipoCambio: this.monedaCodigo === 'PEN' ? 1 : Number(this.tipoCambio),
      sucursalId: this.sucursalId ? Number(this.sucursalId) : null,
      glosa: this.glosa.trim(),
      lineas: mapearLineasParaPayload(this.lineas, this.sucursalId ? Number(this.sucursalId) : null),
    };

    if (this.esEdicion && this.asientoEditar) {
      this.guardar.emit({
        esEdicion: true,
        asientoContableId: this.asientoEditar.asientoContableId,
        payloadEditar: {
          ...basePayload,
          rowVersion: this.asientoEditar.rowVersion,
        },
      });
      return;
    }

    this.guardar.emit({
      esEdicion: false,
      payloadCrear: basePayload,
    });
  }

  /** Permite forzar la recarga en el formulario cuando el usuario confirma recargar tras un 409. */
  aplicarAsientoRecargado(asiento: AsientoContableConsultaDto): void {
    this.cargarDesdeAsiento(asiento);
    this.ultimoAsientoCargadoKey = `${asiento.asientoContableId}|${asiento.rowVersion}`;
  }

  private reiniciarNuevo(): void {
    this.tipoOperacionCodigo = 'ASIENTO_MANUAL';
    this.fechaContable = fechaHoyIso();
    this.monedaCodigo = 'PEN';
    this.tipoCambio = 1;
    this.sucursalId = this.sucursalPredeterminadaId;
    this.glosa = '';
    this.lineas = this.crearLineasIniciales();
    this.erroresValidacion = [];
  }

  private cargarDesdeAsiento(asiento: AsientoContableConsultaDto): void {
    this.tipoOperacionCodigo =
      asiento.tipoOperacionCodigo === 'AJUSTE_CONTABLE' ? 'AJUSTE_CONTABLE' : 'ASIENTO_MANUAL';
    this.fechaContable = aFechaInputIso(asiento.fechaContable) || fechaHoyIso();
    this.monedaCodigo = asiento.monedaCodigo || 'PEN';
    this.tipoCambio =
      this.monedaCodigo === 'PEN' ? 1 : Number(asiento.tipoCambio ?? 0) || null;
    this.sucursalId = asiento.sucursalId ?? null;
    this.glosa = asiento.glosa || '';
    const detalles = obtenerLineasAsiento(asiento);
    this.lineas =
      detalles.length >= 2
        ? detalles.map((d) => ({
            cuentaContableId: d.cuentaContableId ?? null,
            centroCostoId: d.centroCostoId ?? null,
            sucursalId: d.sucursalId ?? asiento.sucursalId ?? null,
            debe: Number(d.debe) || 0,
            haber: Number(d.haber) || 0,
            referencia: d.referencia ?? '',
          }))
        : this.crearLineasIniciales();
    this.erroresValidacion = [];
  }

  private crearLineasIniciales(): LineaEditorAsiento[] {
    return [
      {
        cuentaContableId: null,
        centroCostoId: null,
        sucursalId: null,
        debe: 0,
        haber: 0,
        referencia: '',
      },
      {
        cuentaContableId: null,
        centroCostoId: null,
        sucursalId: null,
        debe: 0,
        haber: 0,
        referencia: '',
      },
    ];
  }
}
