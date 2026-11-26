import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { MATRIZ_ACCESO_FASE4A } from '../../../../../../core/config/acceso.config';
import {
  ConciliacionBancariaResumenDto,
  CrearConciliacionBancariaDto,
  CuentaBancariaDto,
  EstadoConciliacionBancaria,
  FiltroConciliacionesBancarias,
} from '../../../../../../core/models/finanzas';
import {
  ConciliacionBancariaService,
  CuentasBancariasService,
  ErrorFinanzasService,
} from '../../../../../../core/services/finanzas';
import { AuthService } from '../../../../../../core/services/auth';
import { TieneRolDirective } from '../../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../../shared/pipes/formato-moneda.pipe';
import {
  enmascararCuentaConciliacion,
  etiquetaCuentaConciliacion,
  formatearPeriodoConciliacion,
  MESES_CONCILIACION,
} from '../../../../../../shared/utils/conciliacion-bancaria.util';
import { obtenerClaseBadgeEstado } from '../../../../../../shared/utils/estado-estilo';
import { ConciliacionNuevaForm } from '../components/conciliacion-nueva-form/conciliacion-nueva-form';

@Component({
  selector: 'app-conciliacion-bancaria-lista',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    TieneRolDirective,
    FormatoMonedaPipe,
    ConciliacionNuevaForm,
  ],
  templateUrl: './conciliacion-bancaria-lista.html',
  styleUrl: './conciliacion-bancaria-lista.css',
})
export class ConciliacionBancariaLista implements OnInit {
  private readonly conciliacionService = inject(ConciliacionBancariaService);
  private readonly cuentasService = inject(CuentasBancariasService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly rolesEscritura = [...MATRIZ_ACCESO_FASE4A.CONCILIACION_ESCRITURA];
  readonly meses = MESES_CONCILIACION;
  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly formatearPeriodo = formatearPeriodoConciliacion;
  readonly enmascararCuenta = enmascararCuentaConciliacion;

  conciliaciones: ConciliacionBancariaResumenDto[] = [];
  cuentasBancarias: CuentaBancariaDto[] = [];

  filtros: FiltroConciliacionesBancarias = {
    cuentaBancariaId: null,
    anio: null,
    mes: null,
    estado: '',
  };

  cargando = false;
  procesandoCreacion = false;
  mostrarFormularioNuevo = false;
  mensajeError = '';
  mensajeErrorCreacion = '';
  mensajeExito = '';

  ngOnInit(): void {
    this.cargarInicial();
  }

  get puedeOperar(): boolean {
    return this.auth.tieneRol(...MATRIZ_ACCESO_FASE4A.CONCILIACION_ESCRITURA);
  }

  get totalConciliaciones(): number {
    return this.conciliaciones.length;
  }

  get totalAbiertas(): number {
    return this.conciliaciones.filter((c) => c.estado !== 'Cerrada').length;
  }

  get totalCerradas(): number {
    return this.conciliaciones.filter((c) => c.estado === 'Cerrada').length;
  }

  etiquetaCuenta(cuenta: CuentaBancariaDto): string {
    return etiquetaCuentaConciliacion(
      cuenta.entidadBancariaNombre,
      cuenta.numeroCuentaEnmascarado,
      cuenta.monedaCodigo,
    );
  }

  cargarInicial(): void {
    this.cargando = true;
    this.mensajeError = '';

    forkJoin({
      conciliaciones: this.conciliacionService.listar(this.filtros),
      cuentas: this.cuentasService.listar().pipe(catchError(() => of([]))),
    })
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (res) => {
          this.conciliaciones = res.conciliaciones;
          this.cuentasBancarias = res.cuentas;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  consultar(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.conciliacionService
      .listar(this.filtros)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (lista) => {
          this.conciliaciones = lista;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  limpiarFiltros(): void {
    this.filtros = {
      cuentaBancariaId: null,
      anio: null,
      mes: null,
      estado: '',
    };
    this.consultar();
  }

  abrirNuevaConciliacion(): void {
    this.mensajeErrorCreacion = '';
    this.mostrarFormularioNuevo = !this.mostrarFormularioNuevo;
  }

  crearConciliacion(dto: CrearConciliacionBancariaDto): void {
    if (this.procesandoCreacion || !this.puedeOperar) return;
    this.procesandoCreacion = true;
    this.mensajeErrorCreacion = '';
    this.mensajeError = '';
    this.mensajeExito = '';

    this.conciliacionService
      .crear(dto)
      .pipe(
        finalize(() => {
          this.procesandoCreacion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (creada) => {
          this.mostrarFormularioNuevo = false;
          this.mensajeExito = `Conciliación ${creada.codigo} creada en estado ${creada.estado}.`;
          this.router.navigate(['/contabilidad/bancos/conciliacion', creada.conciliacionBancariaId]);
        },
        error: (err) => {
          this.mensajeErrorCreacion = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }
}
