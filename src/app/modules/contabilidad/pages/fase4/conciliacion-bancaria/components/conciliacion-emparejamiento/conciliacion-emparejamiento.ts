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
  ConciliacionBancariaDetalleDto,
  ExtractoBancarioLineaDto,
  PartidaLibroPendienteDto,
  ResultadoEmparejamientoAutomaticoDto,
} from '../../../../../../../core/models/finanzas';
import { FormatoMonedaPipe } from '../../../../../../../shared/pipes/formato-moneda.pipe';
import { esMovimientoCompatibleConLinea } from '../../../../../../../shared/utils/conciliacion-bancaria.util';
import { obtenerClaseBadgeEstado } from '../../../../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-conciliacion-emparejamiento',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatoMonedaPipe],
  templateUrl: './conciliacion-emparejamiento.html',
})
export class ConciliacionEmparejamiento implements OnChanges {
  @Input({ required: true }) conciliacion!: ConciliacionBancariaDetalleDto;
  @Input() movimientosDisponibles: PartidaLibroPendienteDto[] = [];
  @Input() puedeOperar = false;
  @Input() procesando = false;
  @Input() resultadoAutomatico: ResultadoEmparejamientoAutomaticoDto | null = null;

  @Output() ejecutarAutomatico = new EventEmitter<number>();
  @Output() emparejarManual = new EventEmitter<{ lineaId: number; movimientoBancarioId: number }>();
  @Output() desemparejar = new EventEmitter<number>();

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly esCompatible = esMovimientoCompatibleConLinea;

  toleranciaDias = 3;
  confirmandoAutomatico = false;

  filtroEstadoLinea: '' | 'Pendiente' | 'Conciliada' = '';
  busquedaExtracto = '';
  busquedaMovimiento = '';
  soloCompatibles = false;

  lineaActivaId: number | null = null;
  confirmarDesemparejarLineaId: number | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['conciliacion'] && this.lineaActivaId) {
      const siguePendiente = this.conciliacion?.lineas?.some(
        (l) => l.extractoBancarioLineaId === this.lineaActivaId && l.estado === 'Pendiente',
      );
      if (!siguePendiente) {
        this.lineaActivaId = null;
        this.soloCompatibles = false;
      }
    }
    if (this.esCerrada) {
      this.lineaActivaId = null;
      this.confirmandoAutomatico = false;
      this.confirmarDesemparejarLineaId = null;
    }
  }

  get esCerrada(): boolean {
    return this.conciliacion?.estado === 'Cerrada';
  }

  get edicionHabilitada(): boolean {
    return this.puedeOperar && !this.esCerrada && !this.procesando;
  }

  get lineaSeleccionada(): ExtractoBancarioLineaDto | null {
    if (!this.lineaActivaId) return null;
    return (
      this.conciliacion.lineas.find((l) => l.extractoBancarioLineaId === this.lineaActivaId) ??
      null
    );
  }

  get totalLineasPendientes(): number {
    return (this.conciliacion.lineas ?? []).filter((l) => l.estado === 'Pendiente').length;
  }

  get lineasFiltradas(): ExtractoBancarioLineaDto[] {
    const q = this.busquedaExtracto.trim().toLowerCase();
    return (this.conciliacion.lineas ?? []).filter((l) => {
      if (this.filtroEstadoLinea && l.estado !== this.filtroEstadoLinea) return false;
      if (q) {
        const txt = `${l.numeroLinea} ${l.referencia} ${l.descripcion}`.toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    });
  }

  get movimientosFiltrados(): PartidaLibroPendienteDto[] {
    const q = this.busquedaMovimiento.trim().toLowerCase();
    const sel = this.lineaSeleccionada;
    return (this.movimientosDisponibles ?? []).filter((m) => {
      if (this.soloCompatibles && sel && !this.esCompatible(sel, m)) return false;
      if (q) {
        const txt = `${m.codigo} ${m.referencia} ${m.descripcion} ${m.tipoMovimiento}`.toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    });
  }

  get toleranciaValida(): boolean {
    const n = Number(this.toleranciaDias);
    return Number.isInteger(n) && n >= 0 && n <= 30;
  }

  seleccionarLineaParaEmparejar(linea: ExtractoBancarioLineaDto): void {
    if (!this.edicionHabilitada || linea.estado !== 'Pendiente') return;
    if (this.lineaActivaId === linea.extractoBancarioLineaId) {
      this.lineaActivaId = null;
      this.soloCompatibles = false;
    } else {
      this.lineaActivaId = linea.extractoBancarioLineaId;
      this.soloCompatibles = true;
      this.confirmarDesemparejarLineaId = null;
    }
  }

  confirmarAutomatico(): void {
    if (!this.edicionHabilitada || !this.toleranciaValida) return;
    this.confirmandoAutomatico = false;
    this.ejecutarAutomatico.emit(Number(this.toleranciaDias));
  }

  vincularConMovimiento(mov: PartidaLibroPendienteDto): void {
    const linea = this.lineaSeleccionada;
    if (!this.edicionHabilitada || !linea || !this.esCompatible(linea, mov)) return;
    this.emparejarManual.emit({
      lineaId: linea.extractoBancarioLineaId,
      movimientoBancarioId: mov.movimientoBancarioId,
    });
  }

  confirmarDesemparejar(lineaId: number): void {
    if (!this.edicionHabilitada) return;
    this.confirmarDesemparejarLineaId = null;
    this.desemparejar.emit(lineaId);
  }
}
