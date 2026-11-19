import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CicloPlaneamientoService } from '../../../../core/services/planeamiento/ciclo-planeamiento.service';
import { NecesidadReposicionService } from '../../../../core/services/planeamiento/necesidad-reposicion.service';
import { CicloPlaneamiento } from '../../../../core/models/planeamiento/ciclo-planeamiento';
import { PaginaResultado } from '../../../../core/models/planeamiento/dataset-logistico';
import {
  AlmacenNecesidad,
  NecesidadReposicion,
  NecesidadReposicionResumen,
} from '../../../../core/models/planeamiento/necesidad-reposicion';

@Component({
  selector: 'app-necesidades-reposicion',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './necesidades-reposicion.html',
  styleUrl: '../../planeamiento-compartido.css',
})
export class NecesidadesReposicion implements OnInit {
  private cicloService = inject(CicloPlaneamientoService);
  private necesidadService = inject(NecesidadReposicionService);
  private fb = inject(FormBuilder);

  private readonly tamano = 50;

  ciclos = signal<CicloPlaneamiento[]>([]);
  cicloId = signal<number>(0);
  almacenes = signal<AlmacenNecesidad[]>([]);

  resumen = signal<NecesidadReposicionResumen | null>(null);
  pagina = signal<PaginaResultado<NecesidadReposicion> | null>(null);

  // Filtros de la tabla (0 = todos)
  filtroAlmacen = signal<number>(0);
  filtroClase = signal<number>(0);
  soloRequiere = signal<boolean>(false);

  cargando = signal<boolean>(true);
  cargandoDatos = signal<boolean>(false);
  calculando = signal<boolean>(false);
  errorMensaje = signal<string | null>(null);
  mensajeExito = signal<string | null>(null);

  parametrosForm: FormGroup = this.fb.group({
    horizonteDias: [14, [Validators.required, Validators.min(1), Validators.max(90)]],
    incluirOrdenesCompra: [true],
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

  alSeleccionarCiclo(valor: string): void {
    const id = Number(valor);
    this.cicloId.set(id);
    this.errorMensaje.set(null);
    this.mensajeExito.set(null);
    this.resumen.set(null);
    this.pagina.set(null);
    this.almacenes.set([]);
    this.filtroAlmacen.set(0);
    this.filtroClase.set(0);
    this.soloRequiere.set(false);

    if (!id) {
      return;
    }

    this.cargarResumen();
    this.cargarAlmacenes();
    this.cargarPagina(1);
  }

  alFiltrarAlmacen(valor: string): void {
    this.filtroAlmacen.set(Number(valor));
    this.cargarPagina(1);
  }

  alFiltrarClase(valor: string): void {
    this.filtroClase.set(Number(valor));
    this.cargarPagina(1);
  }

  alCambiarSoloRequiere(activo: boolean): void {
    this.soloRequiere.set(activo);
    this.cargarPagina(1);
  }

  calcular(): void {
    const id = this.cicloId();

    if (!id) {
      return;
    }

    if (this.parametrosForm.invalid) {
      this.parametrosForm.markAllAsTouched();
      return;
    }

    const valores = this.parametrosForm.value;

    this.calculando.set(true);
    this.errorMensaje.set(null);
    this.mensajeExito.set(null);

    this.necesidadService
      .calcular({
        cicloPlaneamientoId: id,
        horizonteDias: Number(valores.horizonteDias),
        incluirOrdenesCompra: !!valores.incluirOrdenesCompra,
      })
      .subscribe({
        next: (resumen) => {
          this.resumen.set(resumen);
          this.mensajeExito.set('Necesidades de reposición calculadas correctamente.');
          this.calculando.set(false);
          this.filtroAlmacen.set(0);
          this.filtroClase.set(0);
          this.soloRequiere.set(false);
          this.cargarAlmacenes();
          this.cargarPagina(1);
        },
        error: (err) => {
          console.error('Error al calcular las necesidades:', err);
          // El backend responde { mensaje: '...' } en 400
          this.errorMensaje.set(
            err?.error?.mensaje ?? 'Ocurrió un error al calcular las necesidades.',
          );
          this.calculando.set(false);
        },
      });
  }

  cargarPagina(numeroPagina: number): void {
    const id = this.cicloId();

    if (!id) {
      return;
    }

    this.cargandoDatos.set(true);

    this.necesidadService
      .getNecesidades(
        id,
        numeroPagina,
        this.tamano,
        this.filtroAlmacen() || undefined,
        this.filtroClase() || undefined,
        this.soloRequiere() || undefined,
      )
      .subscribe({
        next: (data) => {
          this.pagina.set(data);
          this.cargandoDatos.set(false);
        },
        error: (err) => {
          console.error('Error al obtener las necesidades:', err);
          this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudieron cargar las necesidades.');
          this.cargandoDatos.set(false);
        },
      });
  }

  claseBadge(claseId: number): string {
    if (claseId === 1) {
      return 'badge-activo';
    }
    if (claseId === 2) {
      return 'badge-pendiente';
    }
    return 'badge-inactivo';
  }

  totalPaginas(resultado: { total: number; tamanoPagina: number } | null): number {
    if (!resultado || resultado.total === 0) {
      return 1;
    }
    return Math.ceil(resultado.total / resultado.tamanoPagina);
  }

  private cargarResumen(): void {
    this.necesidadService.getResumen(this.cicloId()).subscribe({
      next: (data) => this.resumen.set(data),
      error: (err) => {
        console.error('Error al obtener el resumen de necesidades:', err);
        this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudo cargar el resumen.');
      },
    });
  }

  private cargarAlmacenes(): void {
    this.necesidadService.getAlmacenes(this.cicloId()).subscribe({
      next: (data) => this.almacenes.set(data),
      error: (err) => console.error('Error al obtener los almacenes:', err),
    });
  }
}
