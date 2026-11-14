import { Component, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { CondicionPago, OrdenCompra as OrdenCompraModelo, OrdenCompraLista } from '../../../../core/models/compras/orden-compra';
import { CotizacionService, SaldoOrden } from '../../../../core/services/compras/cotizacion.service';
import { OrdenCompraService } from '../../../../core/services/compras/orden-compra.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';
import { abrirDocumentoCompras, imprimirOrdenCompra } from '../../../../core/utils/imprimir-compras';

@Component({ selector: 'app-orden-compra', imports: [DecimalPipe, FormsModule], templateUrl: './orden-compra.html', styleUrl: './orden-compra.css' })
export class OrdenCompra implements OnInit {
  private readonly api = inject(OrdenCompraService); private readonly cotizaciones = inject(CotizacionService); private readonly ruta = inject(ActivatedRoute);
  ordenes = signal<OrdenCompraLista[]>([]); orden = signal<OrdenCompraModelo | null>(null); condiciones = signal<CondicionPago[]>([]);
  cotizacionId = signal<number | null>(null); condicionId = signal<number | null>(null); tipoCambio = signal<number>(1);
  saldo = signal<SaldoOrden | null>(null); cantidades: Record<number, number> = {}; observacionConformidad = signal('');
  error = signal(''); procesando = signal(false);
<<<<<<< HEAD
  ngOnInit() { this.recargar(); this.api.condiciones().subscribe({ next: x => this.condiciones.set(x), error: e => this.error.set(mensajeDeError(e, 'No se pudieron cargar las condiciones de pago.')) }); const id = Number(this.ruta.snapshot.queryParamMap.get('cotizacionId')); if (id) { this.cotizacionId.set(id); this.consultarSaldo(); } }
=======
  ngOnInit() {
    this.recargar();
    this.api.condiciones().subscribe({ next: x => this.condiciones.set(x), error: e => this.error.set(mensajeDeError(e, 'No se pudieron cargar las condiciones de pago.')) });
    const cotizacionId = Number(this.ruta.snapshot.queryParamMap.get('cotizacionId'));
    if (cotizacionId) { this.cotizacionId.set(cotizacionId); this.consultarSaldo(); }
    const ordenId = Number(this.ruta.snapshot.queryParamMap.get('ordenId'));
    if (ordenId) this.cargar(ordenId);
  }
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
  consultarSaldo() { const id = this.cotizacionId(); if (!id) return; this.cotizaciones.saldoOrden(id).subscribe({ next: s => { this.saldo.set(s); this.cantidades = Object.fromEntries(s.lineas.map(l => [l.solicitudCotizacionItemId, l.cantidadPendiente])); }, error: e => this.error.set(mensajeDeError(e, 'No se pudo cargar el saldo de la cotización.')) }); }
  sinSaldo() { return !this.saldo()?.lineas.some(l => l.cantidadPendiente > 0); }
  recargar() { this.api.listar().subscribe({ next: x => this.ordenes.set(x), error: e => this.error.set(mensajeDeError(e, 'No se pudieron cargar las órdenes.')) }); }
  cargar(id: number) { if (!id) return; this.api.obtener(id).subscribe({ next: x => this.orden.set(x), error: e => this.error.set(mensajeDeError(e, 'No se pudo cargar la orden.')) }); }
  generar() { const id = this.cotizacionId(), condicion = this.condicionId(), saldo = this.saldo(); if (!id || !condicion || !saldo) return; const lineas = saldo.lineas.filter(l => Number(this.cantidades[l.solicitudCotizacionItemId]) > 0).map(l => ({ solicitudCotizacionItemId: l.solicitudCotizacionItemId, cantidad: Number(this.cantidades[l.solicitudCotizacionItemId]) })); if (!lineas.length || lineas.some(l => l.cantidad > (saldo.lineas.find(x => x.solicitudCotizacionItemId === l.solicitudCotizacionItemId)?.cantidadPendiente ?? 0))) { this.error.set('Indica cantidades positivas que no superen el saldo pendiente.'); return; } this.procesando.set(true); this.cotizaciones.generarOrden(id, condicion, this.tipoCambio(), lineas).subscribe({ next: x => { this.orden.set(x); this.recargar(); this.consultarSaldo(); this.procesando.set(false); }, error: e => { this.error.set(mensajeDeError(e, 'No se pudo generar la orden.')); this.procesando.set(false); } }); }
  emitir() { const id = this.orden()?.ordenCompraId; if (!id) return; this.procesando.set(true); this.api.emitir(id).subscribe({ next: x => { this.orden.set(x); this.recargar(); this.procesando.set(false); }, error: e => { this.error.set(mensajeDeError(e, 'No se pudo emitir la orden.')); this.procesando.set(false); } }); }
  enviar() { const id = this.orden()?.ordenCompraId; if (!id) return; this.procesando.set(true); this.api.enviar(id).subscribe({ next: x => { this.orden.set(x); this.recargar(); this.procesando.set(false); }, error: e => { this.error.set(mensajeDeError(e, 'No se pudo enviar la orden.')); this.procesando.set(false); } }); }
  imprimir(o: OrdenCompraModelo) { const ventana = abrirDocumentoCompras(); if (!ventana) { this.error.set('Permite las ventanas emergentes para imprimir la orden.'); return; } imprimirOrdenCompra(o, ventana); }
  registrarConformidad() { const o = this.orden(), observacion = this.observacionConformidad().trim(); if (!o || observacion.length < 10) return; this.procesando.set(true); this.api.registrarConformidad(o.ordenCompraId, observacion).subscribe({ next: x => { this.orden.set(x); this.procesando.set(false); }, error: e => { this.error.set(mensajeDeError(e, 'No se pudo registrar la conformidad.')); this.procesando.set(false); } }); }
}
