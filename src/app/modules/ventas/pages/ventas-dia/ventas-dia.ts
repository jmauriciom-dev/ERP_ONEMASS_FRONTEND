import { Component, computed, signal } from '@angular/core';

// Cómo es una venta del día
export interface VentaDia {
  hora: string;
  comprobante: 'Boleta' | 'Factura';
  serie: string;
  numero: string;
  tienda: string;
  cajero: string;
  medioPago: 'Efectivo' | 'Tarjeta' | 'Yape/Plin';
  total: number; // incluye IGV
  estado: 'Aceptado' | 'Pendiente SUNAT' | 'Anulado';
}

@Component({
  selector: 'app-ventas-dia',
  imports: [],
  templateUrl: './ventas-dia.html',
  styleUrl: './ventas-dia.css',
})
export class VentasDia {
  // Datos de prueba (sin backend)
  ventas = signal<VentaDia[]>([
    { hora: '08:12', comprobante: 'Boleta',  serie: 'B001', numero: '000231', tienda: 'Mass Huacho Centro', cajero: 'Rosa Quispe',  medioPago: 'Efectivo',  total: 118.00, estado: 'Aceptado' },
    { hora: '08:35', comprobante: 'Boleta',  serie: 'B001', numero: '000232', tienda: 'Mass Huacho Centro', cajero: 'Rosa Quispe',  medioPago: 'Yape/Plin', total: 45.90,  estado: 'Aceptado' },
    { hora: '09:02', comprobante: 'Boleta',  serie: 'B001', numero: '000233', tienda: 'Mass Huacho Centro', cajero: 'Luis Ramos',   medioPago: 'Tarjeta',   total: 236.50, estado: 'Aceptado' },
    { hora: '09:47', comprobante: 'Factura', serie: 'F001', numero: '000045', tienda: 'Mass Huacho Centro', cajero: 'Luis Ramos',   medioPago: 'Tarjeta',   total: 1180.00,estado: 'Aceptado' },
    { hora: '10:15', comprobante: 'Boleta',  serie: 'B001', numero: '000234', tienda: 'Mass Huacho Centro', cajero: 'Rosa Quispe',  medioPago: 'Efectivo',  total: 12.80,  estado: 'Aceptado' },
    { hora: '10:58', comprobante: 'Boleta',  serie: 'B001', numero: '000235', tienda: 'Mass Huacho Centro', cajero: 'Luis Ramos',   medioPago: 'Yape/Plin', total: 67.30,  estado: 'Anulado' },
    { hora: '11:20', comprobante: 'Boleta',  serie: 'B001', numero: '000236', tienda: 'Mass Huacho Centro', cajero: 'Rosa Quispe',  medioPago: 'Efectivo',  total: 89.00,  estado: 'Aceptado' },
    { hora: '11:44', comprobante: 'Boleta',  serie: 'B001', numero: '000237', tienda: 'Mass Huacho Centro', cajero: 'Luis Ramos',   medioPago: 'Tarjeta',   total: 154.20, estado: 'Pendiente SUNAT' },
    { hora: '12:10', comprobante: 'Boleta',  serie: 'B001', numero: '000238', tienda: 'Mass Huacho Centro', cajero: 'Rosa Quispe',  medioPago: 'Yape/Plin', total: 28.50,  estado: 'Pendiente SUNAT' },
    { hora: '12:31', comprobante: 'Boleta',  serie: 'B001', numero: '000239', tienda: 'Mass Huacho Centro', cajero: 'Luis Ramos',   medioPago: 'Efectivo',  total: 73.60,  estado: 'Aceptado' },
  ]);

  // Totales para las tarjetas (no cuentan las anuladas)
  ventasValidas = computed(() => this.ventas().filter((v) => v.estado !== 'Anulado'));

  totalDia = computed(() => this.ventasValidas().reduce((suma, v) => suma + v.total, 0));

  cantidadTickets = computed(() => this.ventasValidas().length);

  ticketPromedio = computed(() =>
    this.cantidadTickets() ? this.totalDia() / this.cantidadTickets() : 0
  );

  pendientes = computed(() => this.ventas().filter((v) => v.estado === 'Pendiente SUNAT').length);
}
