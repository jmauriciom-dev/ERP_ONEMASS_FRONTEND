import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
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
export class PeriodoReaperturaDialog implements OnChanges, OnDestroy {
  @Input() periodo: PeriodoContableDto | null = null;
  @Input() procesando = false;
  @Input() mensajeError: string | null = null;
  @Input() requiereRecarga = false;

  @Output() confirmar = new EventEmitter<ReabrirPeriodoContableDto>();
  @Output() recargar = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  @ViewChild('dialogCard') dialogCard?: ElementRef<HTMLElement>;

  readonly minLongitud = LONGITUD_MIN_MOTIVO_REAPERTURA;
  readonly maxLongitud = LONGITUD_MAX_MOTIVO_REAPERTURA;

  motivo = '';
  confirmacionExplicita = false;
  errorLocal: string | null = null;

  private ultimaKeyCargada: string | null = null;
  private elementoPrevio: HTMLElement | null = null;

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
        if (!changes['periodo'].previousValue && typeof document !== 'undefined') {
          this.elementoPrevio =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
          setTimeout(() => this.dialogCard?.nativeElement.focus());
        }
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
        this.restaurarFocoPrevio();
      }
    }
  }

  ngOnDestroy(): void {
    this.restaurarFocoPrevio();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.periodo && !this.procesando) {
      this.cerrar.emit();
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

  private restaurarFocoPrevio(): void {
    if (this.elementoPrevio && typeof this.elementoPrevio.focus === 'function') {
      const target = this.elementoPrevio;
      this.elementoPrevio = null;
      setTimeout(() => target.focus());
    }
  }
}
