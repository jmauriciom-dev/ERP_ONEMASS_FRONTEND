import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, Subject, switchMap, tap } from 'rxjs';
import {
  CuentaPorCobrarListaDto,
  FiltrosCuentaPorCobrar,
} from '../../../../../core/models/finanzas';
import {
  CuentasPorCobrarService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { SucursalContextService } from '../../../../../core/services/sucursal-context.service';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import { estaVencidaCuentaPorCobrar } from '../../../../../shared/utils/finanzas-fase2.util';

@Component({
  selector: 'app-cuentas-por-cobrar-lista',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FormatoMonedaPipe],
  templateUrl: './cuentas-por-cobrar-lista.html',
})
export class CuentasPorCobrarLista implements OnInit {
  private readonly cxcService = inject(CuentasPorCobrarService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<void>();

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly estaVencida = estaVencidaCuentaPorCobrar;

  cuentas: CuentaPorCobrarListaDto[] = [];
  filtroSucursalId: number | null = null;
  filtroClienteId: number | null = null;
  filtroEstado = '';

  cargando = false;
  mensajeError = '';

  ngOnInit(): void {
    this.recargar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = '';
          this.cuentas = [];
          this.cdr.detectChanges();
        }),
        switchMap(() => {
          const filtros: FiltrosCuentaPorCobrar = {
            sucursalId: this.filtroSucursalId,
            clienteId: this.filtroClienteId,
            estado: this.filtroEstado || null,
          };
          return this.cxcService.listar(filtros).pipe(
            finalize(() => {
              this.cargando = false;
              this.cdr.detectChanges();
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (lista) => {
          this.cuentas = Array.isArray(lista) ? lista : [];
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.cuentas = [];
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => {
        this.filtroSucursalId = ctx.sucursalId;
        this.cargar();
      });
  }

  cargar(): void {
    this.recargar$.next();
  }

  limpiarFiltros(): void {
    this.filtroSucursalId = this.sucursalContext.sucursalConsultaEfectivaId();
    this.filtroClienteId = null;
    this.filtroEstado = '';
    this.cargar();
  }
}
