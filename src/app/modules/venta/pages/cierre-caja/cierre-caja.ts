import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';

export interface MedioEsperado {
  medio: 'Efectivo' | 'Tarjeta' | 'Yape/Plin';
  tickets: number;
  monto: number;
}

@Component({
  selector: 'app-cierre-caja',
  imports: [FormsModule, DecimalPipe],
  templateUrl: './cierre-caja.html',
  styleUrl: './cierre-caja.css',
})
export class CierreCaja {
  // Datos de la caja (de prueba)
  tienda = 'Mass Huacho Centro';
  caja = 'Caja 01';
  cajero = 'Rosa Quispe';
  fecha = '01/10/2026';
  fondoInicial = 200.0; // sencillo con el que se abrió la caja

  // Lo que el sistema registró en el día
  esperado: MedioEsperado[] = [
    { medio: 'Efectivo',  tickets: 14, monto: 1250.40 },
    { medio: 'Tarjeta',   tickets: 9,  monto: 1840.90 },
    { medio: 'Yape/Plin', tickets: 11, monto: 686.20 },
  ];

  totalVentas = this.esperado.reduce((s, m) => s + m.monto, 0);
  efectivoVentas = this.esperado.find((m) => m.medio === 'Efectivo')!.monto;

  // Efectivo que debería haber físicamente = fondo inicial + ventas en efectivo
  efectivoEsperado = this.fondoInicial + this.efectivoVentas;

  // Lo que el cajero cuenta
  efectivoContado = signal<number | null>(null);
  cerrada = signal(false);

  diferencia = computed(() => {
    const c = this.efectivoContado();
    return c === null ? 0 : c - this.efectivoEsperado;
  });

  estado = computed(() => {
    if (this.efectivoContado() === null) return 'vacio';
    const d = Math.round(this.diferencia() * 100) / 100;
    if (d === 0) return 'cuadra';
    return d > 0 ? 'sobrante' : 'faltante';
  });

  cerrarCaja() {
    if (this.efectivoContado() !== null) {
      this.cerrada.set(true);
    }
  }

  reabrir() {
    this.cerrada.set(false);
    this.efectivoContado.set(null);
  }
}
