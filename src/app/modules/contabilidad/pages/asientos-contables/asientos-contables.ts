import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';

import {
  AsientoContableConsultaDto,
  ContabilizarAsientoDto,
  GenerarAsientoPagoProveedorDto,
  LineaAsientoContableDto,
} from '../../../../core/models/finanzas';
import { AsientosContablesService } from '../../../../core/services/finanzas/asientos-contables.service';
import { PagosProveedorService } from '../../../../core/services/finanzas/pagos-proveedor.service';
import { ErrorFinanzasService } from '../../../../core/services/finanzas/error-finanzas.service';
import { AuthService } from '../../../../core/services/auth';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../shared/utils/estado-estilo';
import { obtenerReferenciaLineaAsiento } from '../../../../shared/utils/finanzas-fase2.util';

@Component({
  selector: 'app-asientos-contables',
  standalone: true,
  imports: [CommonModule, FormsModule, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './asientos-contables.html',
  styleUrl: './asientos-contables.css',
})
export class AsientosContables implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly asientosService = inject(AsientosContablesService);
  private readonly pagosService = inject(PagosProveedorService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly referenciaLinea = obtenerReferenciaLineaAsiento;

  asientoIdInput: number | null = null;
  pagoIdInput: number | null = null;

  asiento: AsientoContableConsultaDto | null = null;

  cargando = false;
  generando = false;
  contabilizando = false;
  confirmandoContabilizacion = false;

  mensajeExito = '';
  mensajeError = '';
  errorConcurrencia = false;

  ngOnInit(): void {
    const idParam = this.route.snapshot.queryParamMap.get('asientoId');
    const pagoParam = this.route.snapshot.queryParamMap.get('pagoProveedorId');

    if (idParam && Number(idParam) > 0) {
      this.asientoIdInput = Number(idParam);
      this.consultarAsiento(this.asientoIdInput);
    } else if (pagoParam && Number(pagoParam) > 0) {
      this.pagoIdInput = Number(pagoParam);
      this.consultarPorPago(this.pagoIdInput);
    }
  }

  consultarAsiento(id: number): void {
    this.cargando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.confirmandoContabilizacion = false;
    this.errorConcurrencia = false;

    this.asientosService
      .obtenerPorId(id)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: a => {
          this.asiento = a;
          this.cdr.detectChanges();
        },
        error: err => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  consultarPorPago(pagoId: number): void {
    this.cargando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.confirmandoContabilizacion = false;
    this.errorConcurrencia = false;

    this.pagosService
      .obtenerAsientoContable(pagoId)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: a => {
          this.asiento = a;
          this.cdr.detectChanges();
        },
        error: err => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  generarDesdePago(): void {
    if (!this.pagoIdInput || this.pagoIdInput <= 0 || this.generando) {
      return;
    }

    const dto: GenerarAsientoPagoProveedorDto = {
      rowVersionPagoProveedor: 'AQIDBAUGBwg=',
    };

    this.generando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.pagosService
      .generarAsientoContable(this.pagoIdInput, dto)
      .pipe(
        finalize(() => {
          this.generando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: a => {
          this.asiento = a;
          this.mensajeExito = a.esExistente
            ? `Se recuperó el asiento contable preexistente ${a.numeroAsiento} (Idempotente).`
            : `Asiento contable ${a.numeroAsiento} generado con éxito en estado Propuesto.`;
          this.cdr.detectChanges();
        },
        error: err => {
          if (err.status === 409) {
            this.errorConcurrencia = true;
            this.mensajeError =
              'El RowVersion del pago no coincide o el asiento cambió concurrentemente.';
          } else {
            this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          }
          this.cdr.detectChanges();
        },
      });
  }

  get detallesAsiento(): LineaAsientoContableDto[] {
    if (!this.asiento) return [];
    const a = this.asiento as any;
    const items = a.detalles ?? a.lineas ?? a.asientoContableDetalles;
    return Array.isArray(items) ? items : [];
  }

  obtenerPeriodoTexto(): string {
    if (!this.asiento) return 'Periodo no disponible';
    const a = this.asiento as any;

    if (a.nombrePeriodo && typeof a.nombrePeriodo === 'string' && a.nombrePeriodo.trim().length > 0) {
      return a.nombrePeriodo.trim();
    }

    const anio = a.anio ?? a.año;
    const mes = a.mes;
    if (anio && mes) {
      const mesNum = Number(mes);
      const anioNum = Number(anio);
      if (!isNaN(mesNum) && !isNaN(anioNum) && mesNum >= 1 && mesNum <= 12) {
        const meses = [
          'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
          'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
        ];
        return `${meses[mesNum - 1]} ${anioNum}`;
      }
    }

    const id = a.periodoContableId;
    if (
      id !== undefined &&
      id !== null &&
      String(id).trim().length > 0 &&
      String(id) !== 'undefined' &&
      String(id) !== 'null' &&
      !isNaN(Number(id)) &&
      Number(id) > 0
    ) {
      return `Periodo #${id}`;
    }

    return 'Periodo no disponible';
  }

  get estaCuadrado(): boolean {
    if (!this.asiento) return false;
    const diff = Math.abs(this.asiento.totalDebe - this.asiento.totalHaber);
    return diff < 0.001;
  }

  get tieneRolContador(): boolean {
    if (typeof (this.authService as any).tieneRol === 'function') {
      return this.authService.tieneRol('CONTADOR');
    }
    const usr = typeof this.authService.usuario === 'function' ? this.authService.usuario() : null;
    return Boolean(usr?.roles?.includes('CONTADOR'));
  }

  get tieneRowVersion(): boolean {
    return Boolean(this.asiento?.rowVersion && this.asiento.rowVersion.trim().length > 0);
  }

  get esContabilizado(): boolean {
    return this.asiento?.estado === 'Contabilizado';
  }

  get puedeContabilizar(): boolean {
    return (
      this.asiento !== null &&
      this.asiento.estado === 'Propuesto' &&
      this.estaCuadrado &&
      this.tieneRowVersion &&
      this.tieneRolContador &&
      !this.contabilizando
    );
  }

  iniciarContabilizacion(): void {
    if (!this.puedeContabilizar) return;
    this.confirmandoContabilizacion = true;
  }

  cancelarContabilizacion(): void {
    this.confirmandoContabilizacion = false;
  }

  ejecutarContabilizacion(): void {
    if (!this.asiento || !this.puedeContabilizar || this.contabilizando) return;

    const dto: ContabilizarAsientoDto = {
      rowVersion: this.asiento.rowVersion,
    };

    this.contabilizando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.asientosService
      .contabilizar(this.asiento.asientoContableId, dto)
      .pipe(
        finalize(() => {
          this.contabilizando = false;
          this.confirmandoContabilizacion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: resp => {
          this.mensajeExito =
            resp.mensaje ||
            `Asiento contable ${resp.numeroAsiento} contabilizado exitosamente con fecha ${resp.fechaContabilizacion}.`;
          if (this.asiento) {
            this.asiento.estado = resp.estado;
            this.asiento.rowVersion = resp.rowVersion;
          }
          this.cdr.detectChanges();
        },
        error: err => {
          if (err.status === 409) {
            this.errorConcurrencia = true;
            this.mensajeError =
              'El asiento contable fue modificado o su periodo fue cerrado. Por favor recargue.';
          } else {
            this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          }
          this.cdr.detectChanges();
        },
      });
  }

  recargar(): void {
    if (this.asiento) {
      this.consultarAsiento(this.asiento.asientoContableId);
    }
  }
}
