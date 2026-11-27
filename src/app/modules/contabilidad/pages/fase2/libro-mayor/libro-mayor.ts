import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, EMPTY, finalize, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../../core/services/sucursal-context.service';
import {
  LibroMayorConsultaDto,
  LibroMayorRespuestaDto,
} from '../../../../../core/models/finanzas';
import {
  ErrorFinanzasService,
  LibrosContablesService,
} from '../../../../../core/services/finanzas';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';

@Component({
  selector: 'app-libro-mayor',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatoMonedaPipe],
  templateUrl: './libro-mayor.html',
})
export class LibroMayor implements OnInit {
  private readonly librosService = inject(LibrosContablesService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly consultar$ = new Subject<void>();

  filtros: LibroMayorConsultaDto = {
    cuentaCodigo: null,
    cuentaDesde: null,
    cuentaHasta: null,
    ejercicio: new Date().getFullYear(),
    periodo: null,
    fechaDesde: null,
    fechaHasta: null,
    sucursalId: null,
    centroCostoId: null,
    terceroId: null,
    monedaCodigo: 'PEN',
  };

  resultado: LibroMayorRespuestaDto | null = null;
  cargando = false;
  mensajeError = '';

  ngOnInit(): void {
    this.consultar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = '';
          this.resultado = null;
          this.cdr.detectChanges();
        }),
        switchMap(() =>
          this.librosService.consultarLibroMayor(this.filtros).pipe(
            catchError((err) => {
              this.resultado = null;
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
      .subscribe((resp) => {
        this.resultado = resp;
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => {
        this.filtros.sucursalId = ctx.sucursalId;
        this.consultar();
      });
  }

  consultar(): void {
    this.consultar$.next();
  }

  limpiarFiltros(): void {
    this.filtros = {
      cuentaCodigo: null,
      cuentaDesde: null,
      cuentaHasta: null,
      ejercicio: new Date().getFullYear(),
      periodo: null,
      fechaDesde: null,
      fechaHasta: null,
      sucursalId: this.sucursalContext.sucursalConsultaEfectivaId(),
      centroCostoId: null,
      terceroId: null,
      monedaCodigo: 'PEN',
    };
    this.consultar();
  }
}
