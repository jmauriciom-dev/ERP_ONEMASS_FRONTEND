import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Comparativo, SolicitudCotizacionLista } from '../../../../core/models/compras/cotizacion';
import { CotizacionService } from '../../../../core/services/compras/cotizacion.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';

@Component({ selector: 'app-cuadro-comparativo', imports: [FormsModule, DecimalPipe, RouterLink], templateUrl: './cuadro-comparativo.html', styleUrl: './cuadro-comparativo.css' })
export class CuadroComparativo implements OnInit {
  private readonly api = inject(CotizacionService); private readonly ruta = inject(ActivatedRoute);
  solicitudes = signal<SolicitudCotizacionLista[]>([]); cuadro = signal<Comparativo | null>(null);
  seleccionado = signal<number | null>(null); justificacion = signal(''); motivo = signal('');
  error = signal(''); mensaje = signal(''); procesando = signal(false);
  ngOnInit() { this.api.listar().subscribe({ next: rows => { this.solicitudes.set(rows); const id = Number(this.ruta.snapshot.queryParamMap.get('id')); if (id) this.cargar(id); }, error: e => this.error.set(mensajeDeError(e, 'No se pudieron cargar las cotizaciones.')) }); }
<<<<<<< HEAD
  cargar(id: number) { if (!id) return; this.api.comparativo(id).subscribe({ next: c => { this.cuadro.set(c); this.seleccionado.set(null); this.mensaje.set(''); }, error: e => this.error.set(mensajeDeError(e, 'No se pudo cargar el comparativo.')) }); }
=======
  cargar(id: number) { if (!id) return; this.api.comparativo(id).subscribe({ next: c => { this.cuadro.set(c); this.seleccionado.set(null); }, error: e => this.error.set(mensajeDeError(e, 'No se pudo cargar el comparativo.')) }); }
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
  precio(item: Comparativo['filas'][number], cotizacionId: number) { return item.precios.find(p => p.cotizacionId === cotizacionId)?.precioUnitario ?? null; }
  elegir(cotizacionId: number) { this.seleccionado.set(cotizacionId); }
  seleccionar() { const c = this.cuadro(), id = this.seleccionado(); if (!c || !id) return; this.ejecutar(this.api.seleccionar(c.solicitudCotizacionId, id, this.justificacion()), 'Proveedor seleccionado.'); }
  aprobar() { const c = this.cuadro(); if (c) this.ejecutar(this.api.aprobar(c.solicitudCotizacionId), 'Proveedor aprobado.'); }
  rechazar() { const c = this.cuadro(); if (c && this.motivo().trim().length >= 10) this.ejecutar(this.api.rechazar(c.solicitudCotizacionId, this.motivo()), 'Proveedor rechazado.'); }
  private ejecutar(peticion: ReturnType<CotizacionService['aprobar']>, mensaje: string) { this.procesando.set(true); this.error.set(''); peticion.subscribe({ next: s => { this.mensaje.set(mensaje); this.cargar(s.id); this.procesando.set(false); }, error: e => { this.error.set(mensajeDeError(e, 'No se pudo registrar la decisión.')); this.procesando.set(false); } }); }
<<<<<<< HEAD
  puedeSeleccionar() { const c = this.cuadro(), id = this.seleccionado(); if (!c || !id) return false; const elegido = c.columnas.find(x => x.cotizacionId === id); return !!elegido && (elegido.esMenorPrecio || this.justificacion().trim().length >= 10); }
=======
  puedeSeleccionar() { const c = this.cuadro(), id = this.seleccionado(); if (!c || c.estado !== 'COTIZADA' || !id) return false; const elegido = c.columnas.find(x => x.cotizacionId === id); return !!elegido && (elegido.esMenorPrecio || this.justificacion().trim().length >= 10); }
>>>>>>> 5999477197a56fbe9a72178dfb2b0b83ddfaac6c
}
