import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  inject,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';

import { ProgramacionPagoListaDto } from '../../../../core/models/finanzas/programacion-pago';
import { ProgramacionesPagoService } from '../../../../core/services/finanzas/programaciones-pago.service';
import { ErrorFinanzasService } from '../../../../core/services/finanzas/error-finanzas.service';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-programaciones-pago-lista',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './programaciones-pago-lista.html',
  styleUrl: './programaciones-pago-lista.css',
})
export class ProgramacionesPagoLista implements OnInit {
  private readonly service = inject(ProgramacionesPagoService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();

  readonly claseBadge = obtenerClaseBadgeEstado;

  programaciones: ProgramacionPagoListaDto[] = [];
  textoFiltro = '';
  estadoFiltro = '';
  cargando = false;
  mensajeError = '';

  ngOnInit(): void {
    this.recargar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = '';
          this.programaciones = [];
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          this.service.listar(sucursalId).pipe(
            catchError((error) => {
              this.mensajeError = this.errorService.obtenerMensajeUsuario(error);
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
      .subscribe((respuesta) => {
        this.programaciones = Array.isArray(respuesta) ? respuesta : [];
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => {
        this.recargar$.next(ctx.sucursalId);
      });
  }

  listar(): void {
    this.recargar$.next(this.sucursalContext.sucursalConsultaEfectivaId());
  }

  get estados(): string[] {
    return [
      ...new Set(
        this.programaciones.map(programacion => programacion.estado),
      ),
    ];
  }

  get programacionesFiltradas(): ProgramacionPagoListaDto[] {
    const texto = this.textoFiltro.trim().toLowerCase();

    return this.programaciones.filter(programacion => {
      const coincideTexto =
        !texto ||
        programacion.codigo.toLowerCase().includes(texto) ||
        programacion.monedaCodigo.toLowerCase().includes(texto);
      const coincideEstado =
        !this.estadoFiltro ||
        programacion.estado === this.estadoFiltro;

      return coincideTexto && coincideEstado;
    });
  }

  identificarProgramacion(
    _indice: number,
    programacion: ProgramacionPagoListaDto,
  ): number {
    return programacion.programacionPagoId;
  }
}
