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
  CerrarPeriodoContableDto,
  PeriodoContableDto,
  PrevalidacionCierrePeriodoDto,
} from '../../../../../../../core/models/finanzas';
import {
  fechaPerteneceAPeriodo,
  formatearPeriodoContable,
  obtenerUltimoDiaMesIso,
} from '../../../../../../../shared/utils/periodos-cierre.util';

@Component({
  selector: 'app-periodo-cierre-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './periodo-cierre-dialog.html',
})
export class PeriodoCierreDialog implements OnChanges, OnDestroy {
  @Input() periodo: PeriodoContableDto | null = null;
  @Input() prevalidacion: PrevalidacionCierrePeriodoDto | null = null;
  @Input() procesando = false;
  @Input() mensajeError: string | null = null;
  @Input() requiereRecarga = false;

  @Output() confirmar = new EventEmitter<CerrarPeriodoContableDto>();
  @Output() recargar = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  @ViewChild('dialogCard') dialogCard?: ElementRef<HTMLElement>;

  fechaCierre = '';
  confirmacionExplicita = false;
  errorLocal: string | null = null;

  private ultimaKeyCargada: string | null = null;
  private elementoPrevio: HTMLElement | null = null;

  get nombrePeriodo(): string {
    if (!this.periodo) return '';
    return formatearPeriodoContable(this.periodo.anio, this.periodo.mes);
  }

  get puedeConfirmar(): boolean {
    return (
      !this.procesando &&
      this.confirmacionExplicita &&
      Boolean(this.prevalidacion?.puedeCerrar)
    );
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
        // Evita sobrescribir la fecha seleccionada si ocurrió un 409 Conflict sin recargar.
        if (!this.requiereRecarga && this.ultimaKeyCargada !== key) {
          this.fechaCierre = obtenerUltimoDiaMesIso(this.periodo.anio, this.periodo.mes);
          this.confirmacionExplicita = false;
          this.errorLocal = null;
          this.ultimaKeyCargada = key;
        }
      } else {
        this.ultimaKeyCargada = null;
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
    this.ultimaKeyCargada = null;
    this.recargar.emit();
  }

  enviar(): void {
    if (!this.periodo || this.procesando) return;
    this.errorLocal = null;

    if (!this.prevalidacion?.puedeCerrar) {
      this.errorLocal = 'La prevalidación indica bloqueos; no es posible cerrar el período.';
      return;
    }

    if (
      this.fechaCierre.trim() &&
      !fechaPerteneceAPeriodo(this.fechaCierre, this.periodo.anio, this.periodo.mes)
    ) {
      this.errorLocal = `La fecha de cierre debe pertenecer al período ${String(this.periodo.mes).padStart(2, '0')}/${this.periodo.anio}.`;
      return;
    }

    if (!this.confirmacionExplicita) {
      this.errorLocal = 'Marca la confirmación explícita para cerrar el período contable.';
      return;
    }

    this.confirmar.emit({
      rowVersion: this.periodo.rowVersion,
      fechaCierre: this.fechaCierre.trim() || null,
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
