import { CommonModule } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, of, Subject, switchMap, tap } from 'rxjs';
import { API_CONFIG } from '../../../../core/config/api.config';
import { AlmacenDto } from '../../../../core/models/maestros/almacen';
import { AlmacenService } from '../../../../core/services/maestros/almacen.service';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';

interface LineaIngreso {
  ordenIngresoDetalleId: number;
  sku: string;
  producto: string;
  codigoLote: string;
  fechaVencimiento: string;
  cantidadAceptada: number;
  condicionAlmacenamiento: string;
}

interface OrdenIngreso {
  ordenIngresoId: number;
  numeroOrdenIngreso: string;
  numeroOrdenCompra: string;
  proveedor: string;
  almacenId: number;
  almacen: string;
  lineas: LineaIngreso[];
}

interface Ubicacion {
  id: number;
  zona: string;
  condicionAmbiente: string;
  codigoUbicacion: string;
  bloqueadoParaConteo: boolean;
  stockFisico: number;
}

@Component({
  selector: 'app-ingreso-ubicacion',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './ingreso-ubicacion.html',
  styleUrl: './ingreso-ubicacion.css',
})
export class IngresoUbicacion implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly almacenService = inject(AlmacenService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly api = API_CONFIG.baseUrl;
  private readonly recargar$ = new Subject<{ sucursalId: number | null; preservarExito?: boolean }>();

  readonly ordenes = signal<OrdenIngreso[]>([]);
  readonly ordenSeleccionada = signal<OrdenIngreso | null>(null);
  readonly ubicaciones = signal<Ubicacion[]>([]);
  readonly asignaciones = signal<Record<number, number>>({});
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly exito = signal('');

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () => Object.keys(this.asignaciones()).length > 0 && !this.guardando(),
      this.destroyRef,
    );

    this.recargar$
      .pipe(
        tap(({ preservarExito }) => {
          this.cargando.set(true);
          this.error.set('');
          if (!preservarExito) {
            this.exito.set('');
          }
          this.ordenes.set([]);
          this.ordenSeleccionada.set(null);
          this.ubicaciones.set([]);
          this.asignaciones.set({});
        }),
        switchMap(({ sucursalId }) =>
          this.almacenService
            .listar({ sucursalId: sucursalId ?? undefined, soloActivos: true })
            .pipe(catchError(() => of([] as AlmacenDto[])))
            .pipe(
              switchMap((almacenes) => {
                let params = new HttpParams();
                if (almacenes.length === 1) {
                  params = params.set('almacenId', String(almacenes[0].id));
                }
                return this.http
                  .get<OrdenIngreso[]>(`${this.api}/inventario/ordenes-pendientes`, { params })
                  .pipe(
                    switchMap((ordenes) => of({ ordenes, almacenes })),
                    catchError((err) => {
                      this.error.set(
                        err.error?.mensaje || 'No se pudieron cargar las órdenes de ingreso.',
                      );
                      this.cargando.set(false);
                      return EMPTY;
                    }),
                  );
              }),
            ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ ordenes, almacenes }) => {
        const idsPermitidos = new Set(almacenes.map((a) => a.id));
        const filtradas =
          idsPermitidos.size > 0
            ? ordenes.filter((o) => idsPermitidos.has(o.almacenId))
            : ordenes;
        this.ordenes.set(filtradas);
        this.cargando.set(false);
      });

    this.sucursalContext
      .alcanceConsulta$('POR_SUCURSAL')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => this.recargar$.next({ sucursalId: ctx.sucursalId, preservarExito: false }));
  }

  cargarOrdenes(preservarExito = false): void {
    this.recargar$.next({ sucursalId: this.sucursalContext.sucursalActivaId(), preservarExito });
  }

  seleccionarOrden(valor: string): void {
    const orden = this.ordenes().find(o => o.ordenIngresoId === Number(valor)) ?? null;
    this.ordenSeleccionada.set(orden);
    this.ubicaciones.set([]);
    this.asignaciones.set({});
    this.error.set('');
    this.exito.set('');
    if (!orden) return;
    this.http.get<Ubicacion[]>(`${this.api}/almacenes/${orden.almacenId}/ubicaciones`).subscribe({
      next: ubicaciones => this.ubicaciones.set(ubicaciones),
      error: err => this.error.set(err.error?.mensaje || 'No se pudieron cargar las ubicaciones del almacén.'),
    });
  }

  ubicacionesPara(linea: LineaIngreso): Ubicacion[] {
    const condicion = linea.condicionAlmacenamiento.trim().toUpperCase();
    return this.ubicaciones().filter(u =>
      !u.bloqueadoParaConteo && u.condicionAmbiente.trim().toUpperCase() === condicion,
    );
  }

  asignar(lineaId: number, valor: string): void {
    this.asignaciones.update(actual => ({ ...actual, [lineaId]: Number(valor) }));
  }

  puedeUbicar(): boolean {
    const orden = this.ordenSeleccionada();
    return !!orden && !this.guardando() && orden.lineas.length > 0 &&
      orden.lineas.every(l => this.ubicacionesPara(l).some(u => u.id === this.asignaciones()[l.ordenIngresoDetalleId]));
  }

  confirmar(): void {
    const orden = this.ordenSeleccionada();
    if (!orden || !this.puedeUbicar()) return;
    this.guardando.set(true);
    this.error.set('');
    this.http.post<{ mensaje: string }>(`${this.api}/almacenes/ubicar-mercaderia`, {
      ordenIngresoId: orden.ordenIngresoId,
      lineas: orden.lineas.map(l => ({
        ordenIngresoDetalleId: l.ordenIngresoDetalleId,
        ubicacionAnaquelId: this.asignaciones()[l.ordenIngresoDetalleId],
      })),
    }).subscribe({
      next: res => {
        this.exito.set(res.mensaje || 'Orden ubicada y registrada en Kardex.');
        this.ordenSeleccionada.set(null);
        this.ubicaciones.set([]);
        this.asignaciones.set({});
        this.guardando.set(false);
        this.cargarOrdenes(true);
      },
      error: err => {
        this.error.set(err.error?.mensaje || 'No se pudo ubicar la orden de ingreso.');
        this.guardando.set(false);
      },
    });
  }
}
