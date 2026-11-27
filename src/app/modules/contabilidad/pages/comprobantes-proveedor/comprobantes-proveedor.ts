import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, Subject, switchMap, tap } from 'rxjs';
import { ComprobanteProveedorListaDto } from '../../../../core/models/finanzas';
import { ComprobantesProveedorService, ErrorFinanzasService } from '../../../../core/services/finanzas';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';

@Component({
  selector: 'app-comprobantes-proveedor',
  standalone: true,
  imports: [CommonModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './comprobantes-proveedor.html',
  styleUrl: './comprobantes-proveedor.css',
})
export class ComprobantesProveedor implements OnInit {
  private readonly comprobantesService = inject(ComprobantesProveedorService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<void>();
  private iniciado = false;

  comprobantes: ComprobanteProveedorListaDto[] = [];
  cargando = false;
  procesandoId: number | null = null;
  mensajeError = '';
  mensajeExito = '';
  requiereRecargar = false;

  ngOnInit(): void {
    this.iniciado = true;
    this.recargar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = '';
          this.requiereRecargar = false;
          this.comprobantes = [];
          this.cdr.detectChanges();
        }),
        switchMap(() =>
          this.comprobantesService.listar().pipe(
            catchError((error) => {
              const det = this.errorService.procesarError(error);
              this.mensajeError = det.mensaje;
              this.requiereRecargar = det.requiereRecargar;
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
        this.comprobantes = Array.isArray(respuesta) ? respuesta : [];
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.recargar$.next();
      });
  }

  listar(): void {
    if (this.iniciado) {
      this.recargar$.next();
      return;
    }

    this.cargando = true;
    this.mensajeError = '';
    this.requiereRecargar = false;
    this.comprobantes = [];

    this.comprobantesService
      .listar()
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (respuesta) => {
          this.comprobantes = Array.isArray(respuesta) ? respuesta : [];
          this.cdr.markForCheck();
        },
        error: (error) => {
          const det = this.errorService.procesarError(error);
          this.mensajeError = det.mensaje;
          this.requiereRecargar = det.requiereRecargar;
        },
      });
  }

  validarDocumento(id: number): void {
    if (this.procesandoId !== null) return;

    this.procesandoId = id;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.comprobantesService
      .validar(id)
      .pipe(
        finalize(() => {
          this.procesandoId = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: val => {
          this.mensajeExito = `Validación ejecutada exitosamente para el comprobante #${id}. Resultado: ${val.resultadoCodigo}`;
          this.listar();
        },
        error: error => {
          const det = this.errorService.procesarError(error);
          this.mensajeError = det.mensaje;
          this.requiereRecargar = det.requiereRecargar;
          this.cdr.detectChanges();
        },
      });
  }

  puedeGenerarCuentaPorPagar(c: ComprobanteProveedorListaDto): boolean {
    return (
      c.estadoValidacion === 'Validado' &&
      !c.tieneCuentaPorPagar &&
      this.procesandoId !== c.comprobanteProveedorId
    );
  }

  generarCxP(id: number): void {
    if (this.procesandoId !== null) return;

    this.procesandoId = id;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.comprobantesService
      .generarCuentaPorPagar(id)
      .pipe(
        finalize(() => {
          this.procesandoId = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: res => {
          this.mensajeExito = `Cuenta por pagar generada con éxito (Código: ${res.codigo}).`;
          this.listar();
        },
        error: error => {
          const det = this.errorService.procesarError(error);
          this.mensajeError = det.mensaje;
          this.requiereRecargar = det.requiereRecargar;
          this.cdr.detectChanges();
        },
      });
  }

  identificarComprobante(_indice: number, item: ComprobanteProveedorListaDto): number {
    return item.comprobanteProveedorId;
  }
}
