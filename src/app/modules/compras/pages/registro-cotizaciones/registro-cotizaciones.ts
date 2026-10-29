import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';

export interface ItemCotizar {
  codigo: string;
  descripcion: string;
  unidad: string;
  cantidad: number;
}

export interface ProveedorCotiza {
  id: string;
  nombre: string;
}

@Component({
  selector: 'app-registro-cotizaciones',
  imports: [FormsModule, RouterLink, DecimalPipe],
  templateUrl: './registro-cotizaciones.html',
  styleUrl: './registro-cotizaciones.css',
})
export class RegistroCotizaciones {
  items: ItemCotizar[] = [
    { codigo: 'MAT-001', descripcion: 'Aceite Primor 1 L', unidad: 'Caja', cantidad: 320 },
    { codigo: 'MAT-002', descripcion: 'Arroz Costeño 750 g', unidad: 'Saco', cantidad: 300 },
    { codigo: 'MAT-004', descripcion: 'Detergente Bolívar 800 g', unidad: 'Caja', cantidad: 80 },
  ];

  proveedores: ProveedorCotiza[] = [
    { id: 'A', nombre: 'Distribuidora Lima Sur SAC' },
    { id: 'B', nombre: 'Comercial Andina EIRL' },
    { id: 'C', nombre: 'Importaciones Pacífico SAC' },
  ];

  precios = signal<Record<string, number | null>>({});
  plazos = signal<Record<string, number | null>>({});
  registrado = signal(false);

  completo = computed(() => {
    const p = this.precios();
    const z = this.plazos();
    return this.proveedores.every(
      (pr) =>
        (z[pr.id] ?? 0) > 0 && this.items.every((i) => (p[i.codigo + '|' + pr.id] ?? 0) > 0)
    );
  });

  precio(item: string, prov: string): number | null {
    return this.precios()[item + '|' + prov] ?? null;
  }

  setPrecio(item: string, prov: string, valor: number | null) {
    this.precios.update((p) => ({ ...p, [item + '|' + prov]: valor }));
    this.registrado.set(false);
  }

  plazo(prov: string): number | null {
    return this.plazos()[prov] ?? null;
  }

  setPlazo(prov: string, valor: number | null) {
    this.plazos.update((p) => ({ ...p, [prov]: valor }));
    this.registrado.set(false);
  }

  total(prov: string): number {
    return this.items.reduce((s, i) => s + i.cantidad * (this.precio(i.codigo, prov) ?? 0), 0);
  }

  // Simula la respuesta de los proveedores (actividad "Enviar cotización")
  cargarRespuestas() {
    const datos: Record<string, number[]> = {
      A: [9.8, 3.9, 4.2],
      B: [9.6, 4.1, 4.0],
      C: [9.9, 3.8, 4.3],
    };
    const nuevos: Record<string, number | null> = {};
    for (const pr of this.proveedores) {
      this.items.forEach((i, idx) => (nuevos[i.codigo + '|' + pr.id] = datos[pr.id][idx]));
    }
    this.precios.set(nuevos);
    this.plazos.set({ A: 3, B: 5, C: 2 });
    this.registrado.set(false);
  }

  registrar() {
    if (this.completo()) this.registrado.set(true);
  }
}
