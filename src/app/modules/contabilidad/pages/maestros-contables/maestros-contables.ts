import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import {
  CuentaContableCrearDto,
  CuentaContableDto,
  CuentaContableEditarDto,
  CuentaContableEstadoDto,
  EstadoPeriodoContable,
  NaturalezaCuentaContable,
  ParametrizacionContableCrearDto,
  ParametrizacionContableDto,
  ParametrizacionContableEditarDto,
  ParametrizacionContableEstadoDto,
  PeriodoContableCrearDto,
  PeriodoContableDto,
  PeriodoContableEstadoDto,
} from '../../../../core/models/finanzas';
import { CuentasContablesService } from '../../../../core/services/finanzas/cuentas-contables.service';
import { PeriodosContablesService } from '../../../../core/services/finanzas/periodos-contables.service';
import { ParametrizacionesContablesService } from '../../../../core/services/finanzas/parametrizaciones-contables.service';
import { ErrorFinanzasService } from '../../../../core/services/finanzas/error-finanzas.service';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';

@Component({
  selector: 'app-maestros-contables',
  standalone: true,
  imports: [CommonModule, FormsModule, TieneRolDirective],
  templateUrl: './maestros-contables.html',
  styleUrl: './maestros-contables.css',
})
export class MaestrosContables implements OnInit {
  private readonly cuentasContablesService = inject(CuentasContablesService);
  private readonly periodosService = inject(PeriodosContablesService);
  private readonly parametrizacionesService = inject(ParametrizacionesContablesService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  pestanaActiva: 'plan' | 'periodos' | 'parametrizacion' = 'plan';

  cuentas: CuentaContableDto[] = [];
  periodos: PeriodoContableDto[] = [];
  parametrizaciones: ParametrizacionContableDto[] = [];

  cargando = false;
  guardando = false;
  mensajeExito = '';
  mensajeError = '';
  errorConcurrencia = false;

  // Form Cuenta Contable
  modoEdicionCuenta = false;
  cuentaSeleccionada: CuentaContableDto | null = null;
  formCuenta: {
    codigo: string;
    nombre: string;
    naturalezaCodigo: NaturalezaCuentaContable;
    permiteMovimiento: boolean;
  } = {
    codigo: '',
    nombre: '',
    naturalezaCodigo: 'ACREEDORA',
    permiteMovimiento: true,
  };

  // Form Periodo
  formPeriodo: {
    anio: number;
    mes: number;
  } = {
    anio: new Date().getFullYear(),
    mes: new Date().getMonth() + 1,
  };

  // Form Parametrizacion
  modoEdicionParam = false;
  paramSeleccionada: ParametrizacionContableDto | null = null;
  formParam: {
    tipoOperacionCodigo: string;
    tipoMovimientoCodigo: string;
    cuentaDebeId: number;
    cuentaHaberId: number;
    monedaCodigo: string;
    fechaInicio: string;
  } = {
    tipoOperacionCodigo: 'PAGO_PROVEEDOR',
    tipoMovimientoCodigo: '',
    cuentaDebeId: 0,
    cuentaHaberId: 0,
    monedaCodigo: 'PEN',
    fechaInicio: new Date().toISOString().substring(0, 10),
  };

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo(): void {
    this.cargando = true;
    this.mensajeError = '';
    this.errorConcurrencia = false;

    this.cuentasContablesService.listar().subscribe({
      next: lista => {
        this.cuentas = lista;
        this.cdr.detectChanges();
      },
      error: err => {
        this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
        this.cdr.detectChanges();
      },
    });

    this.periodosService.listar().subscribe({
      next: lista => {
        this.periodos = lista;
        this.cdr.detectChanges();
      },
      error: err => {
        this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
        this.cdr.detectChanges();
      },
    });

    this.parametrizacionesService
      .listar()
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: lista => {
          this.parametrizaciones = lista;
          this.cdr.detectChanges();
        },
        error: err => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  // --- CUENTAS CONTABLES ---
  nuevaCuenta(): void {
    this.modoEdicionCuenta = false;
    this.cuentaSeleccionada = null;
    this.formCuenta = {
      codigo: '',
      nombre: '',
      naturalezaCodigo: 'ACREEDORA',
      permiteMovimiento: true,
    };
  }

  editarCuenta(c: CuentaContableDto): void {
    this.modoEdicionCuenta = true;
    this.cuentaSeleccionada = c;
    this.formCuenta = {
      codigo: c.codigo,
      nombre: c.nombre,
      naturalezaCodigo: c.naturalezaCodigo,
      permiteMovimiento: c.permiteMovimiento,
    };
  }

  guardarCuenta(): void {
    if (!this.formCuenta.codigo.trim() || !this.formCuenta.nombre.trim() || this.guardando) {
      return;
    }

    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    if (this.modoEdicionCuenta && this.cuentaSeleccionada) {
      const dto: CuentaContableEditarDto = {
        codigo: this.formCuenta.codigo.trim(),
        nombre: this.formCuenta.nombre.trim(),
        naturalezaCodigo: this.formCuenta.naturalezaCodigo,
        permiteMovimiento: this.formCuenta.permiteMovimiento,
        rowVersion: this.cuentaSeleccionada.rowVersion,
      };

      this.cuentasContablesService
        .actualizar(this.cuentaSeleccionada.cuentaContableId, dto)
        .pipe(finalize(() => { this.guardando = false; this.cdr.detectChanges(); }))
        .subscribe({
          next: () => {
            this.mensajeExito = 'Cuenta contable actualizada correctamente.';
            this.nuevaCuenta();
            this.cargarTodo();
          },
          error: (err: any) => {
            if (err.status === 409) {
              this.errorConcurrencia = true;
              this.mensajeError = 'La cuenta contable fue modificada concurrentemente.';
            } else {
              this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
            }
          },
        });
    } else {
      const dto: CuentaContableCrearDto = {
        codigo: this.formCuenta.codigo.trim(),
        nombre: this.formCuenta.nombre.trim(),
        naturalezaCodigo: this.formCuenta.naturalezaCodigo,
        permiteMovimiento: this.formCuenta.permiteMovimiento,
      };

      this.cuentasContablesService
        .crear(dto)
        .pipe(finalize(() => { this.guardando = false; this.cdr.detectChanges(); }))
        .subscribe({
          next: () => {
            this.mensajeExito = 'Cuenta contable creada correctamente.';
            this.nuevaCuenta();
            this.cargarTodo();
          },
          error: err => {
            this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          },
        });
    }
  }

  cambiarEstadoCuenta(c: CuentaContableDto): void {
    const dto: CuentaContableEstadoDto = {
      habilitado: !c.habilitado,
      rowVersion: c.rowVersion,
    };

    this.cuentasContablesService.cambiarEstado(c.cuentaContableId, dto).subscribe({
      next: () => {
        this.mensajeExito = `Cuenta ${c.codigo} ${dto.habilitado ? 'habilitada' : 'deshabilitada'} correctamente.`;
        this.cargarTodo();
      },
      error: err => {
        if (err.status === 409) {
          this.errorConcurrencia = true;
          this.mensajeError = 'RowVersion desactualizado en la cuenta contable.';
        } else {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
        }
      },
    });
  }

  // --- PERIODOS CONTABLES ---
  crearPeriodo(): void {
    if (!this.formPeriodo.anio || !this.formPeriodo.mes || this.guardando) {
      return;
    }

    const dto: PeriodoContableCrearDto = {
      anio: Number(this.formPeriodo.anio),
      mes: Number(this.formPeriodo.mes),
      estado: 'Abierto',
    };

    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.periodosService
      .crear(dto)
      .pipe(finalize(() => { this.guardando = false; this.cdr.detectChanges(); }))
      .subscribe({
        next: () => {
          this.mensajeExito = `Periodo ${dto.mes}/${dto.anio} abierto con éxito.`;
          this.cargarTodo();
        },
        error: err => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
        },
      });
  }

  alternarEstadoPeriodo(p: PeriodoContableDto): void {
    const nuevoEstado: EstadoPeriodoContable = p.estado === 'Abierto' ? 'Cerrado' : 'Abierto';
    const dto: PeriodoContableEstadoDto = {
      estado: nuevoEstado,
      rowVersion: p.rowVersion,
    };

    this.periodosService.cambiarEstado(p.periodoContableId, dto).subscribe({
      next: () => {
        this.mensajeExito = `Periodo ${p.mes}/${p.anio} actualizado a estado '${nuevoEstado}'.`;
        this.cargarTodo();
      },
      error: err => {
        if (err.status === 409) {
          this.errorConcurrencia = true;
          this.mensajeError =
            'Conflicto al cambiar estado del periodo: existen asientos no contabilizados o el periodo ya fue modificado.';
        } else {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
        }
      },
    });
  }

  // --- PARAMETRIZACIÓN CONTABLE ---
  nuevaParam(): void {
    this.modoEdicionParam = false;
    this.paramSeleccionada = null;
    this.formParam = {
      tipoOperacionCodigo: 'PAGO_PROVEEDOR',
      tipoMovimientoCodigo: '',
      cuentaDebeId: this.cuentas[0]?.cuentaContableId || 0,
      cuentaHaberId: this.cuentas[1]?.cuentaContableId || 0,
      monedaCodigo: 'PEN',
      fechaInicio: new Date().toISOString().substring(0, 10),
    };
  }

  editarParam(p: ParametrizacionContableDto): void {
    this.modoEdicionParam = true;
    this.paramSeleccionada = p;
    this.formParam = {
      tipoOperacionCodigo: p.tipoOperacionCodigo,
      tipoMovimientoCodigo: p.tipoMovimientoCodigo || '',
      cuentaDebeId: p.cuentaDebeId,
      cuentaHaberId: p.cuentaHaberId,
      monedaCodigo: p.monedaCodigo,
      fechaInicio: p.fechaInicio.substring(0, 10),
    };
  }

  guardarParam(): void {
    if (!this.formParam.cuentaDebeId || !this.formParam.cuentaHaberId || this.guardando) {
      return;
    }

    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    if (this.modoEdicionParam && this.paramSeleccionada) {
      const dto: ParametrizacionContableEditarDto = {
        tipoOperacionCodigo: this.formParam.tipoOperacionCodigo,
        tipoMovimientoCodigo: this.formParam.tipoMovimientoCodigo || null,
        cuentaDebeId: Number(this.formParam.cuentaDebeId),
        cuentaHaberId: Number(this.formParam.cuentaHaberId),
        monedaCodigo: this.formParam.monedaCodigo,
        fechaInicio: this.formParam.fechaInicio,
        rowVersion: this.paramSeleccionada.rowVersion,
      };

      this.parametrizacionesService
        .actualizar(this.paramSeleccionada.parametrizacionContableId, dto)
        .pipe(finalize(() => { this.guardando = false; this.cdr.detectChanges(); }))
        .subscribe({
          next: () => {
            this.mensajeExito = 'Parametrización contable actualizada exitosamente.';
            this.nuevaParam();
            this.cargarTodo();
          },
          error: (err: any) => {
            if (err.status === 409) {
              this.errorConcurrencia = true;
              this.mensajeError = 'La parametrización contable cambió de RowVersion concurrentemente.';
            } else {
              this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
            }
          },
        });
    } else {
      const dto: ParametrizacionContableCrearDto = {
        tipoOperacionCodigo: 'PAGO_PROVEEDOR',
        tipoMovimientoCodigo: this.formParam.tipoMovimientoCodigo || null,
        cuentaDebeId: Number(this.formParam.cuentaDebeId),
        cuentaHaberId: Number(this.formParam.cuentaHaberId),
        monedaCodigo: this.formParam.monedaCodigo,
        fechaInicio: this.formParam.fechaInicio,
      };

      this.parametrizacionesService
        .crear(dto)
        .pipe(finalize(() => { this.guardando = false; this.cdr.detectChanges(); }))
        .subscribe({
          next: () => {
            this.mensajeExito = 'Parametrización contable creada exitosamente para PAGO_PROVEEDOR.';
            this.nuevaParam();
            this.cargarTodo();
          },
          error: err => {
            this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          },
        });
    }
  }

  cambiarEstadoParam(p: ParametrizacionContableDto): void {
    const dto: ParametrizacionContableEstadoDto = {
      habilitado: !p.habilitado,
      rowVersion: p.rowVersion,
    };

    this.parametrizacionesService.cambiarEstado(p.parametrizacionContableId, dto).subscribe({
      next: () => {
        this.mensajeExito = `Parametrización ${dto.habilitado ? 'habilitada' : 'deshabilitada'} correctamente.`;
        this.cargarTodo();
      },
      error: err => {
        if (err.status === 409) {
          this.errorConcurrencia = true;
          this.mensajeError = 'El RowVersion de la parametrización contable está desactualizado.';
        } else {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
        }
      },
    });
  }
}
