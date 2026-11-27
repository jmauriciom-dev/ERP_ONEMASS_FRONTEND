import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, Subject, switchMap, tap } from 'rxjs';
import { ComprobanteVentaListaDto } from '../../../../../core/models/finanzas';
import {
  ComprobantesVentaService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { SucursalContextService } from '../../../../../core/services/sucursal-context.service';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-comprobantes-venta',
  standalone: true,
  imports: [CommonModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './comprobantes-venta.html',
})
export class ComprobantesVenta implements OnInit {
  private readonly comprobantesService = inject(ComprobantesVentaService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();

  readonly claseBadge = obtenerClaseBadgeEstado;

  comprobantes: ComprobanteVentaListaDto[] = [];
  cargando = false;
  generandoId: number | null = null;
  cxcExistenteId: number | null = null;
  mensajeError = '';
  mensajeExito = '';
  mensajeCxcExistente = '';

  ngOnInit(): void {
    this.recargar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = '';
          this.comprobantes = [];
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          this.comprobantesService.listar(sucursalId).pipe(
            catchError((err) => {
              this.comprobantes = [];
              this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
              return EMPTY;
            }),
            finalize(() => {
              this.cargando = false;
              this.cdr.detectChanges();
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((lista) => {
        this.comprobantes = Array.isArray(lista) ? lista : [];
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => {
        this.recargar$.next(ctx.sucursalId);
      });
  }

  cargar(): void {
    this.recargar$.next(this.sucursalContext.sucursalConsultaEfectivaId());
  }

  puedeGenerarCxc(comp: ComprobanteVentaListaDto): boolean {
    return (
      comp.estado === 'Emitido' &&
      !comp.tieneCuentaPorCobrar &&
      !comp.cuentaPorCobrarId &&
      !comp.esAnticipo &&
      this.generandoId === null
    );
  }

  generarCxc(comp: ComprobanteVentaListaDto): void {
    if (!this.puedeGenerarCxc(comp)) return;

    this.generandoId = comp.comprobanteVentaId;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.mensajeCxcExistente = '';
    this.cxcExistenteId = null;

    this.comprobantesService
      .generarCuentaPorCobrar(comp.comprobanteVentaId)
      .pipe(
        finalize(() => {
          this.generandoId = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          if (resp.tipoResultado === 'EXISTENTE') {
            this.mensajeExito = `La Cuenta por Cobrar ${resp.codigo} ya existe. Redirigiendo al detalle...`;
          } else {
            this.mensajeExito = `Cuenta por Cobrar ${resp.codigo} generada correctamente.`;
          }
          if (resp.cuentaPorCobrarId > 0) {
            this.router.navigate([
              '/contabilidad/ventas-cxc/cuentas-por-cobrar',
              resp.cuentaPorCobrarId,
            ]);
          } else {
            this.cargar();
          }
        },
        error: (err) => {
          if (err?.status === 409) {
            const cuerpo = typeof err.error === 'string' ? this.parsearJsonSeguro(err.error) : err.error;
            const idDevuelto = Number(cuerpo?.cuentaPorCobrarId);
            this.mensajeCxcExistente =
              cuerpo?.detail ||
              cuerpo?.mensaje ||
              `El comprobante ${comp.serie}-${comp.numero} ya cuenta con una Cuenta por Cobrar asociada.`;
            if (Number.isInteger(idDevuelto) && idDevuelto > 0) {
              this.cxcExistenteId = idDevuelto;
              comp.tieneCuentaPorCobrar = true;
              comp.cuentaPorCobrarId = idDevuelto;
            } else {
              // No adivinar ID: recargar bandeja para obtener relación vigente del servidor
              this.cargar();
            }
            this.cdr.detectChanges();
            return;
          }
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  private parsearJsonSeguro(raw: string): { cuentaPorCobrarId?: number; detail?: string; mensaje?: string } | null {
    try {
      return JSON.parse(raw) as { cuentaPorCobrarId?: number; detail?: string; mensaje?: string };
    } catch {
      return null;
    }
  }
}
