import { Component, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { CondicionPago, OrdenCompra as OrdenCompraModelo, OrdenCompraLista } from '../../../../core/models/compras/orden-compra';
import { CotizacionService } from '../../../../core/services/compras/cotizacion.service';
import { OrdenCompraService } from '../../../../core/services/compras/orden-compra.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';
import { abrirDocumentoCompras, imprimirOrdenCompra } from '../../../../core/utils/imprimir-compras';

@Component({ selector: 'app-orden-compra', imports: [DecimalPipe, FormsModule], templateUrl: './orden-compra.html', styleUrl: './orden-compra.css' })
export class OrdenCompra implements OnInit {
  private readonly api = inject(OrdenCompraService); private readonly cotizaciones = inject(CotizacionService); private readonly ruta = inject(ActivatedRoute);
  ordenes = signal<OrdenCompraLista[]>([]); orden = signal<OrdenCompraModelo | null>(null); condiciones = signal<CondicionPago[]>([]);
  cotizacionId = signal<number | null>(null); condicionId = signal<number | null>(null); tipoCambio = signal<number>(1);
  error = signal(''); procesando = signal(false);
  ngOnInit() { this.recargar(); this.api.condiciones().subscribe({ next: x => this.condiciones.set(x), error: e => this.error.set(mensajeDeError(e, 'No se pudieron cargar las condiciones de pago.')) }); const id = Number(this.ruta.snapshot.queryParamMap.get('cotizacionId')); if (id) this.cotizacionId.set(id); }
  recargar() { this.api.listar().subscribe({ next: x => this.ordenes.set(x), error: e => this.error.set(mensajeDeError(e, 'No se pudieron cargar las órdenes.')) }); }
  cargar(id: number) { if (!id) return; this.api.obtener(id).subscribe({ next: x => this.orden.set(x), error: e => this.error.set(mensajeDeError(e, 'No se pudo cargar la orden.')) }); }
  generar() { const id = this.cotizacionId(), condicion = this.condicionId(); if (!id || !condicion) return; this.procesando.set(true); this.cotizaciones.generarOrden(id, condicion, this.tipoCambio()).subscribe({ next: x => { this.orden.set(x); this.recargar(); this.procesando.set(false); }, error: e => { this.error.set(mensajeDeError(e, 'No se pudo generar la orden.')); this.procesando.set(false); } }); }
  emitir() { const id = this.orden()?.ordenCompraId; if (!id) return; this.procesando.set(true); this.api.emitir(id).subscribe({ next: x => { this.orden.set(x); this.recargar(); this.procesando.set(false); }, error: e => { this.error.set(mensajeDeError(e, 'No se pudo emitir la orden.')); this.procesando.set(false); } }); }
  enviar() { const id = this.orden()?.ordenCompraId; if (!id) return; this.procesando.set(true); this.api.enviar(id).subscribe({ next: x => { this.orden.set(x); this.recargar(); this.procesando.set(false); }, error: e => { this.error.set(mensajeDeError(e, 'No se pudo enviar la orden.')); this.procesando.set(false); } }); }
  imprimir(o: OrdenCompraModelo) { const ventana = abrirDocumentoCompras(); if (!ventana) { this.error.set('Permite las ventanas emergentes para imprimir la orden.'); return; } imprimirOrdenCompra(o, ventana); }
}
