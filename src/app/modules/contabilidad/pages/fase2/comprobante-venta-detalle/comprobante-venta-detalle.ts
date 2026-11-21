import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ComprobanteVentaDetalleDto } from '../../../../../core/models/finanzas';
import {
  ComprobantesVentaService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-comprobante-venta-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './comprobante-venta-detalle.html',
})
export class ComprobanteVentaDetalle implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly comprobantesService = inject(ComprobantesVentaService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;

  comprobante: ComprobanteVentaDetalleDto | null = null;
  cargando = false;
  generandoCxc = false;
  cxcExistenteId: number | null = null;
  mensajeError = '';
  mensajeExito = '';
  mensajeCxcExistente = '';

  private comprobanteId = 0;

  get puedeGenerarCxc(): boolean {
    return Boolean(
      this.comprobante &&
        this.comprobante.estado === 'Emitido' &&
        !this.comprobante.tieneCuentaPorCobrar &&
        !this.comprobante.cuentaPorCobrarId &&
        !this.comprobante.esAnticipo &&
        !this.generandoCxc,
    );
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.mensajeError = 'Identificador de comprobante de venta no válido.';
      return;
    }
    this.comprobanteId = id;
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.mensajeError = '';
    this.comprobantesService
      .obtenerPorId(this.comprobanteId)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (c) => {
          this.comprobante = c;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  generarCxc(): void {
    if (!this.comprobante || !this.puedeGenerarCxc) return;

    this.generandoCxc = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.mensajeCxcExistente = '';
    this.cxcExistenteId = null;

    this.comprobantesService
      .generarCuentaPorCobrar(this.comprobante.comprobanteVentaId)
      .pipe(
        finalize(() => {
          this.generandoCxc = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          if (resp.tipoResultado === 'EXISTENTE') {
            this.mensajeExito = `La Cuenta por Cobrar ${resp.codigo} ya existe para este comprobante.`;
          } else {
            this.mensajeExito = `Cuenta por Cobrar ${resp.codigo} creada correctamente.`;
          }
          if (resp.cuentaPorCobrarId > 0) {
            this.router.navigate([
              '/contabilidad/ventas-cxc/cuentas-por-cobrar',
              resp.cuentaPorCobrarId,
            ]);
          } else {
            this.cargar();
          }
        },
        error: (err) => {
          if (err?.status === 409) {
            const cuerpo = typeof err.error === 'string' ? this.parsearJsonSeguro(err.error) : err.error;
            const idDevuelto = Number(cuerpo?.cuentaPorCobrarId);
            this.mensajeCxcExistente =
              cuerpo?.detail ||
              cuerpo?.mensaje ||
              'Este comprobante ya tiene una Cuenta por Cobrar generada.';
            if (Number.isInteger(idDevuelto) && idDevuelto > 0) {
              this.cxcExistenteId = idDevuelto;
              if (this.comprobante) {
                this.comprobante = {
                  ...this.comprobante,
                  tieneCuentaPorCobrar: true,
                  cuentaPorCobrarId: idDevuelto,
                };
              }
            } else {
              // No adivinar ID: recargar comprobante para resolver relación del servidor
              this.cargar();
            }
            this.cdr.detectChanges();
            return;
          }
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  private parsearJsonSeguro(raw: string): { cuentaPorCobrarId?: number; detail?: string; mensaje?: string } | null {
    try {
      return JSON.parse(raw) as { cuentaPorCobrarId?: number; detail?: string; mensaje?: string };
    } catch {
      return null;
    }
  }
}
