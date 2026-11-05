import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface LineaValidar {
  codigo: string;
  descripcion: string;
  unidad: string;
  solicitado: number;
}

export interface PedidoValidar {
  codigo: string;
  tienda: string;
  lineas: LineaValidar[];
}

@Component({
  selector: 'app-validacion-stock',
  imports: [RouterLink],
  templateUrl: './validacion-stock.html',
  styleUrl: './validacion-stock.css',
})
export class ValidacionStock {
  pedidos: PedidoValidar[] = [
    {
      codigo: 'PR-2026-0024', tienda: 'Mass Supe',
      lineas: [
        { codigo: 'MAT-001', descripcion: 'Aceite Primor 1 L', unidad: 'Caja', solicitado: 60 },
        { codigo: 'MAT-002', descripcion: 'Arroz Costeño 750 g', unidad: 'Saco', solicitado: 40 },
        { codigo: 'MAT-003', descripcion: 'Atún Florida 170 g', unidad: 'Caja', solicitado: 30 },
        { codigo: 'MAT-004', descripcion: 'Detergente Bolívar 800 g', unidad: 'Caja', solicitado: 20 },
      ],
    },
    {
      codigo: 'PR-2026-0025', tienda: 'Mass Huacho Centro',
      lineas: [
        { codigo: 'MAT-001', descripcion: 'Aceite Primor 1 L', unidad: 'Caja', solicitado: 500 },
        { codigo: 'MAT-004', descripcion: 'Detergente Bolívar 800 g', unidad: 'Caja', solicitado: 50 },
      ],
    },
  ];

  // Saldo disponible según el Kardex del módulo Inventario (solo consulta)
  private kardex: Record<string, number> = { 'MAT-001': 400, 'MAT-002': 250, 'MAT-003': 120, 'MAT-004': 80 };

  codigoSel = signal('');
  confirmados = signal<string[]>([]);

  sel = computed(() => this.pedidos.find((p) => p.codigo === this.codigoSel()) ?? null);

  filas = computed(() => {
    const p = this.sel();
    if (!p) return [];
    return p.lineas.map((l) => {
      const disponible = this.kardex[l.codigo] ?? 0;
      return { ...l, disponible, faltante: Math.max(0, l.solicitado - disponible), ok: disponible >= l.solicitado };
    });
  });

  hayStock = computed(() => this.filas().length > 0 && this.filas().every((f) => f.ok));
  confirmado = computed(() => this.confirmados().includes(this.codigoSel()));

  seleccionar(codigo: string) {
    this.codigoSel.set(codigo);
  }

  confirmar() {
    const c = this.codigoSel();
    if (c && this.hayStock()) this.confirmados.update((l) => [...l, c]);
  }
}
