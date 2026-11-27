import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, Subject, switchMap, tap } from 'rxjs';
import { CobranzaClienteListaDto } from '../../../../../core/models/finanzas';
import {
  CobranzasClienteService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { SucursalContextService } from '../../../../../core/services/sucursal-context.service';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import { formatearReferenciaCobranza } from '../../../../../shared/utils/finanzas-fase2.util';

@Component({
  selector: 'app-cobranzas-lista',
  standalone: true,
  imports: [CommonModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './cobranzas-lista.html',
})
export class CobranzasLista implements OnInit {
  private readonly cobranzasService = inject(CobranzasClienteService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly formatearReferencia = formatearReferenciaCobranza;

  cobranzas: CobranzaClienteListaDto[] = [];
  cargando = false;
  mensajeError = '';

  ngOnInit(): void {
    this.recargar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = '';
          this.cobranzas = [];
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          this.cobranzasService.listar(sucursalId).pipe(
            catchError((err) => {
              this.cobranzas = [];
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
        this.cobranzas = Array.isArray(lista) ? lista : [];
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
}
