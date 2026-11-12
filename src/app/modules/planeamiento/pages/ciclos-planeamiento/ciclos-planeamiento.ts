import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CicloPlaneamientoService } from '../../../../core/services/planeamiento/ciclo-planeamiento.service';
import {
  CicloPlaneamiento,
  CicloPlaneamientoGuardar,
} from '../../../../core/models/planeamiento/ciclo-planeamiento';

// Nombre legible para cada estado (los ids vienen del enum EstadoCicloPlaneamiento del backend)
const ETIQUETAS_ESTADO: Record<number, string> = {
  1: 'Iniciado',
  2: 'Preparación de datos',
  3: 'Modelado',
  4: 'Políticas de stock',
  5: 'Reabastecimiento',
  6: 'Enviado a PO.01',
  7: 'Devuelto para ajuste',
  8: 'Cerrado',
};

@Component({
  selector: 'app-ciclos-planeamiento',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './ciclos-planeamiento.html',
  styleUrl: './ciclos-planeamiento.css',
})
export class CiclosPlaneamiento implements OnInit {
  private cicloService = inject(CicloPlaneamientoService);
  private fb = inject(FormBuilder);

  ciclos = signal<CicloPlaneamiento[]>([]);
  cargando = signal<boolean>(true);
  errorMensaje = signal<string | null>(null);

  modalAbierto = signal<boolean>(false);
  cicloSeleccionadoId = signal<number | null>(null);
  errorModal = signal<string | null>(null);
  guardando = signal<boolean>(false);

  cicloForm: FormGroup = this.fb.group({
    codigo: ['', [Validators.required, Validators.maxLength(20)]],
    descripcion: ['', [Validators.maxLength(250)]],
    fechaInicio: [this.hoy(), [Validators.required]],
    fechaFin: [''],
    // Provisional: no hay login todavía, se escribe el Id del usuario responsable.
    responsableUsuarioId: [null as number | null, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void {
    this.cargarCiclos();
  }

  etiquetaEstado(ciclo: CicloPlaneamiento): string {
    return ETIQUETAS_ESTADO[ciclo.estadoId] ?? ciclo.estado;
  }

  cargarCiclos(): void {
    this.cargando.set(true);
    this.errorMensaje.set(null);

    this.cicloService.getCiclos().subscribe({
      next: (data) => {
        this.ciclos.set(data);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al obtener ciclos de planeamiento:', err);
        this.errorMensaje.set('No se pudo conectar con el servidor.');
        this.cargando.set(false);
      },
    });
  }

  abrirModal(item?: CicloPlaneamiento): void {
    this.errorModal.set(null);

    if (item) {
      this.cicloSeleccionadoId.set(item.id);
      this.cicloForm.patchValue({
        codigo: item.codigo,
        descripcion: item.descripcion ?? '',
        fechaInicio: item.fechaInicio.slice(0, 10),
        fechaFin: item.fechaFin ? item.fechaFin.slice(0, 10) : '',
        responsableUsuarioId: item.responsableUsuarioId,
      });
    } else {
      this.cicloSeleccionadoId.set(null);
      this.reiniciarFormulario();
    }

    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    this.modalAbierto.set(false);
    this.cicloSeleccionadoId.set(null);
    this.errorModal.set(null);
    this.reiniciarFormulario();
  }

  guardarCiclo(): void {
    if (this.cicloForm.invalid) {
      this.cicloForm.markAllAsTouched();
      return;
    }

    const valores = this.cicloForm.value;
    const payload: CicloPlaneamientoGuardar = {
      codigo: String(valores.codigo).trim(),
      descripcion: valores.descripcion ? String(valores.descripcion).trim() : null,
      fechaInicio: valores.fechaInicio,
      fechaFin: valores.fechaFin ? valores.fechaFin : null, // '' -> null
      responsableUsuarioId: Number(valores.responsableUsuarioId),
    };

    const idEnEdicion = this.cicloSeleccionadoId();
    this.guardando.set(true);
    this.errorModal.set(null);

    const peticion = idEnEdicion
      ? this.cicloService.actualizarCiclo(idEnEdicion, payload)
      : this.cicloService.crearCiclo(payload);

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.cerrarModal();
        this.cargarCiclos();
      },
      error: (err) => {
        console.error('Error al guardar el ciclo:', err);
        this.guardando.set(false);
        // El backend responde { mensaje: '...' } en 400, 404 y 409
        this.errorModal.set(
          err?.error?.mensaje ?? 'Ocurrió un error al guardar el ciclo en el servidor.',
        );
      },
    });
  }

  private reiniciarFormulario(): void {
    this.cicloForm.reset({
      codigo: '',
      descripcion: '',
      fechaInicio: this.hoy(),
      fechaFin: '',
      responsableUsuarioId: null,
    });
  }

  private hoy(): string {
    const d = new Date();
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mes}-${dia}`;
  }
}
