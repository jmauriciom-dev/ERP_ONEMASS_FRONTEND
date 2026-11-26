import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import {
  AsientoContableConsultaDto,
  LineaAsientoContableDto,
  ReversarAsientoRespuestaDto,
} from '../../../../../../../core/models/finanzas';
import { SucursalCatalogo } from '../../../../../../../core/models/compras/catalogos';
import { FormatoMonedaPipe } from '../../../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../../../shared/utils/estado-estilo';
import {
  etiquetaTipoOperacion,
  formatearFechaPeru,
  obtenerLineasAsiento,
  puedeContabilizarAsiento,
  puedeContabilizarCierreEjercicio,
  puedeEditarAsiento,
  puedeReversarAsiento,
} from '../../../../../../../shared/utils/asientos-manuales.util';

@Component({
  selector: 'app-asiento-detalle-panel',
  standalone: true,
  imports: [CommonModule, FormatoMonedaPipe],
  templateUrl: './asiento-detalle-panel.html',
})
export class AsientoDetallePanel implements OnChanges {
  @Input() asiento: AsientoContableConsultaDto | null = null;
  @Input() cargando = false;
  @Input() rolesUsuario: readonly string[] = [];
  @Input() sucursales: SucursalCatalogo[] = [];
  @Input() procesandoContabilizacion = false;
  @Input() resultadoReversion: ReversarAsientoRespuestaDto | null = null;

  @Output() cerrar = new EventEmitter<void>();
  @Output() editar = new EventEmitter<AsientoContableConsultaDto>();
  @Output() contabilizar = new EventEmitter<AsientoContableConsultaDto>();
  @Output() reversar = new EventEmitter<AsientoContableConsultaDto>();
  @Output() abrirAsientoRelacionado = new EventEmitter<number>();

  mostrarConfirmacionContabilizar = false;

  readonly badgeEstado = obtenerClaseBadgeEstado;
  readonly formatearFecha = formatearFechaPeru;
  readonly etiquetaTipo = etiquetaTipoOperacion;

  get lineas(): LineaAsientoContableDto[] {
    return obtenerLineasAsiento(this.asiento);
  }

  get puedeEditar(): boolean {
    return puedeEditarAsiento(this.asiento, this.rolesUsuario);
  }

  get puedeContabilizar(): boolean {
    return puedeContabilizarAsiento(this.asiento, this.rolesUsuario);
  }

  get bloqueadoCierreEjercicioPorRol(): boolean {
    return Boolean(
      this.asiento?.estado === 'Propuesto' &&
        this.asiento?.tipoOperacionCodigo === 'CIERRE_EJERCICIO' &&
        !puedeContabilizarCierreEjercicio(this.rolesUsuario),
    );
  }

  get puedeReversar(): boolean {
    return puedeReversarAsiento(this.asiento, this.rolesUsuario);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['asiento']) {
      this.mostrarConfirmacionContabilizar = false;
    }
  }

  nombreSucursal(sucursalId: number | null | undefined): string {
    if (!sucursalId) return 'Corporativo (Global)';
    const encontrada = this.sucursales.find((s) => s.id === sucursalId);
    return encontrada ? `${encontrada.codigo} — ${encontrada.nombre}` : `Sucursal #${sucursalId}`;
  }

  solicitarConfirmacionContabilizar(): void {
    if (!this.puedeContabilizar || this.procesandoContabilizacion) return;
    this.mostrarConfirmacionContabilizar = true;
  }

  confirmarContabilizacion(): void {
    if (!this.asiento || !this.puedeContabilizar || this.procesandoContabilizacion) return;
    this.mostrarConfirmacionContabilizar = false;
    this.contabilizar.emit(this.asiento);
  }
}
