import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

export interface LineaGuia {
  descripcion: string;
  unidad: string;
  cantidad: number;
}

@Component({
  selector: 'app-guia-remision',
  imports: [FormsModule, RouterLink],
  templateUrl: './guia-remision.html',
  styleUrl: './guia-remision.css',
})
export class GuiaRemision {
  pedido = 'PR-2026-0021';
  fecha = new Date().toLocaleDateString('es-PE');

  motivos = [
    'Traslado entre establecimientos de la misma empresa',
    'Venta',
    'Compra',
    'Otros',
  ];

  remitente = { razon: 'ERP ONE MASS S.A.C. (demostración)', ruc: '20000000011' };
  partida = 'CEDI Huacho — Av. Industrial 100 (dirección de ejemplo)';
  llegada = 'Mass Barranca — Av. Lima 456 (dirección de ejemplo)';
  bultos = 3;
  pesoTotal = 1760;

  lineas: LineaGuia[] = [
    { descripcion: 'Arroz Costeño 750 g', unidad: 'Saco', cantidad: 40 },
    { descripcion: 'Aceite Primor 1 L', unidad: 'Caja', cantidad: 60 },
    { descripcion: 'Detergente Bolívar 800 g', unidad: 'Caja', cantidad: 20 },
    { descripcion: 'Atún Florida 170 g', unidad: 'Caja', cantidad: 30 },
  ];

  motivo = signal('Traslado entre establecimientos de la misma empresa');
  emitida = signal(false);
  serie = 'T001-00001234';

  emitir() {
    this.emitida.set(true);
  }
}
