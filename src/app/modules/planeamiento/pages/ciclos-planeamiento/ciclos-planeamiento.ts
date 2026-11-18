import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CicloPlaneamientoService } from '../../../../core/services/planeamiento/ciclo-planeamiento.service';
import {
  CicloPlaneamiento,
  CicloPlaneamientoGuardar,
} from '../../../../core/models/planeamiento/ciclo-planeamiento';

// Ids del enum EstadoCicloPlaneamiento del backend
const ESTADO_DEVUELTO = 7;
const ESTADO_CERRADO = 8;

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

// Avance del ciclo sobre 7 etapas (Devuelto vuelve a la etapa de envío)
const AVANCE_ESTADO: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 6, 8: 7 };
const TOTAL_ETAPAS = 7;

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

  readonly estados = Object.entries(ETIQUETAS_ESTADO).map(([id, etiqueta]) => ({
    id: Number(id),
    etiqueta,
  }));
  readonly filasEsqueleto = [1, 2, 3, 4, 5];
  private readonly tamanoPagina = 8;

  ciclos = signal<CicloPlaneamiento[]>([]);
  cargando = signal<boolean>(true);
  errorMensaje = signal<string | null>(null);

  // Filtros y paginación (en el navegador)
  busqueda = signal<string>('');
  filtroEstado = signal<number>(0); // 0 = todos
  paginaActual = signal<number>(1);

  // Modal
  modalAbierto = signal<boolean>(false);
  cicloSeleccionadoId = signal<number | null>(null);
  errorModal = signal<string | null>(null);
  guardando = signal<boolean>(false);

  resumen = computed(() => {
    const lista = this.ciclos();
    return {
      total: lista.length,
      enCurso: lista.filter((c) => c.habilitado && c.estadoId !== ESTADO_CERRADO).length,
      cerrados: lista.filter((c) => c.estadoId === ESTADO_CERRADO).length,
      devueltos: lista.filter((c) => c.estadoId === ESTADO_DEVUELTO).length,
    };
  });

  ciclosFiltrados = computed(() => {
    const texto = this.normalizar(this.busqueda());
    const estado = this.filtroEstado();

    return this.ciclos().filter((c) => {
      const coincideEstado = estado === 0 || c.estadoId === estado;
      const coincideTexto =
        texto === '' ||
        this.normalizar(`${c.codigo} ${c.descripcion ?? ''} ${c.responsableNombre ?? ''}`).includes(texto);
      return coincideEstado && coincideTexto;
    });
  });

  totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.ciclosFiltrados().length / this.tamanoPagina)),
  );

  ciclosPagina = computed(() => {
    const inicio = (this.paginaActual() - 1) * this.tamanoPagina;
    return this.ciclosFiltrados().slice(inicio, inicio + this.tamanoPagina);
  });

  cicloForm: FormGroup = this.fb.group({
    codigo: ['', [Validators.required, Validators.maxLength(20)]],
    descripcion: ['', [Validators.maxLength(250)]],
    fechaInicio: [this.hoy(), [Validators.required]],
    fechaFin: [''],
    // Provisional: se escribe el Id del usuario responsable.
    responsableUsuarioId: [null as number | null, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void {
    this.cargarCiclos();
  }

  // ---------- Presentación ----------

  etiquetaEstado(ciclo: CicloPlaneamiento): string {
    return ETIQUETAS_ESTADO[ciclo.estadoId] ?? ciclo.estado;
  }

  porcentajeAvance(ciclo: CicloPlaneamiento): number {
    return Math.round(((AVANCE_ESTADO[ciclo.estadoId] ?? 1) / TOTAL_ETAPAS) * 100);
  }

  esDevuelto(ciclo: CicloPlaneamiento): boolean {
    return ciclo.estadoId === ESTADO_DEVUELTO;
  }

  iniciales(nombre: string | null | undefined): string {
    const partes = (nombre ?? '').trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) {
      return '?';
    }
    return partes
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase();
  }

  duracionDias(ciclo: CicloPlaneamiento): number | null {
    if (!ciclo.fechaFin) {
      return null;
    }
    const inicio = new Date(ciclo.fechaInicio).getTime();
    const fin = new Date(ciclo.fechaFin).getTime();
    return Math.round((fin - inicio) / 86400000) + 1;
  }

  // ---------- Filtros y paginación ----------

  alBuscar(valor: string): void {
    this.busqueda.set(valor);
    this.paginaActual.set(1);
  }

  alFiltrarEstado(valor: string): void {
    this.filtroEstado.set(Number(valor));
    this.paginaActual.set(1);
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.filtroEstado.set(0);
    this.paginaActual.set(1);
  }

  irAPagina(pagina: number): void {
    this.paginaActual.set(Math.min(Math.max(1, pagina), this.totalPaginas()));
  }

  // ---------- Datos ----------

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

  // ---------- Modal ----------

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

  // ---------- Auxiliares ----------

  private reiniciarFormulario(): void {
    this.cicloForm.reset({
      codigo: '',
      descripcion: '',
      fechaInicio: this.hoy(),
      fechaFin: '',
      responsableUsuarioId: null,
    });
  }

  private normalizar(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  private hoy(): string {
    const d = new Date();
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mes}-${dia}`;
  }
}
