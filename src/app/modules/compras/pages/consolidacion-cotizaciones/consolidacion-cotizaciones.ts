import { Component, inject, OnInit, signal } from '@angular/core';
<<<<<<< HEAD
import { RouterLink } from '@angular/router';
=======
import { ActivatedRoute, RouterLink } from '@angular/router';
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
import { forkJoin } from 'rxjs';
import { SolicitudPedido, SolicitudPedidoLista } from '../../../../core/models/compras/solicitud-pedido';
import { Proveedor } from '../../../../core/models/compras/proveedor';
import { CotizacionService } from '../../../../core/services/compras/cotizacion.service';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';
import { ProveedorService } from '../../../../core/services/compras/proveedor.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';

@Component({ selector: 'app-consolidacion-cotizaciones', imports: [RouterLink], templateUrl: './consolidacion-cotizaciones.html', styleUrl: './consolidacion-cotizaciones.css' })
export class ConsolidacionCotizaciones implements OnInit {
  private readonly solicitudes = inject(SolicitudPedidoService);
  private readonly proveedoresApi = inject(ProveedorService);
  private readonly cotizaciones = inject(CotizacionService);
<<<<<<< HEAD
=======
  private readonly ruta = inject(ActivatedRoute);
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
  aprobadas = signal<SolicitudPedidoLista[]>([]);
  proveedores = signal<Proveedor[]>([]);
  detalles = signal<Record<number, SolicitudPedido>>({});
  solSel = signal<number[]>([]);
  provSel = signal<number[]>([]);
  creadaId = signal<number | null>(null);
  error = signal('');
  guardando = signal(false);
  ngOnInit() {
    forkJoin({ solicitudes: this.solicitudes.listar('APROBADA'), proveedores: this.proveedoresApi.getProveedores() }).subscribe({
<<<<<<< HEAD
      next: ({ solicitudes, proveedores }) => { this.aprobadas.set(solicitudes); this.proveedores.set(proveedores.filter(p => p.habilitado)); },
=======
      next: ({ solicitudes, proveedores }) => {
        this.aprobadas.set(solicitudes);
        this.proveedores.set(proveedores.filter(p => p.habilitado));
        const id = Number(this.ruta.snapshot.queryParamMap.get('solicitudId'));
        if (solicitudes.some(s => s.id === id)) this.toggleSol(id);
      },
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
      error: e => this.error.set(mensajeDeError(e, 'No se pudieron cargar solicitudes y proveedores.')),
    });
  }
  toggleSol(id: number) {
    this.solSel.update(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]);
    if (!this.detalles()[id]) this.solicitudes.obtener(id).subscribe({ next: s => this.detalles.update(d => ({ ...d, [id]: s })), error: e => this.error.set(mensajeDeError(e, 'No se pudo cargar la solicitud.')) });
  }
  toggleProv(id: number) { this.provSel.update(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]); }
  consolidado() {
    const mapa = new Map<string, { descripcion: string; unidad: string; cantidad: number }>();
    for (const id of this.solSel()) for (const item of this.detalles()[id]?.detalles ?? []) {
      const clave = item.productoId ? `P${item.productoId}` : `S${item.descripcion}`;
      const anterior = mapa.get(clave);
      mapa.set(clave, { descripcion: item.descripcion, unidad: item.unidad, cantidad: (anterior?.cantidad ?? 0) + item.cantidad });
    }
    return [...mapa.values()];
  }
  solicitar() {
    if (!this.solSel().length || this.provSel().length < 3 || this.guardando()) return;
    this.guardando.set(true); this.error.set('');
    this.cotizaciones.consolidar(this.solSel(), this.provSel()).subscribe({
      next: s => { this.creadaId.set(s.id); this.guardando.set(false); },
      error: e => { this.error.set(mensajeDeError(e, 'No se pudo consolidar.')); this.guardando.set(false); },
    });
  }
}
