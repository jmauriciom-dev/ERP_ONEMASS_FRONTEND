import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CicloPlaneamientoService } from '../../../../core/services/planeamiento/ciclo-planeamiento.service';
import { PoliticaStockService } from '../../../../core/services/planeamiento/politica-stock.service';
import { CicloPlaneamiento } from '../../../../core/models/planeamiento/ciclo-planeamiento';
import { PaginaResultado } from '../../../../core/models/planeamiento/dataset-logistico';
import {
  PoliticaStock,
  PoliticaStockDetalle,
} from '../../../../core/models/planeamiento/politica-stock';

type Decision = 'aprobar' | 'devolver';

// Ids del enum EstadoPoliticaStock del backend
const ESTADO_BORRADOR = 1;
const ESTADO_EN_REVISION = 2;
const ESTADO_VIGENTE = 3;

const ETIQUETAS_ESTADO: Record<number, string> = {
  1: 'Borrador',
  2: 'En revisión',
  3: 'Vigente',
  4: 'Devuelta',
  5: 'Reemplazada',
};

@Component({
  selector: 'app-politicas-stock',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './politicas-stock.html',
  styleUrl: '../../planeamiento-compartido.css',
})
export class PoliticasStock implements OnInit {
  private cicloService = inject(CicloPlaneamientoService);
  private politicaService = inject(PoliticaStockService);
  private fb = inject(FormBuilder);

  private readonly tamano = 50;

  ciclos = signal<CicloPlaneamiento[]>([]);
  cicloId = signal<number>(0);

  politicas = signal<PoliticaStock[]>([]);
  politicaId = signal<number>(0);
  detalles = signal<PaginaResultado<PoliticaStockDetalle> | null>(null);
  filtroClase = signal<number>(0);

  cargando = signal<boolean>(true);
  cargandoPoliticas = signal<boolean>(false);
  cargandoDetalles = signal<boolean>(false);
  procesando = signal<boolean>(false);
  errorMensaje = signal<string | null>(null);
  mensajeExito = signal<string | null>(null);

  // Panel de decisión (aprobar / devolver)
  decision = signal<Decision | null>(null);
  errorDecision = signal<string | null>(null);

  parametrosForm: FormGroup = this.fb.group({
    nivelServicioA: [98, [Validators.required, Validators.min(50), Validators.max(99.99)]],
    nivelServicioB: [95, [Validators.required, Validators.min(50), Validators.max(99.99)]],
    nivelServicioC: [90, [Validators.required, Validators.min(50), Validators.max(99.99)]],
    diasHistoricoDemanda: [90, [Validators.required, Validators.min(7), Validators.max(365)]],
    diasCoberturaReposicion: [14, [Validators.required, Validators.min(1), Validators.max(180)]],
    leadTimeDefectoDias: [7, [Validators.required, Validators.min(0.5), Validators.max(120)]],
    desviacionLeadTimeDefectoDias: [1, [Validators.required, Validators.min(0), Validators.max(30)]],
  });

  decisionForm: FormGroup = this.fb.group({
    comentario: ['', [Validators.maxLength(500)]],
  });

  politicaSeleccionada = computed(
    () => this.politicas().find((p) => p.id === this.politicaId()) ?? null,
  );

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

  etiquetaEstado(politica: PoliticaStock): string {
    return ETIQUETAS_ESTADO[politica.estadoId] ?? politica.estado;
  }

  claseEstado(politica: PoliticaStock): string {
    if (politica.estadoId === ESTADO_VIGENTE) {
      return 'badge-activo';
    }
    if (politica.estadoId === 4 || politica.estadoId === 5) {
      return 'badge-inactivo';
    }
    return 'badge-pendiente';
  }

  claseAbcBadge(claseId: number): string {
    if (claseId === 1) {
      return 'badge-activo';
    }
    if (claseId === 2) {
      return 'badge-pendiente';
    }
    return 'badge-inactivo';
  }

  puedeEnviar(politica: PoliticaStock): boolean {
    return politica.estadoId === ESTADO_BORRADOR && politica.totalDetalles > 0;
  }

  puedeDecidir(politica: PoliticaStock): boolean {
    return politica.estadoId === ESTADO_EN_REVISION;
  }

  totalPaginas(resultado: { total: number; tamanoPagina: number } | null): number {
    if (!resultado || resultado.total === 0) {
      return 1;
    }
    return Math.ceil(resultado.total / resultado.tamanoPagina);
  }

  // ---------- Datos ----------

  alSeleccionarCiclo(valor: string): void {
    const id = Number(valor);
    this.cicloId.set(id);
    this.errorMensaje.set(null);
    this.mensajeExito.set(null);
    this.politicas.set([]);
    this.limpiarDetalle();

    if (id) {
      this.cargarPoliticas();
    }
  }

  seleccionarPolitica(politica: PoliticaStock): void {
    this.politicaId.set(politica.id);
    this.filtroClase.set(0);
    this.cerrarDecision();
    this.cargarDetalles(1);
  }

  alFiltrarClase(valor: string): void {
    this.filtroClase.set(Number(valor));
    this.cargarDetalles(1);
  }

  cargarDetalles(numeroPagina: number): void {
    const id = this.politicaId();

    if (!id) {
      return;
    }

    this.cargandoDetalles.set(true);

    this.politicaService
      .getDetalles(id, numeroPagina, this.tamano, this.filtroClase() || undefined)
      .subscribe({
        next: (data) => {
          this.detalles.set(data);
          this.cargandoDetalles.set(false);
        },
        error: (err) => {
          console.error('Error al obtener el detalle de la política:', err);
          this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudo cargar el detalle.');
          this.cargandoDetalles.set(false);
        },
      });
  }

  private cargarPoliticas(seleccionarId?: number): void {
    this.cargandoPoliticas.set(true);

    this.politicaService.getPoliticasPorCiclo(this.cicloId()).subscribe({
      next: (data) => {
        this.politicas.set(data);
        this.cargandoPoliticas.set(false);

        if (seleccionarId) {
          this.politicaId.set(seleccionarId);
        }
      },
      error: (err) => {
        console.error('Error al obtener las políticas del ciclo:', err);
        this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudieron cargar las políticas.');
        this.cargandoPoliticas.set(false);
      },
    });
  }

  private limpiarDetalle(): void {
    this.politicaId.set(0);
    this.detalles.set(null);
    this.filtroClase.set(0);
    this.cerrarDecision();
  }

  // ---------- Acciones ----------

  generar(): void {
    const ciclo = this.cicloId();

    if (!ciclo) {
      return;
    }

    if (this.parametrosForm.invalid) {
      this.parametrosForm.markAllAsTouched();
      return;
    }

    const v = this.parametrosForm.value;
    const a = Number(v.nivelServicioA);
    const b = Number(v.nivelServicioB);
    const c = Number(v.nivelServicioC);

    if (a < b || b < c) {
      this.errorMensaje.set('Los niveles de servicio deben cumplir: clase A ≥ clase B ≥ clase C.');
      return;
    }

    this.procesando.set(true);
    this.errorMensaje.set(null);
    this.mensajeExito.set(null);

    this.politicaService
      .generar({
        cicloPlaneamientoId: ciclo,
        nivelServicioA: a,
        nivelServicioB: b,
        nivelServicioC: c,
        diasHistoricoDemanda: Number(v.diasHistoricoDemanda),
        diasCoberturaReposicion: Number(v.diasCoberturaReposicion),
        leadTimeDefectoDias: Number(v.leadTimeDefectoDias),
        desviacionLeadTimeDefectoDias: Number(v.desviacionLeadTimeDefectoDias),
      })
      .subscribe({
        next: (politica) => {
          this.procesando.set(false);
          this.mensajeExito.set(`Política v${politica.version} elaborada en estado Borrador.`);
          this.cargarPoliticas(politica.id);
          this.filtroClase.set(0);
          this.cargarDetalles(1);
        },
        error: (err) => this.alFallar(err, 'Ocurrió un error al elaborar la política.'),
      });
  }

  enviar(): void {
    const politica = this.politicaSeleccionada();

    if (!politica) {
      return;
    }

    this.procesando.set(true);
    this.errorMensaje.set(null);
    this.mensajeExito.set(null);

    this.politicaService.enviar(politica.id).subscribe({
      next: () => {
        this.procesando.set(false);
        this.mensajeExito.set('Política enviada a revisión.');
        this.cargarPoliticas(politica.id);
      },
      error: (err) => this.alFallar(err, 'Ocurrió un error al enviar la política.'),
    });
  }

  abrirDecision(decision: Decision): void {
    this.decision.set(decision);
    this.errorDecision.set(null);
    this.decisionForm.reset({ comentario: '' });
  }

  cerrarDecision(): void {
    this.decision.set(null);
    this.errorDecision.set(null);
  }

  confirmarDecision(): void {
    const decision = this.decision();
    const politica = this.politicaSeleccionada();

    if (!decision || !politica) {
      return;
    }

    if (this.decisionForm.invalid) {
      this.decisionForm.markAllAsTouched();
      return;
    }

    const comentario = String(this.decisionForm.value.comentario ?? '').trim();

    if (decision === 'devolver' && comentario === '') {
      this.errorDecision.set('Para devolver una política debe indicar el motivo.');
      return;
    }

    this.procesando.set(true);
    this.errorDecision.set(null);

    const cuerpo = { comentario: comentario === '' ? null : comentario };
    const peticion =
      decision === 'aprobar'
        ? this.politicaService.aprobar(politica.id, cuerpo)
        : this.politicaService.devolver(politica.id, cuerpo);

    peticion.subscribe({
      next: () => {
        this.procesando.set(false);
        this.cerrarDecision();
        this.mensajeExito.set(
          decision === 'aprobar' ? 'Política aprobada: ahora está vigente.' : 'Política devuelta.',
        );
        this.cargarPoliticas(politica.id);
      },
      error: (err) => {
        console.error('Error al registrar la decisión:', err);
        this.procesando.set(false);
        // El backend responde { mensaje: '...' } en 400 y 404
        this.errorDecision.set(
          err?.error?.mensaje ?? 'Ocurrió un error al procesar la decisión en el servidor.',
        );
      },
    });
  }

  private alFallar(err: any, mensajePorDefecto: string): void {
    console.error(mensajePorDefecto, err);
    this.procesando.set(false);
    this.errorMensaje.set(err?.error?.mensaje ?? mensajePorDefecto);
  }
}
