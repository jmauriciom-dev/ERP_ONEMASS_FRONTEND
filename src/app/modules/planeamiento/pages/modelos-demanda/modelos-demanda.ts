import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ModeloDemandaService } from '../../../../core/services/planeamiento/modelo-demanda.service';
import { CicloPlaneamientoService } from '../../../../core/services/planeamiento/ciclo-planeamiento.service';
import { DatasetLogisticoService } from '../../../../core/services/planeamiento/dataset-logistico.service';
import {
  AlgoritmoOpcion,
  ModeloDemanda,
  ModeloDemandaGuardar,
} from '../../../../core/models/planeamiento/modelo-demanda';
import { CicloPlaneamiento } from '../../../../core/models/planeamiento/ciclo-planeamiento';
import { DatasetLogistico } from '../../../../core/models/planeamiento/dataset-logistico';

// Ids de los enums EstadoEntrenamientoModelo y EstadoAprobacionModelo del backend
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
  selector: 'app-modelos-demanda',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './modelos-demanda.html',
  styleUrl: '../../planeamiento-compartido.css',
})
export class ModelosDemanda implements OnInit {
  private modeloService = inject(ModeloDemandaService);
  private cicloService = inject(CicloPlaneamientoService);
  private datasetService = inject(DatasetLogisticoService);
  private fb = inject(FormBuilder);

  modelos = signal<ModeloDemanda[]>([]);
  ciclos = signal<CicloPlaneamiento[]>([]);
  datasetsCiclo = signal<DatasetLogistico[]>([]);
  algoritmos = signal<AlgoritmoOpcion[]>([]);

  cargando = signal<boolean>(true);
  errorMensaje = signal<string | null>(null);

  modalAbierto = signal<boolean>(false);
  errorModal = signal<string | null>(null);
  guardando = signal<boolean>(false);

  modeloForm: FormGroup = this.fb.group({
    cicloPlaneamientoId: [null as number | null, [Validators.required, Validators.min(1)]],
    // Se habilita al elegir un ciclo
    datasetLogisticoId: [
      { value: null as number | null, disabled: true },
      [Validators.required, Validators.min(1)],
    ],
    algoritmoId: [null as number | null, [Validators.required, Validators.min(1)]],
    versionModelo: ['', [Validators.required, Validators.maxLength(50)]],
    hiperparametrosJson: ['{}'],
    entrenamientoDesde: ['', [Validators.required]],
    entrenamientoHasta: ['', [Validators.required]],
    validacionDesde: ['', [Validators.required]],
    validacionHasta: ['', [Validators.required]],
  });

  ngOnInit(): void {
    this.cargarModelos();
    this.cargarCatalogos();

    // Al elegir un ciclo, se cargan los datasets de ese ciclo
    this.modeloForm.get('cicloPlaneamientoId')?.valueChanges.subscribe((cicloId) => {
      this.alCambiarCiclo(cicloId);
    });
  }

  // ---------- Presentación ----------

  etiquetaEntrenamiento(modelo: ModeloDemanda): string {
    return ETIQUETAS_ENTRENAMIENTO[modelo.estadoEntrenamientoId] ?? modelo.estadoEntrenamiento;
  }

  claseEntrenamiento(modelo: ModeloDemanda): string {
    if (modelo.estadoEntrenamientoId === 2) {
      return 'badge-activo';
    }
    if (modelo.estadoEntrenamientoId === 4) {
      return 'badge-inactivo';
    }
    return 'badge-pendiente';
  }

  etiquetaAprobacion(modelo: ModeloDemanda): string {
    return ETIQUETAS_APROBACION[modelo.estadoAprobacionId] ?? modelo.estadoAprobacion;
  }

  claseAprobacion(modelo: ModeloDemanda): string {
    if (modelo.estadoAprobacionId === 2) {
      return 'badge-activo';
    }
    if (modelo.estadoAprobacionId === 3) {
      return 'badge-inactivo';
    }
    return 'badge-pendiente';
  }

  // ---------- Datos ----------

  cargarModelos(): void {
    this.cargando.set(true);
    this.errorMensaje.set(null);

    this.modeloService.getModelos().subscribe({
      next: (data) => {
        this.modelos.set(data);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al obtener modelos de demanda:', err);
        this.errorMensaje.set('No se pudo conectar con el servidor.');
        this.cargando.set(false);
      },
    });
  }

  // Ciclos y algoritmos alimentan los desplegables del formulario
  private cargarCatalogos(): void {
    this.cicloService.getCiclos().subscribe({
      next: (data) => this.ciclos.set(data.filter((c) => c.habilitado)),
      error: (err) => console.error('Error al obtener ciclos:', err),
    });

    this.modeloService.getAlgoritmos().subscribe({
      next: (data) => this.algoritmos.set(data),
      error: (err) => console.error('Error al obtener algoritmos:', err),
    });
  }

  private alCambiarCiclo(cicloId: number | null): void {
    const controlDataset = this.modeloForm.get('datasetLogisticoId');
    controlDataset?.reset(null);
    this.datasetsCiclo.set([]);

    if (!cicloId) {
      controlDataset?.disable();
      return;
    }

    controlDataset?.enable();
    this.datasetService.getDatasets(Number(cicloId)).subscribe({
      next: (data) => this.datasetsCiclo.set(data),
      error: (err) => console.error('Error al obtener datasets del ciclo:', err),
    });
  }

  // ---------- Modal ----------

  abrirModal(): void {
    this.errorModal.set(null);
    this.reiniciarFormulario();
    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    this.modalAbierto.set(false);
    this.errorModal.set(null);
    this.reiniciarFormulario();
  }

  guardarModelo(): void {
    if (this.modeloForm.invalid) {
      this.modeloForm.markAllAsTouched();
      return;
    }

    // getRawValue incluye el dataset aunque el control esté deshabilitado
    const valores = this.modeloForm.getRawValue();
    const textoJson = String(valores.hiperparametrosJson ?? '').trim();

    if (textoJson !== '') {
      try {
        JSON.parse(textoJson);
      } catch {
        this.errorModal.set('Los hiperparámetros deben ser un JSON válido. Ejemplo: {"max_depth": 6}');
        return;
      }
    }

    const payload: ModeloDemandaGuardar = {
      cicloPlaneamientoId: Number(valores.cicloPlaneamientoId),
      datasetLogisticoId: Number(valores.datasetLogisticoId),
      algoritmoId: Number(valores.algoritmoId),
      versionModelo: String(valores.versionModelo).trim(),
      hiperparametrosJson: textoJson === '' ? null : textoJson,
      entrenamientoDesde: valores.entrenamientoDesde,
      entrenamientoHasta: valores.entrenamientoHasta,
      validacionDesde: valores.validacionDesde,
      validacionHasta: valores.validacionHasta,
    };

    this.guardando.set(true);
    this.errorModal.set(null);

    this.modeloService.crearModelo(payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.cerrarModal();
        this.cargarModelos();
      },
      error: (err) => {
        console.error('Error al registrar el modelo:', err);
        this.guardando.set(false);
        // El backend responde { mensaje: '...' } en 400
        this.errorModal.set(
          err?.error?.mensaje ?? 'Ocurrió un error al registrar el modelo en el servidor.',
        );
      },
    });
  }

  private reiniciarFormulario(): void {
    this.modeloForm.reset({
      cicloPlaneamientoId: null,
      datasetLogisticoId: null,
      algoritmoId: null,
      versionModelo: '',
      hiperparametrosJson: '{}',
      entrenamientoDesde: '',
      entrenamientoHasta: '',
      validacionDesde: '',
      validacionHasta: '',
    });
  }
}
