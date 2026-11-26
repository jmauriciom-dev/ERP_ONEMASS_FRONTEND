import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { PartidasPendientesConciliacionDto } from '../../../../../../../core/models/finanzas';
import { FormatoMonedaPipe } from '../../../../../../../shared/pipes/formato-moneda.pipe';
import {
  enmascararCuentaConciliacion,
  formatearPeriodoConciliacion,
} from '../../../../../../../shared/utils/conciliacion-bancaria.util';
import { obtenerClaseBadgeEstado } from '../../../../../../../shared/utils/estado-estilo';
import { exportarTablaCsv } from '../../../../../../../shared/utils/finanzas-fase3.util';

@Component({
  selector: 'app-conciliacion-partidas-pendientes',
  standalone: true,
  imports: [CommonModule, FormatoMonedaPipe],
  templateUrl: './conciliacion-partidas-pendientes.html',
})
export class ConciliacionPartidasPendientes {
  @Input() partidas: PartidasPendientesConciliacionDto | null = null;
  @Input() cargando = false;

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly enmascararCuenta = enmascararCuentaConciliacion;
  readonly formatearPeriodo = formatearPeriodoConciliacion;

  exportarCsv(): void {
    if (!this.partidas) return;
    const filas: (string | number)[][] = [];
    for (const l of this.partidas.lineasExtractoPendientes) {
      filas.push([
        'EXTRACTO_PENDIENTE',
        `Línea #${l.numeroLinea}`,
        l.fecha,
        l.referencia,
        l.descripcion,
        l.cargo.toFixed(2),
        l.abono.toFixed(2),
        l.estado,
      ]);
    }
    for (const m of this.partidas.movimientosLibrosEnTransito) {
      filas.push([
        'LIBROS_EN_TRANSITO',
        m.codigo,
        m.fechaOperacion,
        m.referencia,
        m.descripcion,
        m.cargo.toFixed(2),
        m.abono.toFixed(2),
        'En tránsito',
      ]);
    }

    exportarTablaCsv(
      ['Origen', 'Código/Línea', 'Fecha', 'Referencia', 'Descripción', 'Cargo', 'Abono', 'Estado'],
      filas,
      `partidas-pendientes-${this.partidas.codigo}.csv`,
    );
  }
}
