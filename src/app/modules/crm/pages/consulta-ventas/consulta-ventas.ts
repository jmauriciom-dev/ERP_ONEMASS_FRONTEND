import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';

export interface Paso {
  nombre: string;
  detalle: string;
  estado: 'ok' | 'pendiente' | 'alerta';
}

export interface VentaSeg {
  comprobante: string;
  fecha: string;
  cliente: string;
  tienda: string;
  cajero: string;
  medioPago: string;
  total: number;
  contabilizada: boolean;
  pasos: Paso[];
}

@Component({
  selector: 'app-consulta-ventas',
  imports: [FormsModule, DecimalPipe],
  templateUrl: './consulta-ventas.html',
  styleUrl: './consulta-ventas.css',
})
export class ConsultaVentas {
  // Arma la línea de seguimiento según cómo va la venta
  private pasos(cpe: 'Aceptado' | 'Pendiente' | 'Rechazado', contab: boolean, nc?: string): Paso[] {
    const lista: Paso[] = [
      { nombre: 'Venta registrada', detalle: 'Pedido, entrega y cobro en caja', estado: 'ok' },
      { nombre: 'Cobrada', detalle: 'Pago recibido en caja', estado: 'ok' },
      {
        nombre: 'CPE en SUNAT',
        detalle:
          cpe === 'Aceptado' ? 'Aceptado por SUNAT'
          : cpe === 'Pendiente' ? 'Enviado, esperando respuesta de SUNAT'
          : 'Rechazado por SUNAT (RUC no válido)',
        estado: cpe === 'Aceptado' ? 'ok' : cpe === 'Pendiente' ? 'pendiente' : 'alerta',
      },
      {
        nombre: 'Contabilizada',
        detalle: contab ? 'Asiento de venta y de costo generados' : 'Se contabiliza cuando SUNAT acepta el CPE',
        estado: contab ? 'ok' : 'pendiente',
      },
    ];
    if (nc) {
      lista.push({ nombre: 'Devolución', detalle: `Nota de crédito ${nc} emitida`, estado: 'alerta' });
    }
    return lista;
  }

  ventas: VentaSeg[] = [
    { comprobante: 'B001-000233', fecha: '01/10/2026 09:02', cliente: 'Carlos Mendoza Rojas', tienda: 'Mass Huacho Centro', cajero: 'Luis Ramos',  medioPago: 'Tarjeta',   total: 236.50,  contabilizada: true,  pasos: this.pasos('Aceptado', true, 'BC01-000001') },
    { comprobante: 'B001-000231', fecha: '01/10/2026 08:12', cliente: 'Clientes varios',      tienda: 'Mass Huacho Centro', cajero: 'Rosa Quispe', medioPago: 'Efectivo',  total: 118.00,  contabilizada: true,  pasos: this.pasos('Aceptado', true) },
    { comprobante: 'F001-000045', fecha: '01/10/2026 09:47', cliente: 'Distribuidora Andina SAC', tienda: 'Mass Huacho Centro', cajero: 'Luis Ramos', medioPago: 'Tarjeta', total: 1180.00, contabilizada: true,  pasos: this.pasos('Aceptado', true) },
    { comprobante: 'B001-000237', fecha: '01/10/2026 11:44', cliente: 'Clientes varios',      tienda: 'Mass Huacho Centro', cajero: 'Luis Ramos',  medioPago: 'Tarjeta',   total: 154.20,  contabilizada: false, pasos: this.pasos('Pendiente', false) },
    { comprobante: 'F001-000046', fecha: '01/10/2026 10:30', cliente: 'Comercial Sol EIRL',   tienda: 'Mass Huacho Centro', cajero: 'Rosa Quispe', medioPago: 'Tarjeta',   total: 590.00,  contabilizada: false, pasos: this.pasos('Rechazado', false) },
    { comprobante: 'B001-000239', fecha: '01/10/2026 12:31', cliente: 'Rosa Paredes Salas',   tienda: 'Mass Huacho Centro', cajero: 'Luis Ramos',  medioPago: 'Efectivo',  total: 73.60,   contabilizada: true,  pasos: this.pasos('Aceptado', true) },
  ];

  busqueda = signal('');

  lista = computed(() => {
    const t = this.busqueda().trim().toLowerCase();
    if (!t) return this.ventas;
    return this.ventas.filter(
      (v) => v.comprobante.toLowerCase().includes(t) || v.cliente.toLowerCase().includes(t)
    );
  });

  seleccionada = signal<VentaSeg>(this.ventas[0]);

  elegir(v: VentaSeg) {
    this.seleccionada.set(v);
  }

  // Estado general de la venta para la tabla
  estadoVenta(v: VentaSeg): 'Completa' | 'En proceso' | 'Observada' {
    const obs = v.pasos.some((p) => p.estado === 'alerta' && p.nombre !== 'Devolución');
    if (obs) return 'Observada';
    if (v.pasos.some((p) => p.estado === 'pendiente')) return 'En proceso';
    return 'Completa';
  }

  // Asiento contable de la venta (precios con IGV)
  subtotal = computed(() => this.seleccionada().total / 1.18);
  igv = computed(() => this.seleccionada().total - this.subtotal());
}