import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CicloPlaneamientoService } from '../../../../core/services/planeamiento/ciclo-planeamiento.service';
import { ClasificacionAbcService } from '../../../../core/services/planeamiento/clasificacion-abc.service';
import { CicloPlaneamiento } from '../../../../core/models/planeamiento/ciclo-planeamiento';
import { PaginaResultado } from '../../../../core/models/planeamiento/dataset-logistico';
import {
  ClasificacionAbc,
  ClasificacionAbcResumen,
  CriterioAbcOpcion,
} from '../../../../core/models/planeamiento/clasificacion-abc';

@Component({
  selector: 'app-clasificacion-abc',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './clasificacion-abc.html',
  styleUrl: '../../planeamiento-compartido.css',
})
export class ClasificacionAbcPagina implements OnInit {
  private cicloService = inject(CicloPlaneamientoService);
  private abcService = inject(ClasificacionAbcService);
  private fb = inject(FormBuilder);

  private readonly tamano = 50;

  ciclos = signal<CicloPlaneamiento[]>([]);
  cicloId = signal<number>(0);
  criterios = signal<CriterioAbcOpcion[]>([]);

  resumen = signal<ClasificacionAbcResumen | null>(null);
  pagina = signal<PaginaResultado<ClasificacionAbc> | null>(null);

  // Filtros de la tabla (0 = todas las clases)
  filtroClase = signal<number>(0);
  soloBajaRotacion = signal<boolean>(false);

  cargando = signal<boolean>(true);
  cargandoDatos = signal<boolean>(false);
  generando = signal<boolean>(false);
  errorMensaje = signal<string | null>(null);
  mensajeExito = signal<string | null>(null);

  parametrosForm: FormGroup = this.fb.group({
    criterioId: [1, [Validators.required]],
    mesesAnalisis: [12, [Validators.required, Validators.min(1), Validators.max(36)]],
    umbralA: [80, [Validators.required, Validators.min(0.01), Validators.max(100)]],
    umbralB: [95, [Validators.required, Validators.min(0.01), Validators.max(100)]],
    diasBajaRotacion: [90, [Validators.required, Validators.min(1), Validators.max(3650)]],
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

    this.abcService.getCriterios().subscribe({
      next: (data) => this.criterios.set(data),
      error: (err) => console.error('Error al obtener criterios ABC:', err),
    });
  }

  alSeleccionarCiclo(valor: string): void {
    const id = Number(valor);
    this.cicloId.set(id);
    this.errorMensaje.set(null);
    this.mensajeExito.set(null);
    this.resumen.set(null);
    this.pagina.set(null);
    this.filtroClase.set(0);
    this.soloBajaRotacion.set(false);

    if (!id) {
      return;
    }

    this.cargarResumen();
    this.cargarPagina(1);
  }

  alFiltrarClase(valor: string): void {
    this.filtroClase.set(Number(valor));
    this.cargarPagina(1);
  }

  alCambiarBajaRotacion(activo: boolean): void {
    this.soloBajaRotacion.set(activo);
    this.cargarPagina(1);
  }

  generar(): void {
    const id = this.cicloId();

    if (!id) {
      return;
    }

    if (this.parametrosForm.invalid) {
      this.parametrosForm.markAllAsTouched();
      return;
    }

    const valores = this.parametrosForm.value;
    const umbralA = Number(valores.umbralA);
    const umbralB = Number(valores.umbralB);

    if (umbralA >= umbralB) {
      this.errorMensaje.set('El umbral A debe ser menor que el umbral B.');
      return;
    }

    this.generando.set(true);
    this.errorMensaje.set(null);
    this.mensajeExito.set(null);

    this.abcService
      .generar({
        cicloPlaneamientoId: id,
        criterioId: Number(valores.criterioId),
        mesesAnalisis: Number(valores.mesesAnalisis),
        umbralA,
        umbralB,
        diasBajaRotacion: Number(valores.diasBajaRotacion),
      })
      .subscribe({
        next: (resumen) => {
          this.resumen.set(resumen);
          this.mensajeExito.set('Clasificación ABC generada correctamente.');
          this.generando.set(false);
          this.filtroClase.set(0);
          this.soloBajaRotacion.set(false);
          this.cargarPagina(1);
        },
        error: (err) => {
          console.error('Error al generar la clasificación ABC:', err);
          // El backend responde { mensaje: '...' } en 400
          this.errorMensaje.set(
            err?.error?.mensaje ?? 'Ocurrió un error al generar la clasificación.',
          );
          this.generando.set(false);
        },
      });
  }

  cargarPagina(numeroPagina: number): void {
    const id = this.cicloId();

    if (!id) {
      return;
    }

    this.cargandoDatos.set(true);

    this.abcService
      .getClasificacion(
        id,
        numeroPagina,
        this.tamano,
        this.filtroClase() || undefined,
        this.soloBajaRotacion() || undefined,
      )
      .subscribe({
        next: (data) => {
          this.pagina.set(data);
          this.cargandoDatos.set(false);
        },
        error: (err) => {
          console.error('Error al obtener la clasificación ABC:', err);
          this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudo cargar la clasificación.');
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

  porcentajeClase(cantidad: number): number {
    const r = this.resumen();
    if (!r || r.totalSku === 0) {
      return 0;
    }
    return (cantidad / r.totalSku) * 100;
  }

  totalPaginas(resultado: { total: number; tamanoPagina: number } | null): number {
    if (!resultado || resultado.total === 0) {
      return 1;
    }
    return Math.ceil(resultado.total / resultado.tamanoPagina);
  }

  private cargarResumen(): void {
    this.abcService.getResumen(this.cicloId()).subscribe({
      next: (data) => this.resumen.set(data),
      error: (err) => {
        console.error('Error al obtener el resumen ABC:', err);
        this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudo cargar el resumen.');
      },
    });
  }
}
