import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DatasetLogisticoService } from '../../../../core/services/planeamiento/dataset-logistico.service';
import { FeatureDemandaService } from '../../../../core/services/planeamiento/feature-demanda.service';
import {
  DatasetLogistico,
  PaginaResultado,
} from '../../../../core/models/planeamiento/dataset-logistico';
import {
  FeatureDemanda,
  FeatureDemandaResumen,
} from '../../../../core/models/planeamiento/feature-demanda';

@Component({
  selector: 'app-features-demanda',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './features-demanda.html',
  styleUrl: '../../planeamiento-compartido.css',
})
export class FeaturesDemanda implements OnInit {
  private datasetService = inject(DatasetLogisticoService);
  private featureService = inject(FeatureDemandaService);

  private readonly tamano = 50;

  datasets = signal<DatasetLogistico[]>([]);
  datasetId = signal<number>(0);

  resumen = signal<FeatureDemandaResumen | null>(null);
  pagina = signal<PaginaResultado<FeatureDemanda> | null>(null);

  cargando = signal<boolean>(true);
  cargandoDatos = signal<boolean>(false);
  errorMensaje = signal<string | null>(null);

  ngOnInit(): void {
    this.datasetService.getDatasets().subscribe({
      next: (data) => {
        this.datasets.set(data);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al obtener datasets logísticos:', err);
        this.errorMensaje.set('No se pudo conectar con el servidor.');
        this.cargando.set(false);
      },
    });
  }

  alSeleccionarDataset(valor: string): void {
    const id = Number(valor);
    this.datasetId.set(id);
    this.errorMensaje.set(null);
    this.resumen.set(null);
    this.pagina.set(null);

    if (!id) {
      return;
    }

    this.cargarResumen(id);
    this.cargarPagina(1);
  }

  cargarPagina(numeroPagina: number): void {
    const id = this.datasetId();
    if (!id) {
      return;
    }

    this.cargandoDatos.set(true);
    this.featureService.getFeatures(id, numeroPagina, this.tamano).subscribe({
      next: (data) => {
        this.pagina.set(data);
        this.cargandoDatos.set(false);
      },
      error: (err) => {
        console.error('Error al obtener las variables de modelado:', err);
        this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudieron cargar las variables.');
        this.cargandoDatos.set(false);
      },
    });
  }

  porcentajeSinRezago28(): number {
    const r = this.resumen();
    if (!r || r.totalFilas === 0) {
      return 0;
    }
    return (r.filasSinRezago28 / r.totalFilas) * 100;
  }

  totalPaginas(resultado: { total: number; tamanoPagina: number } | null): number {
    if (!resultado || resultado.total === 0) {
      return 1;
    }
    return Math.ceil(resultado.total / resultado.tamanoPagina);
  }

  private cargarResumen(id: number): void {
    this.featureService.getResumen(id).subscribe({
      next: (data) => this.resumen.set(data),
      error: (err) => {
        console.error('Error al obtener el resumen de variables:', err);
        this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudo cargar el resumen.');
      },
    });
  }
}
