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
import { catchError, EMPTY, finalize, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';

import {
  CuentaBancariaDto,
  EjecucionOrdenPagoRespuestaDto,
  EjecutarOrdenPagoDto,
  GenerarOrdenPagoDto,
  GenerarOrdenPagoRespuestaDto,
  OrdenPagoDto,
  ProgramacionPagoDetalleRespuestaDto,
  ProgramacionPagoListaDto,
  ResultadoEjecucionBancaria,
} from '../../../../core/models/finanzas';
import { ProgramacionesPagoService } from '../../../../core/services/finanzas/programaciones-pago.service';
import { OrdenesPagoService } from '../../../../core/services/finanzas/ordenes-pago.service';
import { CuentasBancariasService } from '../../../../core/services/finanzas/cuentas-bancarias.service';
import { ErrorFinanzasService } from '../../../../core/services/finanzas/error-finanzas.service';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-ordenes-pago',
  standalone: true,
  imports: [CommonModule, FormsModule, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './ordenes-pago.html',
  styleUrl: './ordenes-pago.css',
})
export class OrdenesPago implements OnInit {
  private readonly programacionesService = inject(ProgramacionesPagoService);
  private readonly ordenesService = inject(OrdenesPagoService);
  private readonly cuentasBancariasService = inject(CuentasBancariasService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();

  readonly claseBadge = obtenerClaseBadgeEstado;

  programacionesAprobadas: ProgramacionPagoListaDto[] = [];
  cuentasBancarias: CuentaBancariaDto[] = [];
  programacionSeleccionada: ProgramacionPagoDetalleRespuestaDto | null = null;
  ordenGenerada: GenerarOrdenPagoRespuestaDto | null = null;
  ejecucionResultado: EjecucionOrdenPagoRespuestaDto | null = null;

  cuentaBancariaSeleccionadaId: number | null = null;

  // Formulario ejecución simulador académico
  resultadoSimulacion: ResultadoEjecucionBancaria = 'Confirmado';
  referenciaBancaria: string = '';
  codigoRespuesta: string = '00';
  mensajeRespuesta: string = 'Transacción bancaria procesada con éxito';
  importeConfirmado: number = 0;

  cargando = false;
  generandoOrden = false;
  ejecutandoBancario = false;
  mensajeExito = '';
  mensajeError = '';
  errorConcurrencia = false;

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () => Boolean(this.referenciaBancaria.trim()) && !this.ejecutandoBancario,
      this.destroyRef,
    );

    this.cuentasBancariasService.listar().subscribe({
      next: cuentas => {
        this.cuentasBancarias = cuentas.filter(c => c.habilitado);
        if (this.cuentasBancarias.length > 0 && !this.cuentaBancariaSeleccionadaId) {
          this.cuentaBancariaSeleccionadaId = this.cuentasBancarias[0].cuentaBancariaId;
        }
      },
      error: () => {
        this.cuentasBancarias = [];
      },
    });

    this.recargar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = '';
          this.mensajeExito = '';
          this.errorConcurrencia = false;
          this.programacionesAprobadas = [];
          this.programacionSeleccionada = null;
          this.ordenGenerada = null;
          this.ejecucionResultado = null;
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          this.programacionesService.listar(sucursalId).pipe(
            catchError((err) => {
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
      .subscribe((progs) => {
        this.programacionesAprobadas = progs.filter((p) =>
          ['Aprobada', 'EnEjecucion'].includes(p.estado),
        );
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => {
        this.recargar$.next(ctx.sucursalId);
      });
  }

  cargarDatos(): void {
    this.recargar$.next(this.sucursalContext.sucursalConsultaEfectivaId());
  }

  seleccionarProgramacion(prog: ProgramacionPagoListaDto): void {
    this.cargando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.ordenGenerada = null;
    this.ejecucionResultado = null;
    this.errorConcurrencia = false;

    this.programacionesService
      .obtenerPorId(prog.programacionPagoId)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: det => {
          this.programacionSeleccionada = det;
          this.importeConfirmado = det.importeTotal;
          this.referenciaBancaria = '';
          this.cdr.detectChanges();
        },
        error: err => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  generarOrden(): void {
    if (
      !this.programacionSeleccionada ||
      !this.cuentaBancariaSeleccionadaId ||
      this.generandoOrden
    ) {
      return;
    }

    const dto: GenerarOrdenPagoDto = {
      cuentaBancariaOrigenId: Number(this.cuentaBancariaSeleccionadaId),
      rowVersion: this.programacionSeleccionada.rowVersion,
    };

    this.generandoOrden = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.programacionesService
      .generarOrdenPago(this.programacionSeleccionada.programacionPagoId, dto)
      .pipe(
        finalize(() => {
          this.generandoOrden = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: resp => {
          this.ordenGenerada = resp;
          this.mensajeExito = resp.esExistente
            ? `Se recuperó la orden existente ${resp.codigo} sin duplicar.`
            : `Orden de pago ${resp.codigo} generada exitosamente.`;
          this.cdr.detectChanges();
        },
        error: err => {
          if (err.status === 409) {
            this.errorConcurrencia = true;
            this.mensajeError =
              'La programación fue modificada por otro usuario o su estado cambió. Recargue los datos.';
          } else {
            this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          }
          this.cdr.detectChanges();
        },
      });
  }

  ejecutarBancario(): void {
    if (!this.ordenGenerada || !this.referenciaBancaria.trim() || this.ejecutandoBancario) {
      return;
    }

    const refNormalizada = this.referenciaBancaria.trim().toUpperCase();

    const dto: EjecutarOrdenPagoDto = {
      resultado: this.resultadoSimulacion,
      referenciaBancaria: refNormalizada,
      codigoRespuesta: this.codigoRespuesta.trim() || '00',
      mensajeRespuesta: this.mensajeRespuesta.trim() || 'Ejecutado',
      importeConfirmado: Number(this.importeConfirmado),
      rowVersion: this.ordenGenerada.rowVersion,
    };

    this.ejecutandoBancario = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.ordenesService
      .ejecutar(this.ordenGenerada.ordenPagoId, dto)
      .pipe(
        finalize(() => {
          this.ejecutandoBancario = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: resp => {
          this.ejecucionResultado = resp;
          this.mensajeExito = resp.esExistente
            ? `La orden ya había sido ejecutada previamente con la referencia ${resp.referenciaBancaria} (Idempotente).`
            : `Ejecución bancaria confirmada. Se generó el Pago a Proveedor #${resp.pagoProveedorId || 'N/A'}.`;
          this.cargarDatos();
          this.cdr.detectChanges();
        },
        error: err => {
          if (err.status === 409) {
            this.errorConcurrencia = true;
            this.mensajeError =
              'Conflicto: la referencia bancaria ya fue utilizada en otra orden o la orden cambió su RowVersion.';
          } else {
            this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          }
          this.cdr.detectChanges();
        },
      });
  }

  recargar(): void {
    if (this.programacionSeleccionada) {
      this.seleccionarProgramacion({
        programacionPagoId: this.programacionSeleccionada.programacionPagoId,
      } as ProgramacionPagoListaDto);
    } else {
      this.cargarDatos();
    }
  }
}
