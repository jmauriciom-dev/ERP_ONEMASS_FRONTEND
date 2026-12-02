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
import { Proveedor } from '../../../../../../core/models/compras/proveedor';
import {
  ConfirmacionFacturaProveedorRespuestaDto,
  PrecargaRecepcionFacturaDto,
  RecepcionPendienteFacturacionDto,
  SimulacionFacturaProveedorRespuestaDto,
  SimularFacturaDualDto,
  SimularFacturaDualLineaDto,
} from '../../../../../../core/models/finanzas';
import { SucursalAutorizadaDto } from '../../../../../../core/models/seguridad/sucursal-contexto';
import { AuthService } from '../../../../../../core/services/auth';
import {
  ErrorFinanzasService,
  IngresoFacturaProveedorService,
} from '../../../../../../core/services/finanzas';
import { FormatoMonedaPipe } from '../../../../../../shared/pipes/formato-moneda.pipe';

@Component({
  selector: 'app-simulador-factura-proveedor',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatoMonedaPipe],
  templateUrl: './simulador-factura-proveedor.html',
  styleUrl: './simulador-factura-proveedor.css',
})
export class SimuladorFacturaProveedor implements OnChanges {
  private readonly auth = inject(AuthService);
  private readonly ingresoService = inject(IngresoFacturaProveedorService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() precarga: PrecargaRecepcionFacturaDto | null = null;
  @Input() sucursalesDisponibles: SucursalAutorizadaDto[] = [];
  @Input() sucursalActivaId: number | null = null;
  @Input() proveedores: Proveedor[] = [];
  @Input() ordenesCompra: OrdenCompraLista[] = [];
  @Input() recepcionesPendientes: RecepcionPendienteFacturacionDto[] = [];

  @Output() cerrar = new EventEmitter<void>();
  @Output() facturaConfirmada = new EventEmitter<ConfirmacionFacturaProveedorRespuestaDto>();
  @Output() solicitarValidar = new EventEmitter<number>();

  sucursalId: number | null = null;
  proveedorId: number | null = null;
  rucProveedor = '';
  tipoComprobanteCodigo = 'FACTURA';
  serie = 'SIM1';
  numero = '00000001';
  fechaEmision = new Date().toISOString().slice(0, 10);
  fechaVencimiento = '';
  monedaCodigo = 'PEN';
  tipoCambio: number | null = 1;
  ordenCompraId: number | null = null;
  recepcionIdsSeleccionadas: number[] = [];
  lineas: SimularFacturaDualLineaDto[] = [this.crearLineaVacia()];

  simulando = false;
  confirmando = false;
  simulacion: SimulacionFacturaProveedorRespuestaDto | null = null;
  confirmacion: ConfirmacionFacturaProveedorRespuestaDto | null = null;
  mensajeError = '';
  codigoError = '';
  simulacionExpiradaOConflicto = false;
  dirty = false;
  private idempotencyKeyActual = '';

  get puedeUsarSimulador(): boolean {
    const roles = this.auth.usuario?.()?.roles ?? [];
    return this.ingresoService.puedeUsarSimulador(roles);
  }

  get serieValida(): boolean {
    return /^SIM[A-Z0-9]{1,7}$/i.test((this.serie || '').trim());
  }

  get totalSubtotal(): number {
    return this.redondear2(this.lineas.reduce((acc, l) => acc + Number(l.subtotal || 0), 0));
  }

  get totalImpuesto(): number {
    return this.redondear2(
      this.lineas.reduce((acc, l) => acc + Number(l.importeImpuesto || 0), 0),
    );
  }

  get totalGeneral(): number {
    return this.redondear2(this.lineas.reduce((acc, l) => acc + Number(l.importeTotal || 0), 0));
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['precarga'] || changes['sucursalActivaId']) {
      this.aplicarPrecarga();
    }
  }

  private aplicarPrecarga(): void {
    if (this.precarga) {
      this.sucursalId = this.precarga.sucursalId ?? this.sucursalActivaId ?? null;
      this.proveedorId = this.precarga.proveedorId ?? null;
      this.rucProveedor = this.precarga.proveedorRuc ?? '';
      this.monedaCodigo = this.precarga.monedaCodigo ?? 'PEN';
      this.tipoCambio = this.precarga.tipoCambio ?? 1;
      this.ordenCompraId = this.precarga.ordenCompraId ?? null;
      this.recepcionIdsSeleccionadas = [...(this.precarga.recepcionIds ?? [])];

      if (this.precarga.lineas && this.precarga.lineas.length > 0) {
        this.lineas = this.precarga.lineas
          .filter((l) => Number(l.saldoPendienteFacturar) > 0)
          .map((l) => this.mapearLineaPendiente(l));
      }
      if (this.lineas.length === 0) {
        this.lineas = [this.crearLineaVacia()];
      }
      this.dirty = true;
    } else if (this.sucursalId === null && this.sucursalActivaId) {
      this.sucursalId = this.sucursalActivaId;
    }
  }

  tieneCambiosSinGuardar(): boolean {
    if (this.confirmacion) return false;
    return this.dirty || Boolean(this.simulacion);
  }

  onProveedorChange(provId: number | null): void {
    this.proveedorId = provId;
    this.dirty = true;
    const encontrado = this.proveedores.find((p) => p.proveedorId === provId);
    if (encontrado) {
      this.rucProveedor = encontrado.ruc;
      if (encontrado.monedaCodigo) {
        this.monedaCodigo = encontrado.monedaCodigo;
      }
    }
  }

  onSerieBlur(): void {
    const clean = (this.serie || '').trim().toUpperCase();
    this.serie = clean ? (clean.startsWith('SIM') ? clean : `SIM${clean}`) : 'SIM1';
    this.dirty = true;
  }

  toggleRecepcion(recepcionId: number): void {
    this.dirty = true;
    const existe = this.recepcionIdsSeleccionadas.includes(recepcionId);
    this.recepcionIdsSeleccionadas = existe
      ? this.recepcionIdsSeleccionadas.filter((id) => id !== recepcionId)
      : [...this.recepcionIdsSeleccionadas, recepcionId];
  }

  cargarLineasDesdeRecepciones(): void {
    const seleccionadas = this.recepcionesPendientes.filter((r) =>
      this.recepcionIdsSeleccionadas.includes(r.recepcionId),
    );
    if (seleccionadas.length === 0) return;

    const primera = seleccionadas[0];
    this.sucursalId = primera.sucursalId ?? this.sucursalId;
    this.proveedorId = primera.proveedorId;
    this.rucProveedor = primera.proveedorRuc;
    this.ordenCompraId = primera.ordenCompraId;
    this.monedaCodigo = primera.monedaCodigo || 'PEN';
    this.tipoCambio = primera.tipoCambioOc || 1;

    const nuevasLineas: SimularFacturaDualLineaDto[] = [];
    for (const r of seleccionadas) {
      for (const l of r.lineas) {
        if (Number(l.saldoPendienteFacturar) > 0) {
          nuevasLineas.push(this.mapearLineaPendiente(l));
        }
      }
    }
    if (nuevasLineas.length > 0) {
      this.lineas = nuevasLineas;
    }
    this.dirty = true;
  }

  agregarLinea(): void {
    this.lineas = [...this.lineas, this.crearLineaVacia()];
    this.dirty = true;
  }

  eliminarLinea(index: number): void {
    if (this.lineas.length <= 1) return;
    this.lineas = this.lineas.filter((_, i) => i !== index);
    this.dirty = true;
  }

  recalcularLinea(linea: SimularFacturaDualLineaDto, actualizarIgv = true): void {
    this.dirty = true;
    const cant = Number(linea.cantidad || 0);
    const precio = Number(linea.precioUnitario || 0);
    const desc = Number(linea.descuento || 0);
    const pct = Number(linea.porcentajeImpuesto ?? 18);

    linea.subtotal = this.redondear2(Math.max(0, cant * precio - desc));
    if (actualizarIgv) {
      linea.importeImpuesto = this.redondear2((linea.subtotal * pct) / 100);
    }
    linea.importeTotal = this.redondear2(linea.subtotal + Number(linea.importeImpuesto || 0));
  }

  simular(): void {
    if (this.simulando) return;
    if (!this.puedeUsarSimulador) {
      this.mensajeError =
        'El simulador solo está disponible en Development/Testing con el rol ACCESO_GENERAL_PRUEBAS.';
      return;
    }

    this.onSerieBlur();
    if (!this.serieValida) {
      this.mensajeError = 'La serie del simulador debe comenzar con el prefijo SIM (ej. SIM1).';
      return;
    }

    if (!this.rucProveedor || this.rucProveedor.trim().length !== 11) {
      this.mensajeError = 'Debe seleccionar o ingresar un RUC de proveedor de 11 dígitos.';
      return;
    }

    if (!this.numero.trim()) {
      this.mensajeError = 'Debe ingresar el correlativo del comprobante.';
      return;
    }

    const dto: SimularFacturaDualDto = {
      rucProveedor: this.rucProveedor.trim(),
      proveedorId: this.proveedorId,
      tipoComprobanteCodigo: this.tipoComprobanteCodigo,
      serie: this.serie.trim().toUpperCase(),
      numero: this.numero.trim(),
      fechaEmision: this.fechaEmision,
      fechaVencimiento: this.fechaVencimiento.trim() || null,
      monedaCodigo: this.monedaCodigo,
      tipoCambio: this.monedaCodigo === 'PEN' ? 1 : Number(this.tipoCambio || 1),
      baseGravada: this.totalImpuesto > 0 ? this.totalSubtotal : 0,
      baseExonerada: this.totalImpuesto === 0 ? this.totalSubtotal : 0,
      baseInafecta: 0,
      subtotal: this.totalSubtotal,
      descuentoTotal: 0,
      impuesto: this.totalImpuesto,
      importeTotal: this.totalGeneral,
      ordenCompraId: this.ordenCompraId,
      recepcionIds: [...this.recepcionIdsSeleccionadas],
      sucursalId: this.sucursalId,
      lineas: this.lineas.map((l) => ({ ...l })),
    };

    this.simulando = true;
    this.mensajeError = '';
    this.codigoError = '';
    this.simulacionExpiradaOConflicto = false;
    this.confirmacion = null;

    this.ingresoService
      .simularDesdeSimulador(dto)
      .pipe(
        finalize(() => {
          this.simulando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (res) => {
          this.simulacion = res;
          this.idempotencyKeyActual = `SIM-${res.simulacionId}`;
        },
        error: (err) => {
          this.manejarErrorHttp(err, 'No fue posible simular la factura.');
        },
      });
  }

  confirmar(): void {
    if (!this.simulacion || !this.simulacion.puedeConfirmar || this.confirmando) return;
    if (!this.puedeUsarSimulador) {
      this.mensajeError = 'Operación bloqueada para este entorno o rol.';
      return;
    }

    this.confirmando = true;
    this.mensajeError = '';
    this.codigoError = '';
    this.simulacionExpiradaOConflicto = false;

    this.ingresoService
      .confirmarSimulacion(this.simulacion.simulacionId, {
        hashContenidoValidado: this.simulacion.hashContenidoValidado,
        idempotencyKey: this.idempotencyKeyActual || `SIM-${this.simulacion.simulacionId}`,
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
          this.dirty = false;
          this.facturaConfirmada.emit(res);
        },
        error: (err) => {
          this.manejarErrorHttp(err, 'No fue posible confirmar la factura simulada.');
        },
      });
  }

  get recepcionesFiltradas(): RecepcionPendienteFacturacionDto[] {
    return this.recepcionesPendientes.filter((r) => {
      if (this.sucursalId && r.sucursalId && r.sucursalId !== this.sucursalId) return false;
      if (this.ordenCompraId && r.ordenCompraId !== this.ordenCompraId) return false;
      return true;
    });
  }

  private mapearLineaPendiente(
    l: NonNullable<PrecargaRecepcionFacturaDto['lineas']>[number],
  ): SimularFacturaDualLineaDto {
    const cantidad = Number(l.saldoPendienteFacturar);
    const precioUnitario = Number(l.precioUnitarioOc);
    const pct = Number(l.porcentajeImpuesto ?? 18);
    const subtotal = this.redondear2(cantidad * precioUnitario);
    const importeImpuesto = this.redondear2((subtotal * pct) / 100);
    return {
      codigoProducto: l.sku,
      descripcion: l.productoNombre,
      cantidad,
      precioUnitario,
      descuento: 0,
      subtotal,
      porcentajeImpuesto: pct,
      importeImpuesto,
      importeTotal: this.redondear2(subtotal + importeImpuesto),
      recepcionDetalleId: l.recepcionDetalleId,
    };
  }

  private crearLineaVacia(): SimularFacturaDualLineaDto {
    return {
      codigoProducto: '',
      descripcion: '',
      cantidad: 1,
      precioUnitario: 0,
      descuento: 0,
      subtotal: 0,
      porcentajeImpuesto: 18,
      importeImpuesto: 0,
      importeTotal: 0,
    };
  }

  private redondear2(val: number): number {
    return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
  }

  private manejarErrorHttp(err: unknown, fallback: string): void {
    const det = this.errorService.procesarError(err);
    const httpErr = err instanceof HttpErrorResponse ? err : null;
    const rawBody = httpErr?.error && typeof httpErr.error === 'object' ? httpErr.error : null;
    this.codigoError = String(rawBody?.codigoError ?? '');

    if (httpErr?.status === 409 || httpErr?.status === 422) {
      this.simulacionExpiradaOConflicto = true;
    }

    if (httpErr?.status === 403) {
      this.mensajeError = `Acceso denegado (403): ${det.mensaje}`;
    } else if (httpErr?.status === 404) {
      this.mensajeError = `Referencia no encontrada (404): ${det.mensaje}`;
    } else if (httpErr?.status === 409) {
      this.mensajeError = `Conflicto o duplicado (409): ${det.mensaje}`;
    } else if (httpErr?.status === 422) {
      this.mensajeError =
        this.codigoError === 'SIMULACION_EXPIRADA'
          ? 'La simulación expiró (422). Conservamos los datos ingresados para volver a simular.'
          : `Regla incumplida (422): ${det.mensaje}`;
    } else {
      this.mensajeError = det.mensaje || fallback;
    }
  }
}
