import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SolicitudCotizacion, SolicitudCotizacionLista } from '../../../../core/models/compras/cotizacion';
import { CotizacionService } from '../../../../core/services/compras/cotizacion.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';
import { forkJoin } from 'rxjs';
import { PrecioProveedorService } from '../../../../core/services/compras/precio-proveedor.service';
import { PrecioProveedorProducto } from '../../../../core/models/compras/precio-proveedor';

@Component({ selector: 'app-registro-cotizaciones', imports: [FormsModule, RouterLink], templateUrl: './registro-cotizaciones.html', styleUrl: './registro-cotizaciones.css' })
export class RegistroCotizaciones implements OnInit {
  private readonly api = inject(CotizacionService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly listas = inject(PrecioProveedorService);
  solicitudes = signal<SolicitudCotizacionLista[]>([]);
  seleccionada = signal<SolicitudCotizacion | null>(null);
  precios: Record<string, number> = {};
  plazos: Record<number, number> = {};
  confirmaciones: Record<number, boolean> = {};
  referencias: Record<string, PrecioProveedorProducto['fuente']> = {};
  private cargaReferencias = 0;
  preciosPrecargados = signal(0);
  monedaSolicitud = signal('PEN');
  error = signal(''); mensaje = signal(''); guardando = signal(false);
  ngOnInit() { this.api.listar().subscribe({ next: rows => { this.solicitudes.set(rows.filter(x => x.estado === 'ABIERTA' || x.estado === 'COTIZADA')); const id = Number(this.ruta.snapshot.queryParamMap.get('id')); if (id) this.cargar(id); }, error: e => this.error.set(mensajeDeError(e, 'No se pudieron cargar las cotizaciones.')) }); }
  cargar(id: number) {
    this.cargaReferencias++;
    this.seleccionada.set(null); this.preciosPrecargados.set(0); this.error.set('');
    if (!id) return;
    this.api.obtener(id).subscribe({
      next: s => {
        this.seleccionada.set(s); this.mensaje.set(''); this.precios = {}; this.plazos = {};
        this.confirmaciones = {}; this.referencias = {};
        this.monedaSolicitud.set(s.cotizaciones.find(c => c.estado !== 'DESCARTADA')?.monedaCodigo ?? 'PEN');
        this.precargarReferencias(s);
      },
      error: e => this.error.set(mensajeDeError(e, 'No se pudo cargar la solicitud.')),
    });
  }
  private precargarReferencias(s: SolicitudCotizacion) {
    if (!s.items.some(i => i.productoId) || !s.proveedores.length) return;
    const carga = ++this.cargaReferencias;
    forkJoin(s.proveedores.map(p => this.listas.listar(p.proveedorId, true))).subscribe({
      next: listas => {
        if (this.seleccionada()?.id !== s.id || carga !== this.cargaReferencias) return;
        let precargados = 0;
        s.proveedores.forEach((proveedor, indice) => {
          if (proveedor.cotizo) return;
          const lista = listas[indice].filter(p => p.monedaCodigo === this.monedaSolicitud());
          const plazos: number[] = [];
          s.items.forEach(item => {
            const referencia = lista.find(p => p.productoId === item.productoId);
            if (!referencia) return;
            const clave = `${item.id}-${proveedor.proveedorId}`;
            if (this.precios[clave] != null) return;
            this.precios[clave] = referencia.precioUnitario;
            this.referencias[clave] = referencia.fuente;
            plazos.push(referencia.plazoEntregaDias);
            precargados++;
          });
          if (plazos.length && this.plazos[proveedor.proveedorId] == null)
            this.plazos[proveedor.proveedorId] = Math.max(...plazos);
        });
        this.preciosPrecargados.set(precargados);
      },
      error: e => { if (carga === this.cargaReferencias) this.error.set(mensajeDeError(e, 'No se pudieron cargar las listas de precios. Puedes registrar las ofertas manualmente.')); },
    });
  }
  cambiarMoneda(moneda: string) {
    if (moneda === this.monedaSolicitud() || this.respuestasRegistradas() > 0) return;
    this.cargaReferencias++;
    this.monedaSolicitud.set(moneda);
    this.precios = {};
    this.plazos = {};
    this.referencias = {};
    this.confirmaciones = {};
    this.preciosPrecargados.set(0);
    const solicitud = this.seleccionada();
    if (solicitud) this.precargarReferencias(solicitud);
  }
  precio(item: number, proveedor: number) { return this.precios[`${item}-${proveedor}`] ?? null; }
  setPrecio(item: number, proveedor: number, value: number) { const clave = `${item}-${proveedor}`; this.precios[clave] = value; delete this.referencias[clave]; }
  registrar(proveedor: number) {
    const s = this.seleccionada(); if (!s || this.guardando()) return;
    this.guardando.set(true); this.error.set('');
    this.api.registrar(s.id, proveedor, this.plazos[proveedor], this.monedaSolicitud(), s.items.map(i => ({ solicitudCotizacionItemId: i.id, precioUnitario: this.precios[`${i.id}-${proveedor}`] }))).subscribe({
      next: updated => { this.seleccionada.set(updated); this.mensaje.set('Cotización registrada.'); this.guardando.set(false); },
      error: e => { this.error.set(mensajeDeError(e, 'No se pudo registrar la cotización.')); this.guardando.set(false); },
    });
  }
  completo(proveedor: number) { const s = this.seleccionada(); return !!s && (s.estado === 'ABIERTA' || s.estado === 'COTIZADA') && this.confirmaciones[proveedor] === true && Number.isInteger(this.plazos[proveedor]) && this.plazos[proveedor] > 0 && s.items.every(i => this.precios[`${i.id}-${proveedor}`] > 0); }
  respuestasRegistradas() { return this.seleccionada()?.proveedores.filter(p => p.cotizo).length ?? 0; }
}
