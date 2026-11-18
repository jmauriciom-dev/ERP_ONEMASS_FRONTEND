import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatasetLogisticoService } from '../../../../core/services/planeamiento/dataset-logistico.service';
import {
  DatasetLogistico,
  FactStockDiario,
  FactVentaDiaria,
  PaginaResultado,
} from '../../../../core/models/planeamiento/dataset-logistico';

type Pestana = 'ventas' | 'stock';

@Component({
  selector: 'app-dataset-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dataset-detalle.html',
  styleUrl: '../../planeamiento-compartido.css',
})
export class DatasetDetalle implements OnInit {
  private datasetService = inject(DatasetLogisticoService);
  private route = inject(ActivatedRoute);

  private readonly tamano = 50;
  private datasetId = 0;

  dataset = signal<DatasetLogistico | null>(null);
  pestana = signal<Pestana>('ventas');

  ventas = signal<PaginaResultado<FactVentaDiaria> | null>(null);
  stock = signal<PaginaResultado<FactStockDiario> | null>(null);

  cargando = signal<boolean>(true);
  cargandoPagina = signal<boolean>(false);
  errorMensaje = signal<string | null>(null);

  ngOnInit(): void {
    this.datasetId = Number(this.route.snapshot.paramMap.get('id'));

    if (!this.datasetId) {
      this.errorMensaje.set('Dataset no válido.');
      this.cargando.set(false);
      return;
    }

    this.datasetService.getDataset(this.datasetId).subscribe({
      next: (data) => {
        this.dataset.set(data);
        this.cargando.set(false);
        this.cargarVentas(1);
        this.cargarStock(1);
      },
      error: (err) => {
        console.error('Error al obtener el dataset:', err);
        this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudo cargar el dataset.');
        this.cargando.set(false);
      },
    });
  }

  cambiarPestana(pestana: Pestana): void {
    this.pestana.set(pestana);
  }

  cargarVentas(pagina: number): void {
    this.cargandoPagina.set(true);
    this.datasetService.getVentas(this.datasetId, pagina, this.tamano).subscribe({
      next: (data) => {
        this.ventas.set(data);
        this.cargandoPagina.set(false);
      },
      error: (err) => {
        console.error('Error al obtener ventas:', err);
        this.errorMensaje.set('No se pudieron cargar las ventas diarias.');
        this.cargandoPagina.set(false);
      },
    });
  }

  cargarStock(pagina: number): void {
    this.cargandoPagina.set(true);
    this.datasetService.getStock(this.datasetId, pagina, this.tamano).subscribe({
      next: (data) => {
        this.stock.set(data);
        this.cargandoPagina.set(false);
      },
      error: (err) => {
        console.error('Error al obtener stock:', err);
        this.errorMensaje.set('No se pudo cargar el stock diario.');
        this.cargandoPagina.set(false);
      },
    });
  }

  totalPaginas(resultado: { total: number; tamanoPagina: number } | null): number {
    if (!resultado || resultado.total === 0) {
      return 1;
    }
    return Math.ceil(resultado.total / resultado.tamanoPagina);
  }
}
