import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CentroCostoListaDto,
  CuentaContableDto,
} from '../../../../../../../core/models/finanzas';
import { FormatoMonedaPipe } from '../../../../../../../shared/pipes/formato-moneda.pipe';
import {
  LineaEditorAsiento,
  cuentaRequiereCentroCosto,
  esCuentaMovimientoActiva,
  redondearDosDecimales,
} from '../../../../../../../shared/utils/asientos-manuales.util';

@Component({
  selector: 'app-asiento-lineas-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatoMonedaPipe],
  templateUrl: './asiento-lineas-editor.html',
})
export class AsientoLineasEditor {
  @Input() lineas: LineaEditorAsiento[] = [];
  @Input() cuentas: CuentaContableDto[] = [];
  @Input() centrosCosto: CentroCostoListaDto[] = [];
  @Input() monedaCodigo = 'PEN';
  @Input() bloqueado = false;

  @Output() lineasChange = new EventEmitter<LineaEditorAsiento[]>();

  get cuentasDisponibles(): CuentaContableDto[] {
    const movibles = this.cuentas.filter((c) => esCuentaMovimientoActiva(c));
    const idsExistentes = new Set(movibles.map((c) => c.cuentaContableId));
    const extras = this.cuentas.filter(
      (c) =>
        !idsExistentes.has(c.cuentaContableId) &&
        this.lineas.some((l) => l.cuentaContableId === c.cuentaContableId),
    );
    return [...movibles, ...extras].sort((a, b) => a.codigo.localeCompare(b.codigo));
  }

  get totalDebe(): number {
    return redondearDosDecimales(
      this.lineas.reduce((acc, item) => acc + (Number(item.debe) || 0), 0),
    );
  }

  get totalHaber(): number {
    return redondearDosDecimales(
      this.lineas.reduce((acc, item) => acc + (Number(item.haber) || 0), 0),
    );
  }

  get diferencia(): number {
    return redondearDosDecimales(Math.abs(this.totalDebe - this.totalHaber));
  }

  get estaCuadrado(): boolean {
    return this.totalDebe > 0 && this.totalDebe === this.totalHaber;
  }

  requiereCentroCostoLinea(linea: LineaEditorAsiento): boolean {
    if (!linea.cuentaContableId) return false;
    const cuenta = this.cuentas.find((c) => c.cuentaContableId === Number(linea.cuentaContableId));
    return cuentaRequiereCentroCosto(cuenta);
  }

  tieneAmbosMontos(linea: LineaEditorAsiento): boolean {
    return (Number(linea.debe) || 0) > 0 && (Number(linea.haber) || 0) > 0;
  }

  agregarLinea(): void {
    if (this.bloqueado) return;
    const actualizadas: LineaEditorAsiento[] = [
      ...this.lineas,
      {
        cuentaContableId: null,
        centroCostoId: null,
        sucursalId: null,
        debe: 0,
        haber: 0,
        referencia: '',
      },
    ];
    this.emitirCambio(actualizadas);
  }

  eliminarLinea(index: number): void {
    if (this.bloqueado || this.lineas.length <= 2) return;
    const actualizadas = this.lineas.filter((_, i) => i !== index);
    this.emitirCambio(actualizadas);
  }

  onCambioCuenta(index: number, cuentaId: number | null): void {
    const idNum = cuentaId ? Number(cuentaId) : null;
    const actualizadas = this.lineas.map((l, i) =>
      i === index ? { ...l, cuentaContableId: idNum } : l,
    );
    this.emitirCambio(actualizadas);
  }

  onCambioCentroCosto(index: number, centroCostoId: number | null): void {
    const idNum = centroCostoId ? Number(centroCostoId) : null;
    const actualizadas = this.lineas.map((l, i) =>
      i === index ? { ...l, centroCostoId: idNum } : l,
    );
    this.emitirCambio(actualizadas);
  }

  onCambioMonto(index: number, campo: 'debe' | 'haber', valor: number | string | null): void {
    const numero = valor === null || valor === '' ? 0 : Number(valor);
    const limpio = Number.isFinite(numero) && numero >= 0 ? numero : 0;
    const actualizadas = this.lineas.map((l, i) =>
      i === index ? { ...l, [campo]: limpio } : l,
    );
    this.emitirCambio(actualizadas);
  }

  onCambioReferencia(index: number, referencia: string): void {
    const actualizadas = this.lineas.map((l, i) =>
      i === index ? { ...l, referencia } : l,
    );
    this.emitirCambio(actualizadas);
  }

  private emitirCambio(actualizadas: LineaEditorAsiento[]): void {
    this.lineas = actualizadas;
    this.lineasChange.emit(actualizadas);
  }
}
