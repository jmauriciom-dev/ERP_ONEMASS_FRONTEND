import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { MATRIZ_ACCESO_FASE3 } from '../../../../../core/config/acceso.config';
import { SucursalCatalogo } from '../../../../../core/models/compras/catalogos';
import {
  CrearTransferenciaBancariaDto,
  CuentaBancariaDto,
  TransferenciaBancariaDto,
} from '../../../../../core/models/finanzas';
import { AuthService } from '../../../../../core/services/auth';
import { CatalogosService } from '../../../../../core/services/compras/catalogos.service';
import {
  BancosTesoreriaService,
  CuentasBancariasService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { ContextoSucursalFinanzasService } from '../../../../../core/services/finanzas/contexto-sucursal-finanzas.service';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import {
  etiquetaCuentaBancaria,
  exportarTablaCsv,
  fechaHoyIso,
  normalizarReferencia,
} from '../../../../../shared/utils/finanzas-fase3.util';

@Component({
  selector: 'app-transferencias-bancarias',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './transferencias-bancarias.html',
})
export class TransferenciasBancarias implements OnInit {
  private readonly bancosService = inject(BancosTesoreriaService);
  private readonly cuentasService = inject(CuentasBancariasService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly contextoSucursal = inject(ContextoSucursalFinanzasService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly etiquetaCuenta = etiquetaCuentaBancaria;
  readonly rolesCrear = [...MATRIZ_ACCESO_FASE3.TRANSFERENCIAS_CREAR];
  readonly rolesAutorizar = [...MATRIZ_ACCESO_FASE3.TRANSFERENCIAS_AUTORIZAR];
  readonly rolesEjecutar = [...MATRIZ_ACCESO_FASE3.TRANSFERENCIAS_EJECUTAR];

  transferencias: TransferenciaBancariaDto[] = [];
  cuentasBancarias: CuentaBancariaDto[] = [];
  sucursales: SucursalCatalogo[] = [];
  seleccionada: TransferenciaBancariaDto | null = null;

  cargando = false;
  procesando = false;
  confirmandoCreacion = false;
  confirmandoAccion: 'autorizar' | 'ejecutar' | null = null;
  errorConcurrencia = false;
  mensajeError = '';
  mensajeExito = '';

  form = {
    cuentaOrigenId: null as number | null,
    cuentaDestinoId: null as number | null,
    sucursalOrigenId: null as number | null,
    sucursalDestinoId: null as number | null,
    fecha: fechaHoyIso(),
    importeOrigen: null as number | null,
    tipoCambio: null as number | null,
    referencia: '',
    concepto: '',
  };

  ngOnInit(): void {
    const suc = this.contextoSucursal.sucursalActivaId();
    if (suc && suc > 0) {
      this.form.sucursalOrigenId = suc;
      this.form.sucursalDestinoId = suc;
    }
    this.cargarDatos();
  }

  get usuarioActualId(): number | null {
    return this.auth.usuario()?.usuarioId ?? null;
  }

  get cuentasActivas(): CuentaBancariaDto[] {
    return this.cuentasBancarias.filter((c) => c.habilitado);
  }

  get cuentaOrigen(): CuentaBancariaDto | null {
    return this.cuentasActivas.find((c) => c.cuentaBancariaId === Number(this.form.cuentaOrigenId)) ?? null;
  }

  get cuentaDestino(): CuentaBancariaDto | null {
    return this.cuentasActivas.find((c) => c.cuentaBancariaId === Number(this.form.cuentaDestinoId)) ?? null;
  }

  get mismaCuentaSeleccionada(): boolean {
    return Boolean(
      this.form.cuentaOrigenId &&
        this.form.cuentaDestinoId &&
        Number(this.form.cuentaOrigenId) === Number(this.form.cuentaDestinoId),
    );
  }

  get monedasDiferentes(): boolean {
    return Boolean(
      this.cuentaOrigen &&
        this.cuentaDestino &&
        this.cuentaOrigen.monedaCodigo !== this.cuentaDestino.monedaCodigo,
    );
  }

  get sinAlcanceOrigen(): boolean {
    if (!this.form.sucursalOrigenId) return false;
    return !this.contextoSucursal.puedeOperarSucursal(Number(this.form.sucursalOrigenId));
  }

  get sinAlcanceDestino(): boolean {
    if (!this.form.sucursalDestinoId) return false;
    return !this.contextoSucursal.puedeOperarSucursal(Number(this.form.sucursalDestinoId));
  }

  get sucursalesOperables(): { sucursalId: number; etiqueta: string }[] {
    const autorizadas = this.contextoSucursal.sucursales();
    if (autorizadas.length > 0 && !this.contextoSucursal.tieneAlcanceGlobalOperacion()) {
      return autorizadas
        .filter((s) => s.puedeOperar)
        .map((s) => ({ sucursalId: s.sucursalId, etiqueta: `${s.codigo} - ${s.nombre}` }));
    }
    return this.sucursales
      .filter((s) => s.activo)
      .map((s) => ({ sucursalId: s.id, etiqueta: `${s.codigo} - ${s.nombre}` }));
  }

  get erroresFormulario(): string[] {
    const errs: string[] = [];
    if (!this.form.cuentaOrigenId || !this.form.cuentaDestinoId) {
      errs.push('Selecciona cuenta origen y cuenta destino.');
    }
    if (this.mismaCuentaSeleccionada) {
      errs.push('La cuenta bancaria de origen y destino deben ser distintas.');
    }
    if (!this.form.sucursalOrigenId || !this.form.sucursalDestinoId) {
      errs.push('Selecciona sucursal origen y destino.');
    }
    if (!this.form.importeOrigen || Number(this.form.importeOrigen) <= 0) {
      errs.push('El importe origen debe ser mayor a 0.00.');
    }
    if (this.monedasDiferentes && (!this.form.tipoCambio || Number(this.form.tipoCambio) <= 0)) {
      errs.push('El tipo de cambio es obligatorio cuando las cuentas tienen monedas diferentes.');
    }
    if (normalizarReferencia(this.form.referencia).length < 2) {
      errs.push('Ingresa una referencia válida.');
    }
    if (this.form.concepto.trim().length < 2) {
      errs.push('Ingresa el concepto de la transferencia.');
    }
    return errs;
  }

  get formularioValido(): boolean {
    return this.erroresFormulario.length === 0;
  }

  cargarDatos(): void {
    this.cargando = true;
    this.mensajeError = '';
    this.errorConcurrencia = false;

    forkJoin({
      transferencias: this.bancosService.listarTransferencias().pipe(catchError(() => of([]))),
      cuentas: this.cuentasService.listar().pipe(catchError(() => of([]))),
      sucursales: this.catalogosService.sucursales().pipe(catchError(() => of([]))),
    })
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (res) => {
          this.transferencias = res.transferencias;
          this.cuentasBancarias = res.cuentas;
          this.sucursales = res.sucursales;

          if (this.seleccionada) {
            this.seleccionada =
              this.transferencias.find(
                (t) => t.transferenciaBancariaId === this.seleccionada?.transferenciaBancariaId,
              ) ?? null;
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  crearTransferencia(): void {
    if (!this.formularioValido || this.procesando) return;

    const dto: CrearTransferenciaBancariaDto = {
      cuentaOrigenId: Number(this.form.cuentaOrigenId),
      cuentaDestinoId: Number(this.form.cuentaDestinoId),
      sucursalOrigenId: Number(this.form.sucursalOrigenId),
      sucursalDestinoId: Number(this.form.sucursalDestinoId),
      fecha: this.form.fecha || null,
      tipoCambio: this.monedasDiferentes ? Number(this.form.tipoCambio) : null,
      importeOrigen: Number(this.form.importeOrigen),
      importeDestino: null,
      referencia: normalizarReferencia(this.form.referencia),
      concepto: this.form.concepto.trim(),
    };

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.bancosService
      .crearTransferencia(dto)
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoCreacion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (creada) => {
          this.transferencias = [creada, ...this.transferencias];
          this.seleccionada = creada;
          this.form.importeOrigen = null;
          this.form.referencia = '';
          this.form.concepto = '';
          this.mensajeExito = `Transferencia ${creada.codigo} registrada en estado ${creada.estado}.`;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  bloqueadaAutorizarSod(t: TransferenciaBancariaDto): boolean {
    return Boolean(this.usuarioActualId && t.creadoPorUsuarioId === this.usuarioActualId);
  }

  bloqueadaEjecutarSod(t: TransferenciaBancariaDto): boolean {
    return Boolean(
      this.usuarioActualId &&
        (t.creadoPorUsuarioId === this.usuarioActualId ||
          t.autorizadoPorUsuarioId === this.usuarioActualId),
    );
  }

  autorizarTransferencia(): void {
    if (!this.seleccionada || this.procesando || this.bloqueadaAutorizarSod(this.seleccionada)) return;
    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.bancosService
      .autorizarTransferencia(this.seleccionada.transferenciaBancariaId, {
        rowVersion: this.seleccionada.rowVersion,
      })
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoAccion = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (actualizada) => {
          this.actualizarTransferenciaEnLista(actualizada);
          this.mensajeExito = `Transferencia ${actualizada.codigo} autorizada.`;
          this.cdr.detectChanges();
        },
        error: (err) => {
          const det = this.errorService.procesarError(err);
          this.mensajeError = det.mensaje;
          this.errorConcurrencia = det.esConflictoRowVersion;
          this.cdr.detectChanges();
        },
      });
  }

  ejecutarTransferencia(): void {
    if (!this.seleccionada || this.procesando || this.bloqueadaEjecutarSod(this.seleccionada)) return;
    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.bancosService
      .ejecutarTransferencia(this.seleccionada.transferenciaBancariaId, {
        rowVersion: this.seleccionada.rowVersion,
      })
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoAccion = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (actualizada) => {
          this.actualizarTransferenciaEnLista(actualizada);
          this.mensajeExito = `Transferencia ${actualizada.codigo} ejecutada correctamente.`;
          this.cdr.detectChanges();
        },
        error: (err) => {
          const det = this.errorService.procesarError(err);
          this.mensajeError = det.mensaje;
          this.errorConcurrencia = det.esConflictoRowVersion;
          this.cdr.detectChanges();
        },
      });
  }

  nombreCuenta(id: number): string {
    const cb = this.cuentasBancarias.find((c) => c.cuentaBancariaId === id);
    return cb ? this.etiquetaCuenta(cb) : `Cuenta #${id}`;
  }

  nombreSucursal(id: number): string {
    return this.sucursales.find((s) => s.id === id)?.codigo ?? `#${id}`;
  }

  puedeContabilizar(): boolean {
    return this.auth.tieneRol('CONTADOR', 'CONTADOR_GENERAL', 'ACCESO_GENERAL_PRUEBAS');
  }

  exportarCsv(): void {
    exportarTablaCsv(
      ['Código', 'Fecha', 'Cuenta Origen', 'Cuenta Destino', 'Suc. Origen', 'Suc. Destino', 'Importe Origen', 'Importe Destino', 'TC', 'Referencia', 'Estado'],
      this.transferencias.map((t) => [
        t.codigo,
        t.fecha,
        this.nombreCuenta(t.cuentaOrigenId),
        this.nombreCuenta(t.cuentaDestinoId),
        this.nombreSucursal(t.sucursalOrigenId),
        this.nombreSucursal(t.sucursalDestinoId),
        `${t.monedaOrigenCodigo} ${t.importeOrigen.toFixed(2)}`,
        `${t.monedaDestinoCodigo} ${t.importeDestino.toFixed(2)}`,
        t.tipoCambio.toFixed(4),
        t.referencia,
        t.estado,
      ]),
      'transferencias-bancarias.csv',
    );
  }

  private actualizarTransferenciaEnLista(actualizada: TransferenciaBancariaDto): void {
    this.seleccionada = actualizada;
    this.transferencias = this.transferencias.map((t) =>
      t.transferenciaBancariaId === actualizada.transferenciaBancariaId ? actualizada : t,
    );
  }
}
