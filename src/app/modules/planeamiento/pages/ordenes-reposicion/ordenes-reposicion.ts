import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { CicloPlaneamientoService } from '../../../../core/services/planeamiento/ciclo-planeamiento.service';
import { PlanReabastecimientoService } from '../../../../core/services/planeamiento/plan-reabastecimiento.service';
import { CicloPlaneamiento } from '../../../../core/models/planeamiento/ciclo-planeamiento';
import {
  LineaSinOrigen,
  OrdenReposicion,
  OrdenReposicionDetalle,
  PlanReabastecimiento,
} from '../../../../core/models/planeamiento/plan-reabastecimiento';

type Decision = 'autorizar' | 'devolver';

// Ids del enum EstadoPlanReabastecimiento del backend
const PLAN_BORRADOR = 1;
const PLAN_EN_AUTORIZACION = 2;
const PLAN_AUTORIZADO = 3;
const PLAN_DEVUELTO = 4;
const PLAN_ENVIADO = 5;

const ETIQUETAS_PLAN: Record<number, string> = {
  1: 'Borrador',
  2: 'En autorización',
  3: 'Autorizado',
  4: 'Devuelto',
  5: 'Enviado a PO.01',
};

// Ids del enum EstadoOrdenReposicion del backend
const ORDEN_ANULADA = 4;

const ETIQUETAS_ORDEN: Record<number, string> = {
  1: 'Programada',
  2: 'Emitida',
  3: 'Enviada a PO.01',
  4: 'Anulada',
};

// Ids del enum TipoOrdenReposicion del backend
const TIPO_COMPRA = 1;

@Component({
  selector: 'app-ordenes-reposicion',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './ordenes-reposicion.html',
  styleUrl: '../../planeamiento-compartido.css',
})
export class OrdenesReposicion implements OnInit {
  private cicloService = inject(CicloPlaneamientoService);
  private planService = inject(PlanReabastecimientoService);
  private fb = inject(FormBuilder);

  ciclos = signal<CicloPlaneamiento[]>([]);
  cicloId = signal<number>(0);

  planes = signal<PlanReabastecimiento[]>([]);
  planId = signal<number>(0);
  ordenes = signal<OrdenReposicion[]>([]);

  // Orden cuyo detalle se está viendo y orden cuyas fechas se están editando
  ordenAbiertaId = signal<number>(0);
  detalles = signal<OrdenReposicionDetalle[]>([]);
  ordenEditandoId = signal<number>(0);

  // SKU que no pudieron asignarse a ninguna orden en la última generación
  sinOrigen = signal<LineaSinOrigen[]>([]);

  cargando = signal<boolean>(true);
  cargandoPlanes = signal<boolean>(false);
  cargandoOrdenes = signal<boolean>(false);
  cargandoDetalles = signal<boolean>(false);
  procesando = signal<boolean>(false);
  errorMensaje = signal<string | null>(null);
  mensajeExito = signal<string | null>(null);

  // Panel de decisión (autorizar / devolver)
  decision = signal<Decision | null>(null);
  errorDecision = signal<string | null>(null);

  parametrosForm: FormGroup = this.fb.group({
    fechaEmision: [this.hoy(), [Validators.required]],
    diasTransferencia: [2, [Validators.required, Validators.min(0), Validators.max(30)]],
    usarTransferencias: [true],
  });

  decisionForm: FormGroup = this.fb.group({
    comentario: ['', [Validators.maxLength(500)]],
  });

  programacionForm: FormGroup = this.fb.group({
    fechaEmision: ['', [Validators.required]],
    fechaEntrega: ['', [Validators.required]],
  });

  planSeleccionado = computed(
    () => this.planes().find((p) => p.id === this.planId()) ?? null,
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

  etiquetaPlan(plan: PlanReabastecimiento): string {
    return ETIQUETAS_PLAN[plan.estadoId] ?? plan.estado;
  }

  clasePlan(plan: PlanReabastecimiento): string {
    if (plan.estadoId === PLAN_AUTORIZADO || plan.estadoId === PLAN_ENVIADO) {
      return 'badge-activo';
    }
    if (plan.estadoId === PLAN_DEVUELTO) {
      return 'badge-inactivo';
    }
    return 'badge-pendiente';
  }

  etiquetaOrden(orden: OrdenReposicion): string {
    return ETIQUETAS_ORDEN[orden.estadoId] ?? orden.estado;
  }

  claseOrden(orden: OrdenReposicion): string {
    if (orden.estadoId === ORDEN_ANULADA) {
      return 'badge-inactivo';
    }
    if (orden.estadoId === 1) {
      return 'badge-pendiente';
    }
    return 'badge-activo';
  }

  esCompra(orden: OrdenReposicion): boolean {
    return orden.tipoId === TIPO_COMPRA;
  }

  origenOrden(orden: OrdenReposicion): string {
    return this.esCompra(orden) ? (orden.proveedor ?? '—') : (orden.almacenOrigen ?? '—');
  }

  // Un plan se ajusta mientras está en Borrador o Devuelto
  puedeEditar(plan: PlanReabastecimiento): boolean {
    return plan.estadoId === PLAN_BORRADOR || plan.estadoId === PLAN_DEVUELTO;
  }

  puedeEnviarAutorizacion(plan: PlanReabastecimiento): boolean {
    return this.puedeEditar(plan) && plan.totalOrdenes > 0;
  }

  puedeDecidir(plan: PlanReabastecimiento): boolean {
    return plan.estadoId === PLAN_EN_AUTORIZACION;
  }

  puedeEnviarPO01(plan: PlanReabastecimiento): boolean {
    return plan.estadoId === PLAN_AUTORIZADO;
  }

  ordenActiva(orden: OrdenReposicion): boolean {
    return orden.estadoId !== ORDEN_ANULADA;
  }

  // ---------- Datos ----------

  alSeleccionarCiclo(valor: string): void {
    const id = Number(valor);
    this.cicloId.set(id);
    this.errorMensaje.set(null);
    this.mensajeExito.set(null);
    this.sinOrigen.set([]);
    this.planes.set([]);
    this.limpiarPlan();

    if (id) {
      this.cargarPlanes();
    }
  }

  seleccionarPlan(plan: PlanReabastecimiento): void {
    this.planId.set(plan.id);
    this.cerrarDecision();
    this.cerrarDetalle();
    this.cancelarProgramacion();
    this.cargarOrdenes();
  }

  private cargarPlanes(seleccionarId?: number): void {
    this.cargandoPlanes.set(true);

    this.planService.getPlanesPorCiclo(this.cicloId()).subscribe({
      next: (data) => {
        this.planes.set(data);
        this.cargandoPlanes.set(false);

        if (seleccionarId) {
          this.planId.set(seleccionarId);
        }
      },
      error: (err) => {
        console.error('Error al obtener los planes del ciclo:', err);
        this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudieron cargar los planes.');
        this.cargandoPlanes.set(false);
      },
    });
  }

  private cargarOrdenes(): void {
    const id = this.planId();

    if (!id) {
      return;
    }

    this.cargandoOrdenes.set(true);

    this.planService.getOrdenes(id).subscribe({
      next: (data) => {
        this.ordenes.set(data);
        this.cargandoOrdenes.set(false);
      },
      error: (err) => {
        console.error('Error al obtener las órdenes:', err);
        this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudieron cargar las órdenes.');
        this.cargandoOrdenes.set(false);
      },
    });
  }

  // Vuelve a consultar plan, lista de planes y órdenes después de una acción
  private refrescar(): void {
    this.cargarPlanes(this.planId());
    this.cargarOrdenes();

    if (this.ordenAbiertaId()) {
      this.cargarDetalles(this.ordenAbiertaId());
    }
  }

  private limpiarPlan(): void {
    this.planId.set(0);
    this.ordenes.set([]);
    this.cerrarDecision();
    this.cerrarDetalle();
    this.cancelarProgramacion();
  }

  // ---------- Detalle de una orden ----------

  verDetalle(orden: OrdenReposicion): void {
    if (this.ordenAbiertaId() === orden.id) {
      this.cerrarDetalle();
      return;
    }

    this.ordenAbiertaId.set(orden.id);
    this.cargarDetalles(orden.id);
  }

  cerrarDetalle(): void {
    this.ordenAbiertaId.set(0);
    this.detalles.set([]);
  }

  private cargarDetalles(ordenId: number): void {
    this.cargandoDetalles.set(true);

    this.planService.getDetalles(ordenId).subscribe({
      next: (data) => {
        this.detalles.set(data);
        this.cargandoDetalles.set(false);
      },
      error: (err) => {
        console.error('Error al obtener el detalle de la orden:', err);
        this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudo cargar el detalle.');
        this.cargandoDetalles.set(false);
      },
    });
  }

  // ---------- Acciones del plan ----------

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

    this.procesando.set(true);
    this.errorMensaje.set(null);
    this.mensajeExito.set(null);
    this.sinOrigen.set([]);

    this.planService
      .generar({
        cicloPlaneamientoId: ciclo,
        fechaEmisionProgramada: v.fechaEmision || null,
        diasTransferencia: Number(v.diasTransferencia),
        usarTransferencias: !!v.usarTransferencias,
      })
      .subscribe({
        next: (resultado) => {
          this.procesando.set(false);
          this.sinOrigen.set(resultado.sinOrigen);
          this.mensajeExito.set(
            `Plan v${resultado.plan.version} generado en estado Borrador con ${resultado.plan.totalOrdenes} orden(es).`,
          );
          this.cerrarDetalle();
          this.planId.set(resultado.plan.id);
          this.cargarPlanes(resultado.plan.id);
          this.cargarOrdenes();
        },
        error: (err) => this.alFallar(err, 'Ocurrió un error al generar el plan.'),
      });
  }

  enviarAutorizacion(): void {
    const plan = this.planSeleccionado();

    if (!plan) {
      return;
    }

    this.ejecutar(
      this.planService.enviarAAutorizacion(plan.id),
      'Plan enviado a autorización.',
      'Ocurrió un error al enviar el plan.',
    );
  }

  enviarPO01(): void {
    const plan = this.planSeleccionado();

    if (!plan) {
      return;
    }

    this.ejecutar(
      this.planService.enviarAPO01(plan.id),
      'Plan enviado a PO.01: las órdenes quedaron enviadas.',
      'Ocurrió un error al enviar el plan a PO.01.',
    );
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
    const plan = this.planSeleccionado();

    if (!decision || !plan) {
      return;
    }

    if (this.decisionForm.invalid) {
      this.decisionForm.markAllAsTouched();
      return;
    }

    const comentario = String(this.decisionForm.value.comentario ?? '').trim();

    if (decision === 'devolver' && comentario === '') {
      this.errorDecision.set('Para devolver un plan debe indicar el motivo.');
      return;
    }

    this.procesando.set(true);
    this.errorDecision.set(null);

    const cuerpo = { comentario: comentario === '' ? null : comentario };
    const peticion =
      decision === 'autorizar'
        ? this.planService.autorizar(plan.id, cuerpo)
        : this.planService.devolver(plan.id, cuerpo);

    peticion.subscribe({
      next: () => {
        this.procesando.set(false);
        this.cerrarDecision();
        this.mensajeExito.set(
          decision === 'autorizar'
            ? 'Plan autorizado: las órdenes quedaron emitidas.'
            : 'Plan devuelto para ajuste.',
        );
        this.refrescar();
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

  // ---------- Acciones de una orden ----------

  editarProgramacion(orden: OrdenReposicion): void {
    this.ordenEditandoId.set(orden.id);
    this.programacionForm.reset({
      fechaEmision: orden.fechaEmisionProgramada.substring(0, 10),
      fechaEntrega: orden.fechaEntregaEstimada.substring(0, 10),
    });
  }

  cancelarProgramacion(): void {
    this.ordenEditandoId.set(0);
  }

  guardarProgramacion(): void {
    const ordenId = this.ordenEditandoId();

    if (!ordenId) {
      return;
    }

    if (this.programacionForm.invalid) {
      this.programacionForm.markAllAsTouched();
      return;
    }

    const v = this.programacionForm.value;

    if (v.fechaEntrega < v.fechaEmision) {
      this.errorMensaje.set('La fecha de entrega no puede ser anterior a la de emisión.');
      return;
    }

    this.ejecutar(
      this.planService.programarOrden(ordenId, {
        fechaEmisionProgramada: v.fechaEmision,
        fechaEntregaEstimada: v.fechaEntrega,
      }),
      'Programación de la orden actualizada.',
      'Ocurrió un error al programar la orden.',
      () => this.cancelarProgramacion(),
    );
  }

  anularOrden(orden: OrdenReposicion): void {
    if (!confirm(`¿Anular la orden de ${orden.tipo.toLowerCase()} hacia ${orden.almacenDestino}?`)) {
      return;
    }

    this.ejecutar(
      this.planService.anularOrden(orden.id),
      'Orden anulada.',
      'Ocurrió un error al anular la orden.',
    );
  }

  // El Comité ajusta la cantidad que autoriza por línea (plan En autorización)
  guardarCantidadAprobada(detalle: OrdenReposicionDetalle, valor: string): void {
    const cantidad = Math.floor(Number(valor));

    if (valor.trim() === '' || Number.isNaN(cantidad) || cantidad < 0) {
      this.errorMensaje.set('La cantidad aprobada debe ser un entero igual o mayor que cero.');
      this.cargarDetalles(this.ordenAbiertaId());
      return;
    }

    this.ejecutar(
      this.planService.aprobarCantidad(detalle.id, cantidad),
      'Cantidad aprobada actualizada.',
      'Ocurrió un error al ajustar la cantidad.',
    );
  }

  // ---------- Auxiliares ----------

  private ejecutar(
    peticion: Observable<unknown>,
    mensajeExito: string,
    mensajeError: string,
    alTerminar?: () => void,
  ): void {
    this.procesando.set(true);
    this.errorMensaje.set(null);
    this.mensajeExito.set(null);

    peticion.subscribe({
      next: () => {
        this.procesando.set(false);
        this.mensajeExito.set(mensajeExito);
        alTerminar?.();
        this.refrescar();
      },
      error: (err) => this.alFallar(err, mensajeError),
    });
  }

  private alFallar(err: any, mensajePorDefecto: string): void {
    console.error(mensajePorDefecto, err);
    this.procesando.set(false);
    this.errorMensaje.set(err?.error?.mensaje ?? mensajePorDefecto);
  }

  // Fecha de hoy como yyyy-MM-dd (valor del input type="date")
  private hoy(): string {
    const d = new Date();
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mes}-${dia}`;
  }
}
