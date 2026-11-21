import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize, Observable } from 'rxjs';
import {
  AsientoOperacionFase2ResponseDto,
  LineaAsientoContableDto,
} from '../../../../../core/models/finanzas';
import {
  AsientosContablesService,
  ContabilidadFase2Service,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { AuthService } from '../../../../../core/services/auth';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import { obtenerReferenciaLineaAsiento } from '../../../../../shared/utils/finanzas-fase2.util';

@Component({
  selector: 'app-operaciones-contables-fase2',
  standalone: true,
  imports: [CommonModule, FormsModule, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './operaciones-contables-fase2.html',
})
export class OperacionesContablesFase2 implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly contabilidadFase2 = inject(ContabilidadFase2Service);
  private readonly asientosService = inject(AsientosContablesService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly referenciaLinea = obtenerReferenciaLineaAsiento;

  comprobanteVentaIdInput: number | null = null;
  ventaIdInput: number | null = null;
  comprobanteProveedorIdInput: number | null = null;
  cobranzaClienteIdInput: number | null = null;
  asientoConsultaIdInput: number | null = null;

  asiento: AsientoOperacionFase2ResponseDto | null = null;
  cargando = false;
  generando = false;
  contabilizando = false;
  confirmandoContabilizacion = false;

  mensajeError = '';
  mensajeExito = '';
  errorConcurrencia = false;

  get detallesAsiento(): LineaAsientoContableDto[] {
    if (!this.asiento) return [];
    return this.asiento.detalles ?? this.asiento.lineas ?? [];
  }

  get rowVersionActual(): string {
    if (!this.asiento) return '';
    return (this.asiento.rowVersionAsiento || this.asiento.rowVersion || '').trim();
  }

  get diferenciaAsiento(): number {
    if (!this.asiento) return 0;
    return Math.round(Math.abs(this.asiento.totalDebe - this.asiento.totalHaber) * 100) / 100;
  }

  get estaCuadrado(): boolean {
    if (!this.asiento) return false;
    return Math.abs(this.asiento.totalDebe - this.asiento.totalHaber) < 0.001;
  }

  get tieneRowVersion(): boolean {
    return this.rowVersionActual.length > 0;
  }

  get esContabilizado(): boolean {
    return this.asiento?.estado === 'Contabilizado';
  }

  get tieneRolContador(): boolean {
    if (typeof (this.authService as unknown as { tieneRol?: unknown }).tieneRol === 'function') {
      return this.authService.tieneRol('CONTADOR');
    }
    const usr = typeof this.authService.usuario === 'function' ? this.authService.usuario() : null;
    return Boolean(usr?.roles?.includes('CONTADOR'));
  }

  get puedeContabilizar(): boolean {
    return Boolean(
      this.asiento &&
        this.asiento.estado === 'Propuesto' &&
        this.estaCuadrado &&
        this.tieneRowVersion &&
        this.tieneRolContador &&
        !this.contabilizando,
    );
  }

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const compVenta = Number(qp.get('comprobanteVentaId'));
    const venta = Number(qp.get('ventaId'));
    const cob = Number(qp.get('cobranzaClienteId'));
    const compProv = Number(qp.get('comprobanteProveedorId'));
    const asientoId = Number(qp.get('asientoId'));

    if (compVenta > 0) this.comprobanteVentaIdInput = compVenta;
    if (venta > 0) this.ventaIdInput = venta;
    if (cob > 0) this.cobranzaClienteIdInput = cob;
    if (compProv > 0) this.comprobanteProveedorIdInput = compProv;
    if (asientoId > 0) {
      this.asientoConsultaIdInput = asientoId;
      this.consultarAsientoPorId(asientoId);
    }
  }

  generarReconocimientoVenta(): void {
    if (!this.comprobanteVentaIdInput || this.comprobanteVentaIdInput <= 0 || this.generando) return;
    this.ejecutarGeneracion(
      this.contabilidadFase2.generarReconocimientoVenta(this.comprobanteVentaIdInput),
      'Reconocimiento de venta (VENTA_MERCADERIA)',
    );
  }

  generarCostoVenta(): void {
    if (!this.ventaIdInput || this.ventaIdInput <= 0 || this.generando) return;
    this.ejecutarGeneracion(
      this.contabilidadFase2.generarCostoVenta(this.ventaIdInput),
      'Costo de venta (COSTO_VENTA)',
    );
  }

  generarDestinoCompra(): void {
    if (!this.comprobanteProveedorIdInput || this.comprobanteProveedorIdInput <= 0 || this.generando) return;
    this.ejecutarGeneracion(
      this.contabilidadFase2.generarDestinoCompra(this.comprobanteProveedorIdInput),
      'Destino de compra (DESTINO_COMPRA_MERCADERIA)',
    );
  }

  generarAsientoCobranza(): void {
    if (!this.cobranzaClienteIdInput || this.cobranzaClienteIdInput <= 0 || this.generando) return;
    this.ejecutarGeneracion(
      this.contabilidadFase2.generarAsientoCobranza(this.cobranzaClienteIdInput),
      'Asiento de cobranza (COBRANZA_CLIENTE)',
    );
  }

  consultarAsientoPorId(id: number | null): void {
    if (!id || id <= 0) return;
    this.cargando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;
    this.confirmandoContabilizacion = false;

    this.asientosService
      .obtenerPorId(id)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (consulta) => {
          this.asiento = {
            asientoContableId: consulta.asientoContableId,
            numeroAsiento: consulta.numeroAsiento,
            tipoOperacionCodigo: 'CONSULTA',
            fechaContable: consulta.fechaContable,
            periodoContableId: consulta.periodoContableId,
            anio: consulta.anio,
            mes: consulta.mes,
            nombrePeriodo: consulta.nombrePeriodo,
            glosa: consulta.glosa,
            totalDebe: consulta.totalDebe,
            totalHaber: consulta.totalHaber,
            estado: consulta.estado,
            rowVersion: consulta.rowVersion,
            rowVersionAsiento: consulta.rowVersion,
            detalles: consulta.detalles ?? consulta.lineas ?? consulta.asientoContableDetalles ?? [],
          };
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  iniciarContabilizacion(): void {
    if (!this.puedeContabilizar) return;
    this.confirmandoContabilizacion = true;
  }

  cancelarContabilizacion(): void {
    this.confirmandoContabilizacion = false;
  }

  ejecutarContabilizacion(): void {
    if (!this.asiento || !this.puedeContabilizar) return;

    this.contabilizando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.asientosService
      .contabilizar(this.asiento.asientoContableId, { rowVersion: this.rowVersionActual })
      .pipe(
        finalize(() => {
          this.contabilizando = false;
          this.confirmandoContabilizacion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          if (this.asiento) {
            this.asiento = {
              ...this.asiento,
              estado: resp.estado,
              rowVersion: resp.rowVersion,
              rowVersionAsiento: resp.rowVersion,
            };
          }
          this.mensajeExito = resp.mensaje || `Asiento ${resp.numeroAsiento} contabilizado correctamente.`;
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

  recargarAsiento(): void {
    if (!this.asiento) return;
    this.consultarAsientoPorId(this.asiento.asientoContableId);
  }

  obtenerPeriodoTexto(): string {
    if (!this.asiento) return 'Periodo no disponible';
    if (this.asiento.nombrePeriodo?.trim()) return this.asiento.nombrePeriodo.trim();
    if (this.asiento.anio && this.asiento.mes && this.asiento.mes >= 1 && this.asiento.mes <= 12) {
      const meses = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
      ];
      return `${meses[this.asiento.mes - 1]} ${this.asiento.anio}`;
    }
    if (this.asiento.periodoContableId && this.asiento.periodoContableId > 0) {
      return `Periodo #${this.asiento.periodoContableId}`;
    }
    return 'Periodo no disponible';
  }

  private ejecutarGeneracion(
    obs: Observable<AsientoOperacionFase2ResponseDto>,
    etiqueta: string,
  ): void {
    this.generando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;
    this.confirmandoContabilizacion = false;

    obs
      .pipe(
        finalize(() => {
          this.generando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.asiento = resp;
          if (resp.tipoResultado === 'EXISTENTE') {
            this.mensajeExito = `${etiqueta}: el asiento ${resp.numeroAsiento} ya existía (EXISTENTE). Se muestra el registro vigente.`;
          } else {
            this.mensajeExito = resp.mensaje || `${etiqueta}: asiento ${resp.numeroAsiento} generado correctamente.`;
          }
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
