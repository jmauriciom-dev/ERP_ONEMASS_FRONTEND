import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  AplicacionCobranzaDto,
  CobranzaClienteDetalleDto,
  CuentaPorCobrarDetalleDto,
  CuentaPorCobrarListaDto,
  CuotaCuentaPorCobrarDto,
} from '../../../../../core/models/finanzas';
import {
  CobranzasClienteService,
  CuentasPorCobrarService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import { formatearReferenciaCobranza } from '../../../../../shared/utils/finanzas-fase2.util';

export interface FilaAplicacionCobranza {
  cuentaPorCobrarId: number;
  cuentaDetalle: CuentaPorCobrarDetalleDto | null;
  cuotaCuentaPorCobrarId: number | null;
  importeAplicado: number | null;
}

@Component({
  selector: 'app-cobranza-detalle',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './cobranza-detalle.html',
})
export class CobranzaDetalle implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly cobranzasService = inject(CobranzasClienteService);
  private readonly cxcService = inject(CuentasPorCobrarService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly formatearReferencia = formatearReferenciaCobranza;

  cobranza: CobranzaClienteDetalleDto | null = null;
  aplicaciones: AplicacionCobranzaDto[] = [];
  cuentasCliente: CuentaPorCobrarListaDto[] = [];

  filasAplicacion: FilaAplicacionCobranza[] = [this.crearFilaVacia()];

  observacionConfirmacion = '';
  cargando = false;
  confirmando = false;
  aplicando = false;
  confirmandoAplicacion = false;

  mensajeError = '';
  mensajeExito = '';
  errorConcurrencia = false;

  private cobranzaId = 0;

  private crearFilaVacia(): FilaAplicacionCobranza {
    return {
      cuentaPorCobrarId: 0,
      cuentaDetalle: null,
      cuotaCuentaPorCobrarId: null,
      importeAplicado: null,
    };
  }

  private asegurarFilaCero(): FilaAplicacionCobranza {
    if (this.filasAplicacion.length === 0) {
      this.filasAplicacion = [this.crearFilaVacia()];
    }
    return this.filasAplicacion[0];
  }

  get cuentaSeleccionada(): CuentaPorCobrarDetalleDto | null {
    return this.filasAplicacion[0]?.cuentaDetalle ?? null;
  }

  set cuentaSeleccionada(val: CuentaPorCobrarDetalleDto | null) {
    const f = this.asegurarFilaCero();
    f.cuentaDetalle = val;
    f.cuentaPorCobrarId = val?.cuentaPorCobrarId ?? 0;
  }

  get cuotaSeleccionadaId(): number | null {
    return this.filasAplicacion[0]?.cuotaCuentaPorCobrarId ?? null;
  }

  set cuotaSeleccionadaId(val: number | null) {
    this.asegurarFilaCero().cuotaCuentaPorCobrarId = val;
  }

  get importeAplicar(): number | null {
    return this.filasAplicacion[0]?.importeAplicado ?? null;
  }

  set importeAplicar(val: number | null) {
    this.asegurarFilaCero().importeAplicado = val;
  }

  get yaAplicada(): boolean {
    return Boolean(
      this.cobranza &&
        (this.cobranza.estado === 'Aplicada' || this.aplicaciones.length > 0),
    );
  }

  get puedeConfirmar(): boolean {
    return Boolean(
      this.cobranza &&
        this.cobranza.estado === 'Registrada' &&
        Boolean(this.cobranza.rowVersion) &&
        !this.confirmando,
    );
  }

  get cuotaSeleccionada(): CuotaCuentaPorCobrarDto | null {
    return this.cuotaDeFila(this.filasAplicacion[0]);
  }

  get saldoAnteriorSeleccionado(): number {
    return this.cuentaSeleccionada?.saldoPendiente ?? 0;
  }

  get saldoPosteriorEsperado(): number {
    return this.saldoPosteriorFila(this.filasAplicacion[0]);
  }

  get estadoEsperadoCuenta(): string {
    return this.estadoEsperadoFila(this.filasAplicacion[0]);
  }

  get totalImporteAplicar(): number {
    const suma = this.filasAplicacion.reduce(
      (acc, f) => acc + Number(f.importeAplicado ?? 0),
      0,
    );
    return Math.round((suma + Number.EPSILON) * 100) / 100;
  }

  get excedeImporteCobranza(): boolean {
    if (!this.cobranza) return false;
    return this.totalImporteAplicar > this.cobranza.importeRecibido + 0.001;
  }

  get saldoCobranzaSinAplicar(): number {
    if (!this.cobranza) return 0;
    return Math.round(Math.max(0, this.cobranza.importeRecibido - this.totalImporteAplicar) * 100) / 100;
  }

  get tieneFilasDuplicadas(): boolean {
    const claves = this.filasAplicacion
      .filter((f) => f.cuentaPorCobrarId > 0 && (f.cuotaCuentaPorCobrarId ?? 0) > 0)
      .map((f) => `${f.cuentaPorCobrarId}:${f.cuotaCuentaPorCobrarId}`);
    return new Set(claves).size !== claves.length;
  }

  cuotaDeFila(fila: FilaAplicacionCobranza | undefined): CuotaCuentaPorCobrarDto | null {
    if (!fila || !fila.cuentaDetalle || !fila.cuotaCuentaPorCobrarId) return null;
    return (
      fila.cuentaDetalle.cuotas.find(
        (c) => c.cuotaCuentaPorCobrarId === Number(fila.cuotaCuentaPorCobrarId),
      ) ?? null
    );
  }

  saldoPosteriorFila(fila: FilaAplicacionCobranza | undefined): number {
    if (!fila || !fila.cuentaDetalle) return 0;
    const aplicar = Number(fila.importeAplicado ?? 0);
    const posterior = fila.cuentaDetalle.saldoPendiente - aplicar;
    return Math.round(Math.max(0, posterior) * 100) / 100;
  }

  estadoEsperadoFila(fila: FilaAplicacionCobranza | undefined): string {
    if (!fila || !fila.cuentaDetalle) return '—';
    return this.saldoPosteriorFila(fila) <= 0.001 ? 'Cobrada' : 'ParcialmenteCobrada';
  }

  filaEsValida(fila: FilaAplicacionCobranza): boolean {
    if (!this.cobranza || !fila.cuentaDetalle || !fila.cuentaDetalle.rowVersion) return false;
    if (
      fila.cuentaDetalle.clienteId != null &&
      fila.cuentaDetalle.clienteId !== this.cobranza.clienteId
    ) {
      return false;
    }
    if (
      fila.cuentaDetalle.monedaCodigo &&
      fila.cuentaDetalle.monedaCodigo !== this.cobranza.monedaCodigo
    ) {
      return false;
    }
    const cuota = this.cuotaDeFila(fila);
    if (!cuota) return false;
    const importe = Number(fila.importeAplicado ?? 0);
    return importe > 0 && importe <= cuota.saldoCuota + 0.001;
  }

  get puedeAplicar(): boolean {
    return Boolean(
      this.cobranza &&
        this.cobranza.estado === 'Confirmada' &&
        !this.yaAplicada &&
        !this.aplicando &&
        Boolean(this.cobranza.rowVersion) &&
        this.filasAplicacion.length > 0 &&
        !this.tieneFilasDuplicadas &&
        !this.excedeImporteCobranza &&
        this.totalImporteAplicar > 0 &&
        this.filasAplicacion.every((f) => this.filaEsValida(f)),
    );
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.mensajeError = 'Identificador de cobranza no válido.';
      return;
    }
    this.cobranzaId = id;
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.mensajeError = '';
    this.errorConcurrencia = false;
    this.confirmandoAplicacion = false;

    this.cobranzasService
      .obtenerPorId(this.cobranzaId)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (detalle) => {
          this.cobranza = detalle;
          this.cargarAplicaciones();
          if (detalle.estado === 'Confirmada') {
            this.cargarCuentasPendientesCliente(detalle.clienteId, detalle.monedaCodigo);
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  private cargarAplicaciones(): void {
    this.cobranzasService.obtenerAplicaciones(this.cobranzaId).subscribe({
      next: (lista) => {
        this.aplicaciones = Array.isArray(lista) ? lista : [];
        this.cdr.detectChanges();
      },
      error: () => {
        this.aplicaciones = this.cobranza?.aplicaciones ?? [];
        this.cdr.detectChanges();
      },
    });
  }

  private cargarCuentasPendientesCliente(clienteId: number, monedaCodigo: string): void {
    this.cxcService.listar({ clienteId }).subscribe({
      next: (lista) => {
        this.cuentasCliente = (Array.isArray(lista) ? lista : []).filter(
          (c) =>
            c.monedaCodigo === monedaCodigo &&
            c.saldoPendiente > 0 &&
            c.estado !== 'Cobrada' &&
            c.estado !== 'Anulada' &&
            !c.bloqueada,
        );
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  agregarFilaAplicacion(): void {
    this.confirmandoAplicacion = false;
    this.filasAplicacion.push(this.crearFilaVacia());
  }

  eliminarFilaAplicacion(index: number): void {
    if (this.filasAplicacion.length <= 1) return;
    this.confirmandoAplicacion = false;
    this.filasAplicacion.splice(index, 1);
  }

  seleccionarCuentaPorId(cuentaPorCobrarId: number): void {
    this.seleccionarCuentaEnFila(0, cuentaPorCobrarId);
  }

  seleccionarCuentaEnFila(index: number, cuentaPorCobrarId: number): void {
    const fila = this.filasAplicacion[index];
    if (!fila) return;

    fila.cuentaPorCobrarId = cuentaPorCobrarId;
    fila.cuentaDetalle = null;
    fila.cuotaCuentaPorCobrarId = null;
    fila.importeAplicado = null;
    this.confirmandoAplicacion = false;

    if (!cuentaPorCobrarId || cuentaPorCobrarId <= 0) return;

    this.cxcService.obtenerPorId(cuentaPorCobrarId).subscribe({
      next: (detalle) => {
        fila.cuentaDetalle = detalle;
        const primeraPendiente = detalle.cuotas.find((q) => q.saldoCuota > 0);
        if (primeraPendiente) {
          fila.cuotaCuentaPorCobrarId = primeraPendiente.cuotaCuentaPorCobrarId;
          const yaAsignadoOtras = this.filasAplicacion.reduce(
            (acc, f, idx) => (idx === index ? acc : acc + Number(f.importeAplicado ?? 0)),
            0,
          );
          const restanteCobranza = Math.max(
            0,
            (this.cobranza?.importeRecibido ?? primeraPendiente.saldoCuota) - yaAsignadoOtras,
          );
          const maxAplicable = Math.min(restanteCobranza, primeraPendiente.saldoCuota);
          fila.importeAplicado = Math.round(maxAplicable * 100) / 100;
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
        this.cdr.detectChanges();
      },
    });
  }

  onCambioCuotaEnFila(index: number): void {
    const fila = this.filasAplicacion[index];
    if (!fila) return;
    const cuota = this.cuotaDeFila(fila);
    if (cuota) {
      const restanteCobranza = Math.max(
        0,
        (this.cobranza?.importeRecibido ?? cuota.saldoCuota) -
          this.filasAplicacion.reduce(
            (acc, f, idx) => (idx === index ? acc : acc + Number(f.importeAplicado ?? 0)),
            0,
          ),
      );
      fila.importeAplicado = Math.round(Math.min(restanteCobranza, cuota.saldoCuota) * 100) / 100;
    }
    this.confirmandoAplicacion = false;
  }

  confirmarCobranza(): void {
    if (!this.cobranza || !this.puedeConfirmar) return;

    this.confirmando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.cobranzasService
      .confirmar(this.cobranza.cobranzaClienteId, {
        rowVersion: this.cobranza.rowVersion,
        observacion: this.observacionConfirmacion.trim() || null,
      })
      .pipe(
        finalize(() => {
          this.confirmando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.cobranza = resp;
          this.mensajeExito = 'Cobranza confirmada en Tesorería. Ahora puede aplicarla a una o más Cuentas por Cobrar.';
          this.cargarCuentasPendientesCliente(resp.clienteId, resp.monedaCodigo);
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

  solicitarConfirmacionAplicacion(): void {
    if (!this.puedeAplicar) return;
    this.confirmandoAplicacion = true;
  }

  cancelarConfirmacionAplicacion(): void {
    this.confirmandoAplicacion = false;
  }

  aplicarCobranza(): void {
    if (!this.cobranza) return;
    if (this.yaAplicada || this.aplicando || !this.puedeAplicar) return;

    const filasValidas = this.filasAplicacion.filter(
      (f) => f.cuentaDetalle && f.cuotaCuentaPorCobrarId && Number(f.importeAplicado) > 0,
    );
    if (filasValidas.length === 0) return;

    this.aplicando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    const cxcIdsInvolucradas = Array.from(
      new Set(filasValidas.map((f) => f.cuentaDetalle!.cuentaPorCobrarId)),
    );

    this.cobranzasService
      .aplicar(this.cobranza.cobranzaClienteId, {
        rowVersionCobranza: this.cobranza.rowVersion,
        aplicaciones: filasValidas.map((f) => ({
          cuentaPorCobrarId: f.cuentaDetalle!.cuentaPorCobrarId,
          cuotaCuentaPorCobrarId: Number(f.cuotaCuentaPorCobrarId),
          importeAplicado: Number(f.importeAplicado),
          rowVersionCuentaPorCobrar: f.cuentaDetalle!.rowVersion,
        })),
      })
      .pipe(
        finalize(() => {
          this.aplicando = false;
          this.confirmandoAplicacion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.mensajeExito =
            resp.mensaje ||
            `Cobranza aplicada correctamente. Estado actual: ${resp.estado}.`;
          if (this.cobranza) {
            this.cobranza = {
              ...this.cobranza,
              estado: resp.estado,
              rowVersion: resp.rowVersion,
            };
          }
          if (resp.aplicaciones && resp.aplicaciones.length > 0) {
            this.aplicaciones = resp.aplicaciones;
          }
          this.cargar();
          if (cxcIdsInvolucradas.length > 0) {
            this.cxcService.obtenerPorId(cxcIdsInvolucradas[0]).subscribe({
              next: (cxcActualizada) => {
                if (this.filasAplicacion[0]) {
                  this.filasAplicacion[0].cuentaDetalle = cxcActualizada;
                }
                this.cdr.detectChanges();
              },
              error: () => {},
            });
          }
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
