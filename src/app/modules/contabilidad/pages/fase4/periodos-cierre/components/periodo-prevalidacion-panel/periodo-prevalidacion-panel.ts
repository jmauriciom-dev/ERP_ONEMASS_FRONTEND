import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import {
  PeriodoContableDto,
  PrevalidacionCierrePeriodoDto,
} from '../../../../../../../core/models/finanzas';
import { FormatoMonedaPipe } from '../../../../../../../shared/pipes/formato-moneda.pipe';
import {
  formatearPeriodoContable,
  puedeCerrarPeriodoContable,
  tieneRolCierrePeriodo,
} from '../../../../../../../shared/utils/periodos-cierre.util';

@Component({
  selector: 'app-periodo-prevalidacion-panel',
  standalone: true,
  imports: [CommonModule, FormatoMonedaPipe],
  templateUrl: './periodo-prevalidacion-panel.html',
})
export class PeriodoPrevalidacionPanel {
  @Input() periodo: PeriodoContableDto | null = null;
  @Input() prevalidacion: PrevalidacionCierrePeriodoDto | null = null;
  @Input() cargando = false;
  @Input() rolesUsuario: readonly string[] = [];

  @Output() reevaluar = new EventEmitter<PeriodoContableDto>();
  @Output() solicitarCerrar = new EventEmitter<PeriodoContableDto>();
  @Output() cerrarPanel = new EventEmitter<void>();

  get nombrePeriodo(): string {
    if (!this.periodo) return '';
    return formatearPeriodoContable(this.periodo.anio, this.periodo.mes);
  }

  get puedeVerBotonCierre(): boolean {
    return (
      Boolean(this.periodo && this.periodo.estado === 'Abierto') &&
      tieneRolCierrePeriodo(this.rolesUsuario)
    );
  }

  get botonCierreHabilitado(): boolean {
    return puedeCerrarPeriodoContable(this.periodo, this.rolesUsuario, this.prevalidacion);
  }
}
