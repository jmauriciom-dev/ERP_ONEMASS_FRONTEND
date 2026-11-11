import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

export interface ItemCatalogo {
  codigo: string;
  descripcion: string;
  unidad: string;
  tipo: 'Material' | 'Servicio';
}

export interface LineaSolicitud {
  codigo: string;
  descripcion: string;
  unidad: string;
  cantidad: number;
}

@Component({
  selector: 'app-solicitud-pedido',
  imports: [FormsModule, RouterLink],
  templateUrl: './solicitud-pedido.html',
  styleUrl: './solicitud-pedido.css',
})
export class SolicitudPedido {
  private ruta = inject(ActivatedRoute);

  areas = ['Almacén CEDI', 'Sistemas', 'Mantenimiento', 'Finanzas', 'Comercial'];

  catalogo: ItemCatalogo[] = [
    { codigo: 'MAT-001', descripcion: 'Aceite Primor 1 L', unidad: 'Caja', tipo: 'Material' },
    { codigo: 'MAT-002', descripcion: 'Arroz Costeño 750 g', unidad: 'Saco', tipo: 'Material' },
    { codigo: 'MAT-003', descripcion: 'Atún Florida 170 g', unidad: 'Caja', tipo: 'Material' },
    { codigo: 'MAT-004', descripcion: 'Detergente Bolívar 800 g', unidad: 'Caja', tipo: 'Material' },
    { codigo: 'MAT-005', descripcion: 'Disco duro 1 TB', unidad: 'Unidad', tipo: 'Material' },
    { codigo: 'SRV-001', descripcion: 'Mantenimiento de cámara de frío', unidad: 'Servicio', tipo: 'Servicio' },
    { codigo: 'SRV-002', descripcion: 'Transporte de carga', unidad: 'Servicio', tipo: 'Servicio' },
  ];

  // Cabecera
  fecha = new Date().toLocaleDateString('es-PE');
  tipo = signal<'Material' | 'Servicio'>('Material');
  area = signal('');
  observacion = signal('');

  // Detalle
  itemSel = signal('');
  cantidad = signal<number | null>(null);
  lineas = signal<LineaSolicitud[]>([]);

  // Estado
  codigo = signal('SP-2026-0014');
  corrigiendo = signal(false);
  observacionJefatura = signal('');
  enviada = signal(false);

  itemsCatalogo = computed(() => this.catalogo.filter((c) => c.tipo === this.tipo()));
  puedeAgregar = computed(() => this.itemSel() !== '' && (this.cantidad() ?? 0) > 0);
  puedeEnviar = computed(() => this.area() !== '' && this.lineas().length > 0);
  totalUnidades = computed(() => this.lineas().reduce((s, l) => s + l.cantidad, 0));

  constructor() {
    // Actividad "Corregir solicitud": llega desde la bandeja con ?corregir=SP-2026-0011
    const cod = this.ruta.snapshot.queryParamMap.get('corregir');
    if (cod === 'SP-2026-0011') {
      this.corrigiendo.set(true);
      this.codigo.set(cod);
      this.tipo.set('Servicio');
      this.area.set('Mantenimiento');
      this.observacionJefatura.set('Falta precisar la cantidad y el motivo del servicio');
      this.lineas.set([
        { codigo: 'SRV-001', descripcion: 'Mantenimiento de cámara de frío', unidad: 'Servicio', cantidad: 1 },
      ]);
    }
  }

  cambiarTipo(t: 'Material' | 'Servicio') {
    if (this.tipo() === t) return;
    this.tipo.set(t);
    this.itemSel.set('');
    this.cantidad.set(null);
    this.lineas.set([]);
  }

  agregar() {
    const item = this.catalogo.find((c) => c.codigo === this.itemSel());
    const cant = this.cantidad() ?? 0;
    if (!item || cant <= 0) return;

    const existente = this.lineas().find((l) => l.codigo === item.codigo);
    if (existente) {
      this.lineas.update((ls) =>
        ls.map((l) => (l.codigo === item.codigo ? { ...l, cantidad: l.cantidad + cant } : l))
      );
    } else {
      this.lineas.update((ls) => [
        ...ls,
        { codigo: item.codigo, descripcion: item.descripcion, unidad: item.unidad, cantidad: cant },
      ]);
    }
    this.itemSel.set('');
    this.cantidad.set(null);
  }

  quitar(codigo: string) {
    this.lineas.update((ls) => ls.filter((l) => l.codigo !== codigo));
  }

  enviar() {
    if (this.puedeEnviar()) this.enviada.set(true);
  }

  nueva() {
    this.corrigiendo.set(false);
    this.codigo.set('SP-2026-0014');
    this.tipo.set('Material');
    this.area.set('');
    this.observacion.set('');
    this.itemSel.set('');
    this.cantidad.set(null);
    this.lineas.set([]);
    this.enviada.set(false);
  }
}
