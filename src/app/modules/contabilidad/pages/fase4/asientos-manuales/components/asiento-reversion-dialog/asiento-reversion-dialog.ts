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
  AsientoContableConsultaDto,
  PeriodoContableDto,
  ReversarAsientoContableDto,
} from '../../../../../../../core/models/finanzas';
import { FormatoMonedaPipe } from '../../../../../../../shared/pipes/formato-moneda.pipe';
import {
  aFechaInputIso,
  formatearFechaPeru,
  obtenerPeriodoParaFecha,
} from '../../../../../../../shared/utils/asientos-manuales.util';
import { fechaHoyIso } from '../../../../../../../shared/utils/finanzas-fase3.util';

@Component({
  selector: 'app-asiento-reversion-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatoMonedaPipe],
  templateUrl: './asiento-reversion-dialog.html',
})
export class AsientoReversionDialog implements OnChanges, OnDestroy {
  @Input() asiento: AsientoContableConsultaDto | null = null;
  @Input() periodos: PeriodoContableDto[] = [];
  @Input() procesando = false;
  @Input() mensajeError: string | null = null;
  @Input() requiereRecarga = false;

  @Output() confirmar = new EventEmitter<ReversarAsientoContableDto>();
  @Output() recargar = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  @ViewChild('dialogCard') dialogCard?: ElementRef<HTMLElement>;

  fechaReversion = fechaHoyIso();
  periodoReversionId: number | null = null;
  motivo = '';
  errorLocal: string | null = null;

  private ultimoId = 0;
  private elementoPrevio: HTMLElement | null = null;

  readonly formatearFecha = formatearFechaPeru;

  get periodosAbiertos(): PeriodoContableDto[] {
    return this.periodos.filter((p) => p.estado === 'Abierto');
  }

  get periodoSeleccionado(): PeriodoContableDto | null {
    return (
      this.periodos.find((p) => p.periodoContableId === Number(this.periodoReversionId)) ?? null
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['asiento']) {
      if (this.asiento) {
        if (!changes['asiento'].previousValue && typeof document !== 'undefined') {
          this.elementoPrevio =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
          setTimeout(() => this.dialogCard?.nativeElement.focus());
        }
        if (this.asiento.asientoContableId !== this.ultimoId) {
          this.ultimoId = this.asiento.asientoContableId;
          this.fechaReversion = fechaHoyIso() || aFechaInputIso(this.asiento.fechaContable);
          this.motivo = '';
          this.errorLocal = null;
          this.sincronizarPeriodoPorFecha();
        }
      } else {
        this.ultimoId = 0;
        this.restaurarFocoPrevio();
      }
    } else if (changes['periodos'] && !this.periodoReversionId) {
      this.sincronizarPeriodoPorFecha();
    }
  }

  ngOnDestroy(): void {
    this.restaurarFocoPrevio();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.asiento && !this.procesando) {
      this.cerrar.emit();
    }
  }

  onCambioFechaReversion(): void {
    this.errorLocal = null;
    this.sincronizarPeriodoPorFecha();
  }

  enviar(): void {
    if (!this.asiento || this.procesando) return;
    this.errorLocal = null;

    if (!this.fechaReversion?.trim()) {
      this.errorLocal = 'Selecciona la fecha de reversión.';
      return;
    }

    if (!this.periodoReversionId || this.periodoReversionId <= 0) {
      this.errorLocal = 'Selecciona un período contable Abierto para la reversión.';
      return;
    }

    const periodo = this.periodoSeleccionado;
    if (periodo && periodo.estado !== 'Abierto') {
      this.errorLocal = 'El período seleccionado está Cerrado; elige un período Abierto.';
      return;
    }

    if (periodo) {
      const partes = this.fechaReversion.split('-');
      const anioFecha = Number(partes[0]);
      const mesFecha = Number(partes[1]);
      if (periodo.anio !== anioFecha || periodo.mes !== mesFecha) {
        this.errorLocal = `La fecha de reversión (${formatearFechaPeru(this.fechaReversion)}) no coincide con el período ${String(periodo.mes).padStart(2, '0')}/${periodo.anio}.`;
        return;
      }
    }

    if (!this.motivo.trim()) {
      this.errorLocal = 'Ingresa el motivo obligatorio de la reversión.';
      return;
    }

    this.confirmar.emit({
      fechaReversion: this.fechaReversion,
      periodoReversionId: Number(this.periodoReversionId),
      motivo: this.motivo.trim(),
      rowVersion: this.asiento.rowVersion,
    });
  }

  private sincronizarPeriodoPorFecha(): void {
    const coincidente = obtenerPeriodoParaFecha(this.fechaReversion, this.periodos);
    if (coincidente && coincidente.estado === 'Abierto') {
      this.periodoReversionId = coincidente.periodoContableId;
      return;
    }
    const abierto = this.periodosAbiertos[0];
    this.periodoReversionId = abierto ? abierto.periodoContableId : null;
  }

  private restaurarFocoPrevio(): void {
    if (this.elementoPrevio && typeof this.elementoPrevio.focus === 'function') {
      const target = this.elementoPrevio;
      this.elementoPrevio = null;
      setTimeout(() => target.focus());
    }
  }
}
