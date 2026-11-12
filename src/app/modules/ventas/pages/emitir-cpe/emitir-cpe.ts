import { Component, computed, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';

export type EstadoCpe = 'Aceptado' | 'Pendiente' | 'Rechazado';

export interface Cpe {
  tipo: 'Boleta' | 'Factura';
  serie: string;
  numero: string;
  fecha: string;
  cliente: string;
  total: number;
  estado: EstadoCpe;
  detalle: string; // respuesta SUNAT / motivo
}

@Component({
  selector: 'app-emitir-cpe',
  imports: [DecimalPipe],
  templateUrl: './emitir-cpe.html',
  styleUrl: './emitir-cpe.css',
})
export class EmitirCpe {
  cpes = signal<Cpe[]>([
    { tipo: 'Boleta',  serie: 'B001', numero: '000231', fecha: '01/10/2026 08:12', cliente: 'Clientes varios',        total: 118.00,  estado: 'Aceptado',  detalle: 'La Boleta ha sido aceptada' },
    { tipo: 'Boleta',  serie: 'B001', numero: '000232', fecha: '01/10/2026 08:35', cliente: 'Clientes varios',        total: 45.90,   estado: 'Aceptado',  detalle: 'La Boleta ha sido aceptada' },
    { tipo: 'Boleta',  serie: 'B001', numero: '000233', fecha: '01/10/2026 09:02', cliente: 'DNI 45872136',           total: 236.50,  estado: 'Aceptado',  detalle: 'La Boleta ha sido aceptada' },
    { tipo: 'Factura', serie: 'F001', numero: '000045', fecha: '01/10/2026 09:47', cliente: 'Distribuidora Andina SAC', total: 1180.00, estado: 'Aceptado',  detalle: 'La Factura ha sido aceptada' },
    { tipo: 'Factura', serie: 'F001', numero: '000046', fecha: '01/10/2026 10:30', cliente: 'Comercial Sol EIRL',     total: 590.00,  estado: 'Rechazado', detalle: 'RUC del cliente no válido. Corrija el dato y emita nuevamente.' },
    { tipo: 'Boleta',  serie: 'B001', numero: '000237', fecha: '01/10/2026 11:44', cliente: 'Clientes varios',        total: 154.20,  estado: 'Pendiente', detalle: 'Enviado, esperando respuesta de SUNAT' },
    { tipo: 'Boleta',  serie: 'B001', numero: '000238', fecha: '01/10/2026 12:10', cliente: 'Clientes varios',        total: 28.50,   estado: 'Pendiente', detalle: 'Enviado, esperando respuesta de SUNAT' },
    { tipo: 'Boleta',  serie: 'B001', numero: '000239', fecha: '01/10/2026 12:31', cliente: 'DNI 70123456',           total: 73.60,   estado: 'Aceptado',  detalle: 'La Boleta ha sido aceptada' },
  ]);

  filtro = signal<'Todos' | EstadoCpe>('Todos');
  mensaje = signal('');
  seleccionado = signal<Cpe | null>(null);

  lista = computed(() =>
    this.filtro() === 'Todos' ? this.cpes() : this.cpes().filter((c) => c.estado === this.filtro())
  );

  aceptados = computed(() => this.cpes().filter((c) => c.estado === 'Aceptado').length);
  pendientes = computed(() => this.cpes().filter((c) => c.estado === 'Pendiente').length);
  rechazados = computed(() => this.cpes().filter((c) => c.estado === 'Rechazado').length);

  reenviar(c: Cpe) {
    this.cpes.set(
      this.cpes().map((x) =>
        x === c
          ? { ...x, estado: 'Aceptado' as EstadoCpe, detalle: `La ${x.tipo} ha sido aceptada` }
          : x
      )
    );
    this.mensaje.set(`${c.serie}-${c.numero} reenviado: SUNAT lo aceptó.`);
    this.seleccionado.set(null);
  }

  verMotivo(c: Cpe) {
    this.seleccionado.set(this.seleccionado() === c ? null : c);
  }
}
