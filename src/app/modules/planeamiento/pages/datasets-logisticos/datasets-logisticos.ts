import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DatasetLogisticoService } from '../../../../core/services/planeamiento/dataset-logistico.service';
import { CicloPlaneamientoService } from '../../../../core/services/planeamiento/ciclo-planeamiento.service';
import {
  CategoriaAlcance,
  DatasetLogistico,
  DatasetLogisticoGuardar,
} from '../../../../core/models/planeamiento/dataset-logistico';
import { CicloPlaneamiento } from '../../../../core/models/planeamiento/ciclo-planeamiento';

// Ids del enum EstadoDatasetLogistico del backend
const ESTADO_BORRADOR = 1;
const ESTADO_CONSOLIDADO = 2;
const ESTADO_CON_INCONSISTENCIAS = 3;
const ESTADO_PUBLICADO = 4;

const ETIQUETAS_ESTADO: Record<number, string> = {
  [ESTADO_BORRADOR]: 'Borrador',
  [ESTADO_CONSOLIDADO]: 'Consolidado',
  [ESTADO_CON_INCONSISTENCIAS]: 'Con inconsistencias',
  [ESTADO_PUBLICADO]: 'Publicado',
};

@Component({
  selector: 'app-datasets-logisticos',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './datasets-logisticos.html',
  styleUrl: '../../planeamiento-compartido.css',
})
export class DatasetsLogisticos implements OnInit {
  private datasetService = inject(DatasetLogisticoService);
  private cicloService = inject(CicloPlaneamientoService);
  private fb = inject(FormBuilder);

  datasets = signal<DatasetLogistico[]>([]);
  ciclos = signal<CicloPlaneamiento[]>([]);
  categorias = signal<CategoriaAlcance[]>([]);

  cargando = signal<boolean>(true);
  errorMensaje = signal<string | null>(null);

  modalAbierto = signal<boolean>(false);
  datasetSeleccionadoId = signal<number | null>(null);
  errorModal = signal<string | null>(null);
  guardando = signal<boolean>(false);

  datasetForm: FormGroup = this.fb.group({
    cicloPlaneamientoId: [null as number | null, [Validators.required, Validators.min(1)]],
    ventanaDesde: ['', [Validators.required]],
    ventanaHasta: ['', [Validators.required]],
    alcanceCategoriaProductoId: [''], // '' = todos los productos
  });

  ngOnInit(): void {
    this.cargarDatasets();
    this.cargarCatalogos();
  }

  etiquetaEstado(dataset: DatasetLogistico): string {
    return ETIQUETAS_ESTADO[dataset.estadoId] ?? dataset.estado;
  }

  claseEstado(dataset: DatasetLogistico): string {
    if (dataset.estadoId === ESTADO_PUBLICADO) {
      return 'badge-activo';
    }
    if (dataset.estadoId === ESTADO_CON_INCONSISTENCIAS) {
      return 'badge-inactivo';
    }
    return 'badge-pendiente';
  }

  esEditable(dataset: DatasetLogistico): boolean {
    return dataset.estadoId === ESTADO_BORRADOR;
  }

  cargarDatasets(): void {
    this.cargando.set(true);
    this.errorMensaje.set(null);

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

  // Ciclos y categorías alimentan los desplegables del formulario
  private cargarCatalogos(): void {
    this.cicloService.getCiclos().subscribe({
      next: (data) => this.ciclos.set(data.filter((c) => c.habilitado)),
      error: (err) => console.error('Error al obtener ciclos:', err),
    });

    this.datasetService.getCategorias().subscribe({
      next: (data) => this.categorias.set(data),
      error: (err) => console.error('Error al obtener categorías:', err),
    });
  }

  abrirModal(item?: DatasetLogistico): void {
    this.errorModal.set(null);

    if (item) {
      this.datasetSeleccionadoId.set(item.id);
      this.datasetForm.patchValue({
        cicloPlaneamientoId: item.cicloPlaneamientoId,
        ventanaDesde: item.ventanaDesde.slice(0, 10),
        ventanaHasta: item.ventanaHasta.slice(0, 10),
        alcanceCategoriaProductoId: item.alcanceCategoriaProductoId ?? '',
      });
      // El ciclo de un dataset no se puede cambiar
      this.datasetForm.get('cicloPlaneamientoId')?.disable();
    } else {
      this.datasetSeleccionadoId.set(null);
      this.reiniciarFormulario();
    }

    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    this.modalAbierto.set(false);
    this.datasetSeleccionadoId.set(null);
    this.errorModal.set(null);
    this.reiniciarFormulario();
  }

  guardarDataset(): void {
    if (this.datasetForm.invalid) {
      this.datasetForm.markAllAsTouched();
      return;
    }

    // getRawValue incluye el ciclo aunque esté deshabilitado (modo edición)
    const valores = this.datasetForm.getRawValue();
    const payload: DatasetLogisticoGuardar = {
      cicloPlaneamientoId: Number(valores.cicloPlaneamientoId),
      ventanaDesde: valores.ventanaDesde,
      ventanaHasta: valores.ventanaHasta,
      alcanceCategoriaProductoId: valores.alcanceCategoriaProductoId
        ? Number(valores.alcanceCategoriaProductoId)
        : null, // '' -> null (todos los productos)
    };

    const idEnEdicion = this.datasetSeleccionadoId();
    this.guardando.set(true);
    this.errorModal.set(null);

    const peticion = idEnEdicion
      ? this.datasetService.actualizarDataset(idEnEdicion, payload)
      : this.datasetService.crearDataset(payload);

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.cerrarModal();
        this.cargarDatasets();
      },
      error: (err) => {
        console.error('Error al guardar el dataset:', err);
        this.guardando.set(false);
        // El backend responde { mensaje: '...' } en 400 y 404
        this.errorModal.set(
          err?.error?.mensaje ?? 'Ocurrió un error al guardar el dataset en el servidor.',
        );
      },
    });
  }

  private reiniciarFormulario(): void {
    this.datasetForm.get('cicloPlaneamientoId')?.enable();
    this.datasetForm.reset({
      cicloPlaneamientoId: null,
      ventanaDesde: '',
      ventanaHasta: '',
      alcanceCategoriaProductoId: '',
    });
  }
}
