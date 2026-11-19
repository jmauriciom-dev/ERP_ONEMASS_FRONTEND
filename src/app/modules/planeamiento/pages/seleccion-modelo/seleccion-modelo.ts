import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CicloPlaneamientoService } from '../../../../core/services/planeamiento/ciclo-planeamiento.service';
import { ModeloDemandaService } from '../../../../core/services/planeamiento/modelo-demanda.service';
import { ValidacionModeloService } from '../../../../core/services/planeamiento/validacion-modelo.service';
import { CicloPlaneamiento } from '../../../../core/models/planeamiento/ciclo-planeamiento';
import { ModeloDemanda } from '../../../../core/models/planeamiento/modelo-demanda';
import {
  AprobacionModelo,
  ValidacionModelo,
} from '../../../../core/models/planeamiento/validacion-modelo';

type Accion = 'seleccionar' | 'aprobar' | 'rechazar';

// Ids de los enums del backend
const ENTRENAMIENTO_SATISFACTORIO = 2;
const APROBACION_PROPUESTO = 1;
const APROBACION_APROBADO = 2;
const APROBACION_RECHAZADO = 3;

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

const TITULOS_ACCION: Record<Accion, string> = {
  seleccionar: 'Seleccionar como modelo óptimo',
  aprobar: 'Aprobar modelo óptimo',
  rechazar: 'Rechazar modelo óptimo',
};

@Component({
  selector: 'app-seleccion-modelo',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './seleccion-modelo.html',
  styleUrl: '../../planeamiento-compartido.css',
})
export class SeleccionModelo implements OnInit {
  private cicloService = inject(CicloPlaneamientoService);
  private modeloService = inject(ModeloDemandaService);
  private validacionService = inject(ValidacionModeloService);
  private fb = inject(FormBuilder);

  ciclos = signal<CicloPlaneamiento[]>([]);
  cicloId = signal<number>(0);
  modelos = signal<ModeloDemanda[]>([]);
  modeloSeleccionadoId = signal<number>(0);

  validaciones = signal<ValidacionModelo[]>([]);
  aprobacion = signal<AprobacionModelo | null>(null);

  cargando = signal<boolean>(true);
  cargandoModelos = signal<boolean>(false);
  cargandoDetalle = signal<boolean>(false);
  errorMensaje = signal<string | null>(null);

  // Modal de acción
  accion = signal<Accion | null>(null);
  errorModal = signal<string | null>(null);
  procesando = signal<boolean>(false);

  decisionForm: FormGroup = this.fb.group({
    // Provisional: se escribe el Id del usuario que realiza la acción.
    usuarioId: [null as number | null, [Validators.required, Validators.min(1)]],
    comentario: ['', [Validators.maxLength(500)]],
  });

  modeloSeleccionado = computed(
    () => this.modelos().find((m) => m.id === this.modeloSeleccionadoId()) ?? null,
  );

  // Sugerencia: entre los modelos satisfactorios, el de menor WAPE (desempata el menor MAPE)
  recomendadoId = computed(() => {
    const candidatos = this.modelos().filter(
      (m) =>
        m.estadoEntrenamientoId === ENTRENAMIENTO_SATISFACTORIO &&
        m.estadoAprobacionId !== APROBACION_RECHAZADO &&
        m.wape !== null,
    );

    if (candidatos.length === 0) {
      return 0;
    }

    const mejor = candidatos.reduce((a, b) => {
      const wapeA = a.wape as number;
      const wapeB = b.wape as number;
      if (wapeA !== wapeB) {
        return wapeA < wapeB ? a : b;
      }
      return (a.mape ?? Infinity) <= (b.mape ?? Infinity) ? a : b;
    });

    return mejor.id;
  });

  resumenValidacion = computed(() => {
    const lista = this.validaciones();
    return {
      total: lista.length,
      cumplen: lista.filter((v) => v.cumpleMeta).length,
    };
  });

  tituloAccion = computed(() => {
    const accion = this.accion();
    return accion ? TITULOS_ACCION[accion] : '';
  });

  ngOnInit(): void {
    this.cicloService.getCiclos().subscribe({
      next: (data) => {
        this.ciclos.set(data.filter((c) => c.habilitado));
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al obtener ciclos:', err);
        this.errorMensaje.set('No se pudo conectar con el servidor.');
        this.cargando.set(false);
      },
    });
  }

  // ---------- Presentación ----------

  etiquetaEntrenamiento(modelo: ModeloDemanda): string {
    return ETIQUETAS_ENTRENAMIENTO[modelo.estadoEntrenamientoId] ?? modelo.estadoEntrenamiento;
  }

  claseEntrenamiento(modelo: ModeloDemanda): string {
    if (modelo.estadoEntrenamientoId === ENTRENAMIENTO_SATISFACTORIO) {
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
    if (modelo.estadoAprobacionId === APROBACION_APROBADO) {
      return 'badge-activo';
    }
    if (modelo.estadoAprobacionId === APROBACION_RECHAZADO) {
      return 'badge-inactivo';
    }
    return 'badge-pendiente';
  }

  // ---------- Qué acciones corresponden a cada modelo ----------

  puedeSeleccionar(modelo: ModeloDemanda): boolean {
    return (
      modelo.habilitado &&
      modelo.estadoEntrenamientoId === ENTRENAMIENTO_SATISFACTORIO &&
      modelo.estadoAprobacionId === APROBACION_PROPUESTO &&
      !modelo.esModeloOptimo
    );
  }

  puedeDecidir(modelo: ModeloDemanda): boolean {
    return (
      modelo.habilitado &&
      modelo.esModeloOptimo &&
      modelo.estadoAprobacionId === APROBACION_PROPUESTO
    );
  }

  // ---------- Datos ----------

  alSeleccionarCiclo(valor: string): void {
    const id = Number(valor);
    this.cicloId.set(id);
    this.errorMensaje.set(null);
    this.modelos.set([]);
    this.limpiarDetalle();

    if (id) {
      this.cargarModelos();
    }
  }

  verValidacion(modelo: ModeloDemanda): void {
    this.modeloSeleccionadoId.set(modelo.id);
    this.cargarDetalle(modelo.id);
  }

  private cargarModelos(): void {
    const id = this.cicloId();
    this.cargandoModelos.set(true);

    this.modeloService.getModelos(id).subscribe({
      next: (data) => {
        this.modelos.set(data);
        this.cargandoModelos.set(false);
      },
      error: (err) => {
        console.error('Error al obtener modelos del ciclo:', err);
        this.errorMensaje.set('No se pudieron cargar los modelos del ciclo.');
        this.cargandoModelos.set(false);
      },
    });
  }

  private cargarDetalle(modeloId: number): void {
    this.cargandoDetalle.set(true);
    this.validaciones.set([]);
    this.aprobacion.set(null);

    this.validacionService.getValidaciones(modeloId).subscribe({
      next: (data) => {
        this.validaciones.set(data);
        this.cargandoDetalle.set(false);
      },
      error: (err) => {
        console.error('Error al obtener validaciones:', err);
        this.errorMensaje.set('No se pudieron cargar las validaciones del modelo.');
        this.cargandoDetalle.set(false);
      },
    });

    this.validacionService.getAprobacion(modeloId).subscribe({
      next: (data) => this.aprobacion.set(data),
      error: (err) => console.error('Error al obtener la aprobación:', err),
    });
  }

  private limpiarDetalle(): void {
    this.modeloSeleccionadoId.set(0);
    this.validaciones.set([]);
    this.aprobacion.set(null);
  }

  // ---------- Modal de acción ----------

  abrirAccion(accion: Accion): void {
    this.accion.set(accion);
    this.errorModal.set(null);
    this.decisionForm.reset({ usuarioId: null, comentario: '' });
  }

  cerrarAccion(): void {
    this.accion.set(null);
    this.errorModal.set(null);
  }

  confirmarAccion(): void {
    const accion = this.accion();
    const modelo = this.modeloSeleccionado();

    if (!accion || !modelo) {
      return;
    }

    if (this.decisionForm.invalid) {
      this.decisionForm.markAllAsTouched();
      return;
    }

    const usuarioId = Number(this.decisionForm.value.usuarioId);
    const comentario = String(this.decisionForm.value.comentario ?? '').trim();

    if (accion === 'rechazar' && comentario === '') {
      this.errorModal.set('Para rechazar un modelo debe indicar el motivo.');
      return;
    }

    this.procesando.set(true);
    this.errorModal.set(null);

    const peticion =
      accion === 'seleccionar'
        ? this.validacionService.seleccionar(modelo.id, { usuarioId })
        : accion === 'aprobar'
          ? this.validacionService.aprobar(modelo.id, {
              usuarioId,
              comentario: comentario === '' ? null : comentario,
            })
          : this.validacionService.rechazar(modelo.id, { usuarioId, comentario });

    peticion.subscribe({
      next: () => {
        this.procesando.set(false);
        this.cerrarAccion();
        this.cargarModelos();
        this.cargarDetalle(modelo.id);
      },
      error: (err) => {
        console.error('Error al ejecutar la acción sobre el modelo:', err);
        this.procesando.set(false);
        // El backend responde { mensaje: '...' } en 400 y 404
        this.errorModal.set(
          err?.error?.mensaje ?? 'Ocurrió un error al procesar la acción en el servidor.',
        );
      },
    });
  }
}
