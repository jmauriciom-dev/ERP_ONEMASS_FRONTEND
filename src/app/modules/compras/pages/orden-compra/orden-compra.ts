import { Component, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { CondicionPago, OrdenCompra as OrdenCompraModelo, OrdenCompraLista } from '../../../../core/models/compras/orden-compra';
import { CotizacionService, SaldoOrden } from '../../../../core/services/compras/cotizacion.service';
import { OrdenCompraService } from '../../../../core/services/compras/orden-compra.service';
import { SolicitudCotizacion, SolicitudCotizacionLista } from '../../../../core/models/compras/cotizacion';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';
import { descargarOrdenCompraPdf, verOrdenCompraPdf } from '../../../../core/utils/orden-compra-pdf';
import { AuthService } from '../../../../core/services/auth';
import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';

@Component({ selector: 'app-orden-compra', imports: [DecimalPipe, FormsModule], templateUrl: './orden-compra.html', styleUrl: './orden-compra.css' })
export class OrdenCompra implements OnInit {
  private readonly api = inject(OrdenCompraService); private readonly cotizaciones = inject(CotizacionService); private readonly ruta = inject(ActivatedRoute);
  readonly auth = inject(AuthService);
  readonly puedeGestionar = () => this.auth.tieneRol('ANALISTA_COMPRAS', ROL_GENERAL_PRUEBAS);
  readonly puedeConformar = () => this.auth.tieneRol('JEFATURA_AREA', ROL_GENERAL_PRUEBAS);
  ordenes = signal<OrdenCompraLista[]>([]); orden = signal<OrdenCompraModelo | null>(null); condiciones = signal<CondicionPago[]>([]);
  solicitudesCotizacion = signal<SolicitudCotizacionLista[]>([]); cotizacion = signal<SolicitudCotizacion | null>(null);
  cotizacionId = signal<number | null>(null); condicionId = signal<number | null>(null); tipoCambio = signal<number>(0);
  saldo = signal<SaldoOrden | null>(null); cantidades: Record<number, number> = {}; observacionConformidad = signal('');
  error = signal(''); procesando = signal(false);
  ngOnInit() {
    this.recargar();
    if (this.puedeGestionar()) {
      this.cotizaciones.listar().subscribe({ next: x => this.solicitudesCotizacion.set(x.filter(s => s.estado === 'ADJUDICADA' || s.estado === 'CON_ORDEN_COMPRA')), error: e => this.error.set(mensajeDeError(e, 'No se pudieron cargar las cotizaciones aprobadas.')) });
      this.api.condiciones().subscribe({ next: x => this.condiciones.set(x), error: e => this.error.set(mensajeDeError(e, 'No se pudieron cargar las condiciones de pago.')) });
    }
    const cotizacionId = Number(this.ruta.snapshot.queryParamMap.get('cotizacionId'));
    if (cotizacionId && this.puedeGestionar()) this.seleccionarCotizacion(cotizacionId);
    const ordenId = Number(this.ruta.snapshot.queryParamMap.get('ordenId'));
    if (ordenId) this.cargar(ordenId);
  }
  seleccionarCotizacion(id: number) {
    this.cotizacionId.set(id || null); this.saldo.set(null); this.cotizacion.set(null); this.cantidades = {}; this.error.set('');
    if (!id) return;
    this.consultarSaldo();
    this.cotizaciones.obtener(id).subscribe({ next: x => { if (this.cotizacionId() === id) this.cotizacion.set(x); }, error: e => this.error.set(mensajeDeError(e, 'No se pudo cargar la cotización seleccionada.')) });
  }
  consultarSaldo() { const id = this.cotizacionId(); if (!id) return; this.cotizaciones.saldoOrden(id).subscribe({ next: s => { if (this.cotizacionId() === id) { this.saldo.set(s); this.cantidades = Object.fromEntries(s.lineas.map(l => [l.solicitudCotizacionItemId, l.cantidadPendiente])); } }, error: e => this.error.set(mensajeDeError(e, 'No se pudo cargar el saldo de la cotización.')) }); }
  sinSaldo() { return !this.saldo()?.lineas.some(l => l.cantidadPendiente > 0); }
  get proveedorGanador() { return this.cotizacion()?.cotizaciones.find(x => x.estado === 'SELECCIONADA') ?? null; }
  get requiereTipoCambio() { return !!this.proveedorGanador && this.proveedorGanador.monedaCodigo !== 'PEN'; }
  recargar() { this.api.listar().subscribe({ next: x => this.ordenes.set(this.puedeGestionar() ? x : x.filter(o => o.tipoCompra === 'SERVICIO')), error: e => this.error.set(mensajeDeError(e, 'No se pudieron cargar las órdenes.')) }); }
  cargar(id: number) { this.orden.set(null); if (!id) return; this.api.obtener(id).subscribe({ next: x => this.orden.set(x), error: e => this.error.set(mensajeDeError(e, 'No se pudo cargar la orden.')) }); }
  generar() {
    const id = this.cotizacionId(), condicion = this.condicionId(), saldo = this.saldo();
    if (!id || !condicion || !saldo || !this.proveedorGanador || (this.requiereTipoCambio && this.tipoCambio() <= 0)) return;
    const lineas = saldo.lineas.filter(l => Number(this.cantidades[l.solicitudCotizacionItemId]) > 0)
      .map(l => ({ solicitudCotizacionItemId: l.solicitudCotizacionItemId, cantidad: Number(this.cantidades[l.solicitudCotizacionItemId]) }));
    if (!lineas.length || lineas.some(l => {
      const origen = saldo.lineas.find(x => x.solicitudCotizacionItemId === l.solicitudCotizacionItemId)!;
      return !Number.isFinite(l.cantidad) || l.cantidad > origen.cantidadPendiente ||
        (origen.unidad.toUpperCase() === 'UND' && !Number.isInteger(l.cantidad));
    })) {
      this.error.set('Indica cantidades válidas sin superar el saldo. Para unidades (UND), usa números enteros.');
      return;
    }
    this.procesando.set(true);
    this.cotizaciones.generarOrden(id, condicion, this.requiereTipoCambio ? this.tipoCambio() : undefined, lineas).subscribe({
      next: x => { this.orden.set(x); this.recargar(); this.consultarSaldo(); this.procesando.set(false); },
      error: e => { this.error.set(mensajeDeError(e, 'No se pudo generar la orden.')); this.procesando.set(false); },
    });
  }
  emitir() { const id = this.orden()?.ordenCompraId; if (!id) return; this.procesando.set(true); this.api.emitir(id).subscribe({ next: x => { this.orden.set(x); this.recargar(); this.procesando.set(false); }, error: e => { this.error.set(mensajeDeError(e, 'No se pudo emitir la orden.')); this.procesando.set(false); } }); }
  enviar() { const id = this.orden()?.ordenCompraId; if (!id) return; this.procesando.set(true); this.api.enviar(id).subscribe({ next: x => { this.orden.set(x); this.recargar(); this.procesando.set(false); }, error: e => { this.error.set(mensajeDeError(e, 'No se pudo enviar la orden.')); this.procesando.set(false); } }); }
  verPdf(o: OrdenCompraModelo) { void verOrdenCompraPdf(o, window.open('', '_blank')).catch(e => this.error.set(e instanceof Error ? e.message : 'No se pudo abrir el PDF.')); }
  descargarPdf(o: OrdenCompraModelo) { void descargarOrdenCompraPdf(o).catch(e => this.error.set(e instanceof Error ? e.message : 'No se pudo descargar el PDF.')); }
  registrarConformidad() { const o = this.orden(), observacion = this.observacionConformidad().trim(); if (!o || observacion.length < 10) return; this.procesando.set(true); this.api.registrarConformidad(o.ordenCompraId, observacion).subscribe({ next: x => { this.orden.set(x); this.procesando.set(false); }, error: e => { this.error.set(mensajeDeError(e, 'No se pudo registrar la conformidad.')); this.procesando.set(false); } }); }
}
