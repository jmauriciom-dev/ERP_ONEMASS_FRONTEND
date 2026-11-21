import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { VentaDetalleDto, VentaLineaDto } from '../../../../../core/models/finanzas';
import {
  ErrorFinanzasService,
  VentasService,
} from '../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-venta-detalle-fase2',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './venta-detalle-fase2.html',
})
export class VentaDetalleFase2 implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly ventasService = inject(VentasService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;

  venta: VentaDetalleDto | null = null;
  cargando = false;
  anulando = false;
  confirmandoAnulacion = false;
  motivoAnulacion = '';
  mensajeError = '';
  mensajeExito = '';
  errorConcurrencia = false;

  private ventaId = 0;

  get lineas(): VentaLineaDto[] {
    if (!this.venta) return [];
    return this.venta.detalles ?? this.venta.lineas ?? [];
  }

  get puedeAnular(): boolean {
    return Boolean(
      this.venta &&
        this.venta.estado !== 'Anulada' &&
        Boolean(this.venta.rowVersion) &&
        !this.anulando,
    );
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.mensajeError = 'Identificador de venta no válido.';
      return;
    }
    this.ventaId = id;
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.mensajeError = '';
    this.errorConcurrencia = false;
    this.confirmandoAnulacion = false;

    this.ventasService
      .obtenerPorId(this.ventaId)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (v) => {
          this.venta = v;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  iniciarAnulacion(): void {
    if (!this.puedeAnular) return;
    this.confirmandoAnulacion = true;
    this.motivoAnulacion = '';
    this.mensajeError = '';
  }

  cancelarAnulacion(): void {
    this.confirmandoAnulacion = false;
  }

  confirmarAnulacion(): void {
    if (!this.venta || !this.puedeAnular) return;

    this.anulando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.ventasService
      .anular(this.venta.ventaId, {
        rowVersion: this.venta.rowVersion,
        motivo: this.motivoAnulacion.trim() || null,
      })
      .pipe(
        finalize(() => {
          this.anulando = false;
          this.confirmandoAnulacion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (actualizada) => {
          this.venta = actualizada;
          this.mensajeExito = `Venta ${actualizada.codigo} anulada correctamente.`;
          this.cdr.detectChanges();
        },
        error: (err) => {
          const det = this.errorService.procesarError(err);
          this.mensajeError = det.mensaje;
          this.errorConcurrencia = det.esConflictoRowVersion;
          this.cdr.detectChanges();
        },
      });
  }
}
