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
  CuentaBancariaCrearDto,
  CuentaBancariaDto,
  CuentaBancariaEditarDto,
  CuentaBancariaEstadoDto,
  EntidadBancariaCrearDto,
  EntidadBancariaDto,
  EntidadBancariaEditarDto,
  EntidadBancariaEstadoDto,
} from '../../../../core/models/finanzas';
import { EntidadesBancariasService } from '../../../../core/services/finanzas/entidades-bancarias.service';
import { CuentasBancariasService } from '../../../../core/services/finanzas/cuentas-bancarias.service';
import { ErrorFinanzasService } from '../../../../core/services/finanzas/error-finanzas.service';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';

@Component({
  selector: 'app-maestros-bancarios',
  standalone: true,
  imports: [CommonModule, FormsModule, TieneRolDirective],
  templateUrl: './maestros-bancarios.html',
  styleUrl: './maestros-bancarios.css',
})
export class MaestrosBancarios implements OnInit {
  private readonly entidadesService = inject(EntidadesBancariasService);
  private readonly cuentasService = inject(CuentasBancariasService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  pestanaActiva: 'entidades' | 'cuentas' = 'entidades';

  entidades: EntidadBancariaDto[] = [];
  cuentas: CuentaBancariaDto[] = [];

  cargando = false;
  guardando = false;
  mensajeExito = '';
  mensajeError = '';
  errorConcurrencia = false;

  // Formulario entidad
  modoEdicionEntidad = false;
  entidadSeleccionada: EntidadBancariaDto | null = null;
  formEntidad: {
    codigo: string;
    nombre: string;
    ruc: string;
    paisCodigo: string;
  } = { codigo: '', nombre: '', ruc: '', paisCodigo: 'PER' };

  // Formulario cuenta
  modoEdicionCuenta = false;
  cuentaSeleccionada: CuentaBancariaDto | null = null;
  formCuenta: {
    entidadBancariaId: number;
    numeroCuenta: string;
    tipoCuentaCodigo: string;
    monedaCodigo: string;
    cci: string;
  } = {
    entidadBancariaId: 0,
    numeroCuenta: '',
    tipoCuentaCodigo: 'CORRIENTE',
    monedaCodigo: 'PEN',
    cci: '',
  };

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo(): void {
    this.cargando = true;
    this.mensajeError = '';
    this.errorConcurrencia = false;

    this.entidadesService.listar().subscribe({
      next: lista => {
        this.entidades = lista;
        this.cdr.detectChanges();
      },
      error: err => {
        this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
        this.cdr.detectChanges();
      },
    });

    this.cuentasService
      .listar()
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: lista => {
          this.cuentas = lista;
          this.cdr.detectChanges();
        },
        error: err => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  // --- ENTIDADES BANCARIAS ---
  nuevaEntidad(): void {
    this.modoEdicionEntidad = false;
    this.entidadSeleccionada = null;
    this.formEntidad = { codigo: '', nombre: '', ruc: '', paisCodigo: 'PER' };
  }

  editarEntidad(e: EntidadBancariaDto): void {
    this.modoEdicionEntidad = true;
    this.entidadSeleccionada = e;
    this.formEntidad = {
      codigo: e.codigo,
      nombre: e.nombre,
      ruc: e.ruc || '',
      paisCodigo: e.paisCodigo || 'PER',
    };
  }

  guardarEntidad(): void {
    if (!this.formEntidad.codigo.trim() || !this.formEntidad.nombre.trim() || this.guardando) {
      return;
    }

    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    if (this.modoEdicionEntidad && this.entidadSeleccionada) {
      const dto: EntidadBancariaEditarDto = {
        codigo: this.formEntidad.codigo.trim(),
        nombre: this.formEntidad.nombre.trim(),
        ruc: this.formEntidad.ruc.trim() || undefined,
        paisCodigo: this.formEntidad.paisCodigo.trim() || undefined,
        rowVersion: this.entidadSeleccionada.rowVersion,
      };

      this.entidadesService
        .actualizar(this.entidadSeleccionada.entidadBancariaId, dto)
        .pipe(finalize(() => { this.guardando = false; this.cdr.detectChanges(); }))
        .subscribe({
          next: () => {
            this.mensajeExito = 'Entidad bancaria actualizada exitosamente.';
            this.nuevaEntidad();
            this.cargarTodo();
          },
          error: (err: any) => {
            if (err.status === 409) {
              this.errorConcurrencia = true;
              this.mensajeError = 'La entidad bancaria fue modificada por otro usuario.';
            } else {
              this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
            }
          },
        });
    } else {
      const dto: EntidadBancariaCrearDto = {
        codigo: this.formEntidad.codigo.trim(),
        nombre: this.formEntidad.nombre.trim(),
        ruc: this.formEntidad.ruc.trim() || undefined,
        paisCodigo: this.formEntidad.paisCodigo.trim() || undefined,
      };

      this.entidadesService
        .crear(dto)
        .pipe(finalize(() => { this.guardando = false; this.cdr.detectChanges(); }))
        .subscribe({
          next: () => {
            this.mensajeExito = 'Entidad bancaria creada exitosamente.';
            this.nuevaEntidad();
            this.cargarTodo();
          },
          error: err => {
            this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          },
        });
    }
  }

  cambiarEstadoEntidad(e: EntidadBancariaDto): void {
    const dto: EntidadBancariaEstadoDto = {
      habilitado: !e.habilitado,
      rowVersion: e.rowVersion,
    };

    this.entidadesService.cambiarEstado(e.entidadBancariaId, dto).subscribe({
      next: () => {
        this.mensajeExito = `Entidad ${e.nombre} ${dto.habilitado ? 'habilitada' : 'deshabilitada'} correctamente.`;
        this.cargarTodo();
      },
      error: err => {
        if (err.status === 409) {
          this.errorConcurrencia = true;
          this.mensajeError = 'El RowVersion de la entidad bancaria está desactualizado.';
        } else {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
        }
      },
    });
  }

  // --- CUENTAS BANCARIAS ---
  nuevaCuenta(): void {
    this.modoEdicionCuenta = false;
    this.cuentaSeleccionada = null;
    this.formCuenta = {
      entidadBancariaId: this.entidades[0]?.entidadBancariaId || 0,
      numeroCuenta: '',
      tipoCuentaCodigo: 'CORRIENTE',
      monedaCodigo: 'PEN',
      cci: '',
    };
  }

  editarCuenta(c: CuentaBancariaDto): void {
    this.modoEdicionCuenta = true;
    this.cuentaSeleccionada = c;
    this.formCuenta = {
      entidadBancariaId: c.entidadBancariaId,
      numeroCuenta: '',
      tipoCuentaCodigo: c.tipoCuentaCodigo,
      monedaCodigo: c.monedaCodigo,
      cci: '',
    };
  }

  guardarCuenta(): void {
    if (!this.formCuenta.entidadBancariaId || !this.formCuenta.numeroCuenta.trim() || this.guardando) {
      return;
    }

    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    if (this.modoEdicionCuenta && this.cuentaSeleccionada) {
      const dto: CuentaBancariaEditarDto = {
        entidadBancariaId: Number(this.formCuenta.entidadBancariaId),
        numeroCuenta: this.formCuenta.numeroCuenta.trim(),
        tipoCuentaCodigo: this.formCuenta.tipoCuentaCodigo,
        monedaCodigo: this.formCuenta.monedaCodigo,
        cci: this.formCuenta.cci.trim() || undefined,
        rowVersion: this.cuentaSeleccionada.rowVersion,
      };

      this.cuentasService
        .actualizar(this.cuentaSeleccionada.cuentaBancariaId, dto)
        .pipe(finalize(() => { this.guardando = false; this.cdr.detectChanges(); }))
        .subscribe({
          next: () => {
            this.mensajeExito = 'Cuenta bancaria actualizada exitosamente.';
            this.nuevaCuenta();
            this.cargarTodo();
          },
          error: (err: any) => {
            if (err.status === 409) {
              this.errorConcurrencia = true;
              this.mensajeError = 'La cuenta bancaria fue modificada concurrentemente.';
            } else {
              this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
            }
          },
        });
    } else {
      const dto: CuentaBancariaCrearDto = {
        entidadBancariaId: Number(this.formCuenta.entidadBancariaId),
        numeroCuenta: this.formCuenta.numeroCuenta.trim(),
        tipoCuentaCodigo: this.formCuenta.tipoCuentaCodigo,
        monedaCodigo: this.formCuenta.monedaCodigo,
        cci: this.formCuenta.cci.trim() || undefined,
      };

      this.cuentasService
        .crear(dto)
        .pipe(finalize(() => { this.guardando = false; this.cdr.detectChanges(); }))
        .subscribe({
          next: () => {
            this.mensajeExito = 'Cuenta bancaria creada exitosamente.';
            this.nuevaCuenta();
            this.cargarTodo();
          },
          error: err => {
            this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          },
        });
    }
  }

  cambiarEstadoCuenta(c: CuentaBancariaDto): void {
    const dto: CuentaBancariaEstadoDto = {
      habilitado: !c.habilitado,
      rowVersion: c.rowVersion,
    };

    this.cuentasService.cambiarEstado(c.cuentaBancariaId, dto).subscribe({
      next: () => {
        this.mensajeExito = `Cuenta bancaria ${dto.habilitado ? 'habilitada' : 'deshabilitada'} correctamente.`;
        this.cargarTodo();
      },
      error: err => {
        if (err.status === 409) {
          this.errorConcurrencia = true;
          this.mensajeError = 'El RowVersion de la cuenta bancaria está desactualizado.';
        } else {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
        }
      },
    });
  }
}
