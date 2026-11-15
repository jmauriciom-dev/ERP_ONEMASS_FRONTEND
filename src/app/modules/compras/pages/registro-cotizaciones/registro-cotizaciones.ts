import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SolicitudCotizacion, SolicitudCotizacionLista } from '../../../../core/models/compras/cotizacion';
import { CotizacionService } from '../../../../core/services/compras/cotizacion.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';

@Component({ selector: 'app-registro-cotizaciones', imports: [FormsModule, RouterLink], templateUrl: './registro-cotizaciones.html', styleUrl: './registro-cotizaciones.css' })
export class RegistroCotizaciones implements OnInit {
  private readonly api = inject(CotizacionService);
  private readonly ruta = inject(ActivatedRoute);
  solicitudes = signal<SolicitudCotizacionLista[]>([]);
  seleccionada = signal<SolicitudCotizacion | null>(null);
  precios: Record<string, number> = {};
  plazos: Record<number, number> = {};
  monedaSolicitud = signal('PEN');
  error = signal(''); mensaje = signal(''); guardando = signal(false);
  ngOnInit() { this.api.listar().subscribe({ next: rows => { this.solicitudes.set(rows.filter(x => x.estado === 'ABIERTA' || x.estado === 'COTIZADA')); const id = Number(this.ruta.snapshot.queryParamMap.get('id')); if (id) this.cargar(id); }, error: e => this.error.set(mensajeDeError(e, 'No se pudieron cargar las cotizaciones.')) }); }
  cargar(id: number) { this.seleccionada.set(null); if (!id) return; this.api.obtener(id).subscribe({ next: s => { this.seleccionada.set(s); this.mensaje.set(''); this.precios = {}; this.plazos = {}; this.monedaSolicitud.set(s.cotizaciones.find(c => c.estado !== 'DESCARTADA')?.monedaCodigo ?? 'PEN'); }, error: e => this.error.set(mensajeDeError(e, 'No se pudo cargar la solicitud.')) }); }
  precio(item: number, proveedor: number) { return this.precios[`${item}-${proveedor}`] ?? null; }
  setPrecio(item: number, proveedor: number, value: number) { this.precios[`${item}-${proveedor}`] = value; }
  registrar(proveedor: number) {
    const s = this.seleccionada(); if (!s || this.guardando()) return;
    this.guardando.set(true); this.error.set('');
    this.api.registrar(s.id, proveedor, this.plazos[proveedor], this.monedaSolicitud(), s.items.map(i => ({ solicitudCotizacionItemId: i.id, precioUnitario: this.precios[`${i.id}-${proveedor}`] }))).subscribe({
      next: updated => { this.seleccionada.set(updated); this.mensaje.set('Cotización registrada.'); this.guardando.set(false); },
      error: e => { this.error.set(mensajeDeError(e, 'No se pudo registrar la cotización.')); this.guardando.set(false); },
    });
  }
  completo(proveedor: number) { const s = this.seleccionada(); return !!s && (s.estado === 'ABIERTA' || s.estado === 'COTIZADA') && this.plazos[proveedor] > 0 && s.items.every(i => this.precios[`${i.id}-${proveedor}`] > 0); }
  respuestasRegistradas() { return this.seleccionada()?.proveedores.filter(p => p.cotizo).length ?? 0; }
}
