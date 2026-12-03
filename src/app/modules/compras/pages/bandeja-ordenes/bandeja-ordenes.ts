import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, Subject, switchMap, tap } from 'rxjs';
import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';
import { OrdenCompraLista } from '../../../../core/models/compras/orden-compra';
import { AuthService } from '../../../../core/services/auth';
import { OrdenCompraService } from '../../../../core/services/compras/orden-compra.service';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';

@Component({
  selector: 'app-bandeja-ordenes',
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink],
  templateUrl: './bandeja-ordenes.html',
  styleUrl: './bandeja-ordenes.css',
})
export class BandejaOrdenes implements OnInit {
  private readonly api = inject(OrdenCompraService);
  private readonly auth = inject(AuthService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();
  readonly puedeGestionar = () => this.auth.tieneRol('ANALISTA_COMPRAS', ROL_GENERAL_PRUEBAS);
  readonly ordenes = signal<OrdenCompraLista[]>([]);
  readonly busqueda = signal('');
  readonly estado = signal('TODAS');
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly estados = ['TODAS', 'BORRADOR', 'EMITIDA', 'ENVIADA', 'CERRADA', 'ANULADA'];
  readonly visibles = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    return this.ordenes().filter(o =>
      (this.estado() === 'TODAS' || o.estado === this.estado()) &&
      (!texto || [o.numero, o.proveedorRazonSocial, o.tipoCompra].some(valor => valor.toLocaleLowerCase().includes(texto)))
    );
  });

  ngOnInit(): void {
    this.recargar$
      .pipe(
        tap(() => {
          this.cargando.set(true);
          this.error.set('');
          this.ordenes.set([]);
        }),
        switchMap((sucursalId) =>
          this.api.listar(sucursalId).pipe(
            catchError((e) => {
              this.error.set(mensajeDeError(e, 'No se pudieron cargar las órdenes de compra.'));
              this.cargando.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((ordenes) => {
        this.ordenes.set(
          this.puedeGestionar() ? ordenes : ordenes.filter((o) => o.tipoCompra === 'SERVICIO'),
        );
        this.cargando.set(false);
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => this.recargar$.next(ctx.sucursalId));
  }

  cargar(): void {
    this.recargar$.next(this.sucursalContext.sucursalConsultaEfectivaId());
  }
}
