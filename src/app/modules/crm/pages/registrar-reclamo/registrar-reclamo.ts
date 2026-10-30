import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';

export interface CompReclamo {
  tipo: string;
  serie: string;
  numero: string;
  fecha: string;
  cliente: string;
  tienda: string;
  total: number;
  productos: string[];
}

@Component({
  selector: 'app-registrar-reclamo',
  imports: [FormsModule, RouterLink, DecimalPipe],
  templateUrl: './registrar-reclamo.html',
  styleUrl: './registrar-reclamo.css',
})
export class RegistrarReclamo {
  motivos = [
    'Producto defectuoso',
    'Producto vencido',
    'Cobro incorrecto',
    'Mala atención',
    'Demora en la atención',
    'Otro',
  ];

  private base: CompReclamo[] = [
    {
      tipo: 'Boleta', serie: 'B001', numero: '000233', fecha: '01/10/2026 09:02',
      cliente: 'DNI 45872136', tienda: 'Mass Huacho Centro', total: 236.5,
      productos: ['Aceite Primor 1 L', 'Gaseosa Inca Kola 1.5 L', 'Detergente Bolívar 800 g'],
    },
    {
      tipo: 'Boleta', serie: 'B001', numero: '000231', fecha: '01/10/2026 08:12',
      cliente: 'Clientes varios', tienda: 'Mass Huacho Centro', total: 118,
      productos: ['Arroz Costeño 750 g', 'Atún Florida 170 g'],
    },
  ];

  // Búsqueda
  serie = signal('B001');
  numero = signal('');
  comprobante = signal<CompReclamo | null>(null);
  errorBusqueda = signal('');

  buscar() {
    const n = this.numero().trim().padStart(6, '0');
    const c = this.base.find((x) => x.serie === this.serie().toUpperCase() && x.numero === n);
    this.comprobante.set(c ?? null);
    this.errorBusqueda.set(c ? '' : 'No se encontró el comprobante. Prueba con B001-000233 o B001-000231.');
    this.registrado.set(false);
  }

  // Formulario
  tipo = signal<'Reclamo' | 'Queja'>('Reclamo');
  motivo = signal('');
  detalle = signal('');

  derivaDevolucion = computed(() => this.motivo() === 'Producto defectuoso' || this.motivo() === 'Producto vencido');

  puedeRegistrar = computed(
    () => this.comprobante() !== null && this.motivo() !== '' && this.detalle().trim().length >= 10
  );

  // Resultado
  registrado = signal(false);
  codigo = 'REC-2026-0001';
  plazo = this.sumarDiasHabiles(new Date(2026, 9, 1), 15);

  registrar() {
    if (this.puedeRegistrar()) this.registrado.set(true);
  }

  nuevo() {
    this.comprobante.set(null);
    this.numero.set('');
    this.motivo.set('');
    this.detalle.set('');
    this.tipo.set('Reclamo');
    this.registrado.set(false);
  }

  // 15 días hábiles (lunes a viernes)
  private sumarDiasHabiles(inicio: Date, dias: number): string {
    const f = new Date(inicio);
    let n = 0;
    while (n < dias) {
      f.setDate(f.getDate() + 1);
      const d = f.getDay();
      if (d !== 0 && d !== 6) n++;
    }
    const dd = String(f.getDate()).padStart(2, '0');
    const mm = String(f.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${f.getFullYear()}`;
  }
}
