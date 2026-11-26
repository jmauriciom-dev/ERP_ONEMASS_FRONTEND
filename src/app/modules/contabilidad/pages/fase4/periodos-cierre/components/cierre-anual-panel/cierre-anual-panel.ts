import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  AsientoCierreEjercicioRespuestaDto,
  AsientoContableConsultaDto,
  PeriodoContableDto,
} from '../../../../../../../core/models/finanzas';
import { FormatoMonedaPipe } from '../../../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../../../shared/utils/estado-estilo';
import {
  evaluarPrecondicionesCierreAnual,
  puedeContabilizarAsientoCierreAnual,
  puedeEjecutarCierreAnual,
} from '../../../../../../../shared/utils/periodos-cierre.util';

@Component({
  selector: 'app-cierre-anual-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FormatoMonedaPipe],
  templateUrl: './cierre-anual-panel.html',
})
export class CierreAnualPanel {
  @Input() anioSeleccionado = new Date().getFullYear();
  @Input() periodos: PeriodoContableDto[] = [];
  @Input() rolesUsuario: readonly string[] = [];
  @Input() procesandoGeneracion = false;
  @Input() procesandoContabilizacion = false;
  @Input() resultado: AsientoCierreEjercicioRespuestaDto | null = null;
  @Input() mensajeError: string | null = null;

  @Output() anioSeleccionadoChange = new EventEmitter<number>();
  @Output() generarCierre = new EventEmitter<number>();
  @Output() contabilizarAsientoCierre = new EventEmitter<AsientoContableConsultaDto>();

  confirmacionCierreAnual = false;
  mostrarConfirmacionContabilizar = false;

  readonly badgeEstado = obtenerClaseBadgeEstado;

  get ejerciciosDisponibles(): number[] {
    const anios = new Set<number>([this.anioSeleccionado, new Date().getFullYear()]);
    for (const p of this.periodos) {
      anios.add(p.anio);
    }
    return Array.from(anios).sort((a, b) => b - a);
  }

  get resumenPrecondiciones() {
    return evaluarPrecondicionesCierreAnual(Number(this.anioSeleccionado), this.periodos);
  }

  get puedeGenerar(): boolean {
    return puedeEjecutarCierreAnual(this.rolesUsuario);
  }

  get puedeContabilizar(): boolean {
    return puedeContabilizarAsientoCierreAnual(this.resultado?.asiento, this.rolesUsuario);
  }

  onCambioAnio(anio: number): void {
    this.anioSeleccionado = Number(anio);
    this.confirmacionCierreAnual = false;
    this.mostrarConfirmacionContabilizar = false;
    this.anioSeleccionadoChange.emit(this.anioSeleccionado);
  }

  solicitarGeneracion(): void {
    if (!this.puedeGenerar || this.procesandoGeneracion || !this.confirmacionCierreAnual) {
      return;
    }
    this.generarCierre.emit(Number(this.anioSeleccionado));
  }

  confirmarContabilizar(): void {
    if (!this.resultado?.asiento || !this.puedeContabilizar || this.procesandoContabilizacion) {
      return;
    }
    this.mostrarConfirmacionContabilizar = false;
    this.contabilizarAsientoCierre.emit(this.resultado.asiento);
  }
}
