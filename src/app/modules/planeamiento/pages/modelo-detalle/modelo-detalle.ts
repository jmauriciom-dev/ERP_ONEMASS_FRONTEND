import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ModeloDemandaService } from '../../../../core/services/planeamiento/modelo-demanda.service';
import {
  ModeloDemanda,
  PronosticoDemanda,
} from '../../../../core/models/planeamiento/modelo-demanda';
import { PaginaResultado } from '../../../../core/models/planeamiento/dataset-logistico';

const ETIQUETAS_ENTRENAMIENTO: Record<number, string> = {
  1: 'Entrenando',
  2: 'Satisfactorio',
  3: 'En reajuste',
  4: 'Fallido',
};

const ETIQUETAS_APROBACION: Record<number, string> = {
  1: 'Propuesto',
  2: 'Aprobado',
  3: 'Rechazado',
};

@Component({
  selector: 'app-modelo-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './modelo-detalle.html',
  styleUrl: '../../planeamiento-compartido.css',
})
export class ModeloDetalle implements OnInit {
  private modeloService = inject(ModeloDemandaService);
  private route = inject(ActivatedRoute);

  private readonly tamano = 50;
  private modeloId = 0;

  modelo = signal<ModeloDemanda | null>(null);
  pronosticos = signal<PaginaResultado<PronosticoDemanda> | null>(null);

  cargando = signal<boolean>(true);
  cargandoPagina = signal<boolean>(false);
  errorMensaje = signal<string | null>(null);

  ngOnInit(): void {
    this.modeloId = Number(this.route.snapshot.paramMap.get('id'));

    if (!this.modeloId) {
      this.errorMensaje.set('Modelo no válido.');
      this.cargando.set(false);
      return;
    }

    this.modeloService.getModelo(this.modeloId).subscribe({
      next: (data) => {
        this.modelo.set(data);
        this.cargando.set(false);
        this.cargarPronosticos(1);
      },
      error: (err) => {
        console.error('Error al obtener el modelo:', err);
        this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudo cargar el modelo.');
        this.cargando.set(false);
      },
    });
  }

  cargarPronosticos(pagina: number): void {
    this.cargandoPagina.set(true);
    this.modeloService.getPronosticos(this.modeloId, pagina, this.tamano).subscribe({
      next: (data) => {
        this.pronosticos.set(data);
        this.cargandoPagina.set(false);
      },
      error: (err) => {
        console.error('Error al obtener los pronósticos:', err);
        this.errorMensaje.set('No se pudieron cargar los pronósticos.');
        this.cargandoPagina.set(false);
      },
    });
  }

  etiquetaEntrenamiento(modelo: ModeloDemanda): string {
    return ETIQUETAS_ENTRENAMIENTO[modelo.estadoEntrenamientoId] ?? modelo.estadoEntrenamiento;
  }

  etiquetaAprobacion(modelo: ModeloDemanda): string {
    return ETIQUETAS_APROBACION[modelo.estadoAprobacionId] ?? modelo.estadoAprobacion;
  }

  // Hiperparámetros con sangría para leerlos mejor; si no es JSON válido, se muestra tal cual
  hiperparametrosFormateados(modelo: ModeloDemanda): string {
    try {
      return JSON.stringify(JSON.parse(modelo.hiperparametrosJson), null, 2);
    } catch {
      return modelo.hiperparametrosJson;
    }
  }

  totalPaginas(resultado: { total: number; tamanoPagina: number } | null): number {
    if (!resultado || resultado.total === 0) {
      return 1;
    }
    return Math.ceil(resultado.total / resultado.tamanoPagina);
  }
}
