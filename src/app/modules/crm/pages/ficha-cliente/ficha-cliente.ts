import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';

export interface CompraCliente {
  comprobante: string;
  fecha: string;
  tienda: string;
  medioPago: string;
  total: number;
  estado: 'Aceptado' | 'Devuelto parcial';
}

export interface ReclamoCliente {
  codigo: string;
  fecha: string;
  motivo: string;
  estado: 'En atención' | 'Resuelto';
}

export interface Cliente {
  nombre: string;
  documento: string;
  telefono: string;
  correo: string;
  direccion: string;
  segmento: 'Frecuente' | 'Corporativo' | 'Nuevo';
  cliente_desde: string;
  puntos: number;
  acepta_promos: boolean;
  compras: CompraCliente[];
  reclamos: ReclamoCliente[];
}

@Component({
  selector: 'app-ficha-cliente',
  imports: [FormsModule, DecimalPipe],
  templateUrl: './ficha-cliente.html',
  styleUrl: './ficha-cliente.css',
})
export class FichaCliente {
  clientes: Cliente[] = [
    {
      nombre: 'Carlos Mendoza Rojas', documento: 'DNI 45872136',
      telefono: '987 654 321', correo: 'carlos.mendoza@correo.pe',
      direccion: 'Av. Grau 450, Huacho', segmento: 'Frecuente',
      cliente_desde: '03/2024', puntos: 1240, acepta_promos: true,
      compras: [
        { comprobante: 'B001-000233', fecha: '01/10/2026', tienda: 'Mass Huacho Centro', medioPago: 'Tarjeta',   total: 236.50, estado: 'Devuelto parcial' },
        { comprobante: 'B001-000198', fecha: '24/09/2026', tienda: 'Mass Huacho Centro', medioPago: 'Efectivo',  total: 87.40,  estado: 'Aceptado' },
        { comprobante: 'B001-000150', fecha: '12/09/2026', tienda: 'Mass Huacho Norte',  medioPago: 'Yape/Plin', total: 154.90, estado: 'Aceptado' },
        { comprobante: 'B001-000101', fecha: '30/08/2026', tienda: 'Mass Huacho Centro', medioPago: 'Efectivo',  total: 63.20,  estado: 'Aceptado' },
      ],
      reclamos: [
        { codigo: 'REC-2026-0001', fecha: '01/10/2026', motivo: 'Producto vencido', estado: 'En atención' },
      ],
    },
    {
      nombre: 'Distribuidora Andina SAC', documento: 'RUC 20512345678',
      telefono: '01 445 7788', correo: 'compras@andina.com.pe',
      direccion: 'Jr. Comercio 120, Huaura', segmento: 'Corporativo',
      cliente_desde: '11/2023', puntos: 3560, acepta_promos: true,
      compras: [
        { comprobante: 'F001-000045', fecha: '01/10/2026', tienda: 'Mass Huacho Centro', medioPago: 'Tarjeta', total: 1180.00, estado: 'Aceptado' },
        { comprobante: 'F001-000031', fecha: '15/09/2026', tienda: 'Mass Huacho Centro', medioPago: 'Tarjeta', total: 2340.50, estado: 'Aceptado' },
      ],
      reclamos: [],
    },
    {
      nombre: 'Rosa Paredes Salas', documento: 'DNI 70123456',
      telefono: '955 112 233', correo: 'rosa.paredes@correo.pe',
      direccion: 'Calle Lima 88, Huacho', segmento: 'Nuevo',
      cliente_desde: '09/2026', puntos: 120, acepta_promos: false,
      compras: [
        { comprobante: 'B001-000239', fecha: '01/10/2026', tienda: 'Mass Huacho Centro', medioPago: 'Efectivo', total: 73.60, estado: 'Aceptado' },
      ],
      reclamos: [],
    },
  ];

  // Búsqueda
  busqueda = signal('');

  resultados = computed(() => {
    const t = this.busqueda().trim().toLowerCase();
    if (!t) return [];
    return this.clientes.filter(
      (c) => c.nombre.toLowerCase().includes(t) || c.documento.toLowerCase().includes(t)
    );
  });

  seleccionado = signal<Cliente>(this.clientes[0]);

  elegir(c: Cliente) {
    this.seleccionado.set(c);
    this.busqueda.set('');
  }

  // Datos calculados
  iniciales = computed(() =>
    this.seleccionado().nombre.split(' ').slice(0, 2).map((p) => p[0]).join('')
  );

  totalCompras = computed(() => this.seleccionado().compras.reduce((s, c) => s + c.total, 0));

  ticketPromedio = computed(() => {
    const n = this.seleccionado().compras.length;
    return n ? this.totalCompras() / n : 0;
  });

  nivel = computed(() => {
    const p = this.seleccionado().puntos;
    if (p >= 1500) return 'Oro';
    if (p >= 500) return 'Plata';
    return 'Bronce';
  });
}