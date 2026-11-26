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
  PeriodoContableDto,
  ReabrirPeriodoContableDto,
} from '../../../../../../../core/models/finanzas';
import {
  LONGITUD_MAX_MOTIVO_REAPERTURA,
  LONGITUD_MIN_MOTIVO_REAPERTURA,
  formatearPeriodoContable,
  validarMotivoReapertura,
} from '../../../../../../../shared/utils/periodos-cierre.util';

@Component({
  selector: 'app-periodo-reapertura-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './periodo-reapertura-dialog.html',
})
export class PeriodoReaperturaDialog implements OnChanges {
  @Input() periodo: PeriodoContableDto | null = null;
  @Input() procesando = false;
  @Input() mensajeError: string | null = null;
  @Input() requiereRecarga = false;

  @Output() confirmar = new EventEmitter<ReabrirPeriodoContableDto>();
  @Output() recargar = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  readonly minLongitud = LONGITUD_MIN_MOTIVO_REAPERTURA;
  readonly maxLongitud = LONGITUD_MAX_MOTIVO_REAPERTURA;

  motivo = '';
  confirmacionExplicita = false;
  errorLocal: string | null = null;

  private ultimaKeyCargada: string | null = null;

  get nombrePeriodo(): string {
    if (!this.periodo) return '';
    return formatearPeriodoContable(this.periodo.anio, this.periodo.mes);
  }

  get validacionMotivo() {
    return validarMotivoReapertura(this.motivo);
  }

  get puedeConfirmar(): boolean {
    return !this.procesando && this.confirmacionExplicita && this.validacionMotivo.valido;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['periodo']) {
      if (this.periodo) {
        const key = `${this.periodo.periodoContableId}|${this.periodo.rowVersion}`;
        // En 409 Conflict se conserva el motivo ingresado por el usuario hasta recargar explícitamente.
        if (!this.requiereRecarga && this.ultimaKeyCargada !== key) {
          this.motivo = '';
          this.confirmacionExplicita = false;
          this.errorLocal = null;
          this.ultimaKeyCargada = key;
        }
      } else {
        this.ultimaKeyCargada = null;
        this.motivo = '';
        this.confirmacionExplicita = false;
        this.errorLocal = null;
      }
    }
  }

  recargarDatosServidor(): void {
    this.recargar.emit();
  }

  enviar(): void {
    if (!this.periodo || this.procesando) return;
    this.errorLocal = null;

    const val = this.validacionMotivo;
    if (!val.valido) {
      this.errorLocal = val.error ?? 'Motivo inválido.';
      return;
    }

    if (!this.confirmacionExplicita) {
      this.errorLocal = 'Marca la confirmación explícita de reapertura auditada.';
      return;
    }

    this.confirmar.emit({
      motivo: val.motivoNormalizado,
      rowVersion: this.periodo.rowVersion,
    });
  }
}
