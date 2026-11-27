import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { MATRIZ_ACCESO_FASE5E } from '../../../../../../core/config/acceso.config';
import {
  CodigoLibroElectronico,
  ConciliacionLibrosElectronicosDto,
  ConfiguracionLibroElectronicoDto,
  EstadoGeneracionLibroElectronico,
  GeneracionLibroElectronicoDto,
  ObservacionLibroElectronicoDto,
  PrevalidacionLibroElectronicoDto,
  SistemaLibroElectronico,
} from '../../../../../../core/models/finanzas';
import { AuthService } from '../../../../../../core/services/auth';
import {
  ErrorFinanzasService,
  LibrosElectronicosService,
} from '../../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../../shared/pipes/formato-moneda.pipe';
import { formatearFechaPeru } from '../../../../../../shared/utils/asientos-manuales.util';
import {
  LIBROS_ELECTRONICOS_CATALOGO,
  badgeEstadoLibroElectronico,
  descargarArchivoBlob,
  transicionesPermitidasLibroElectronico,
  usuarioTienePermisoFase5,
} from '../../../../../../shared/utils/contabilidad-fase5.util';
import { fechaHoyIso } from '../../../../../../shared/utils/finanzas-fase3.util';

export type TabLibrosElectronicos = 'generaciones' | 'conciliacion' | 'configuracion';

@Component({
  selector: 'app-libros-electronicos-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './libros-electronicos-page.html',
  styleUrl: './libros-electronicos-page.css',
})
export class LibrosElectronicosPage implements OnInit {
  private readonly librosService = inject(LibrosElectronicosService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly rolesGeneracion = [...MATRIZ_ACCESO_FASE5E.LIBROS_ELECTRONICOS_GENERACION];
  readonly rolesConfiguracion = [...MATRIZ_ACCESO_FASE5E.LIBROS_ELECTRONICOS_CONFIGURACION];
  readonly catalogoLibros = LIBROS_ELECTRONICOS_CATALOGO;
  readonly badgeEstado = badgeEstadoLibroElectronico;
  readonly formatearFecha = formatearFechaPeru;

  tabActivo: TabLibrosElectronicos = 'generaciones';
  cargando = false;
  procesandoAccion = false;
  mensajeError: string | null = null;
  mensajeExito: string | null = null;
  requiereRecarga = false;

  anio = new Date().getFullYear();
  mes = new Date().getMonth() + 1;
  codigoLibroSeleccionado: CodigoLibroElectronico = '050100';

  prevalidacion: PrevalidacionLibroElectronicoDto | null = null;
  conciliacion: ConciliacionLibrosElectronicosDto | null = null;
  generaciones: GeneracionLibroElectronicoDto[] = [];
  generacionSeleccionada: GeneracionLibroElectronicoDto | null = null;
  observacionesDetalle: ObservacionLibroElectronicoDto[] = [];
  ultimoHashDescargado: {
    archivo: string;
    headerSha256: string | null;
    esperadoSha256: string;
    coincide: boolean;
  } | null = null;

  configuraciones: ConfiguracionLibroElectronicoDto[] = [];
  mostrarFormConfig = false;
  configEditandoId: number | null = null;
  configForm = this.crearConfigDefault();

  estadoDestinoTransicion: Exclude<EstadoGeneracionLibroElectronico, 'ACEPTADO_POR_SUNAT'> =
    'VALIDADO_INTERNAMENTE';

  get puedeGenerar(): boolean {
    return usuarioTienePermisoFase5(this.auth.usuario()?.roles, this.rolesGeneracion);
  }

  get puedeConfigurar(): boolean {
    return usuarioTienePermisoFase5(this.auth.usuario()?.roles, this.rolesConfiguracion);
  }

  get libroActualCatalogo() {
    return (
      this.catalogoLibros.find((l) => l.codigo === this.codigoLibroSeleccionado) ??
      this.catalogoLibros[0]
    );
  }

  get transicionesDisponibles() {
    const gen = this.generacionSeleccionada;
    const permiteListo =
      (gen?.cantidadErroresBloqueantes ?? 0) === 0 && Boolean(gen?.conciliado);
    return transicionesPermitidasLibroElectronico(
      gen?.sistema ?? this.libroActualCatalogo.sistema,
      permiteListo,
    );
  }

  ngOnInit(): void {
    this.cargarInicial();
  }

  cargarInicial(): void {
    this.cargando = true;
    this.mensajeError = null;
    this.requiereRecarga = false;

    forkJoin({
      configs: this.librosService.listarConfiguraciones().pipe(catchError(() => of([]))),
      gens: this.librosService
        .listarGeneraciones({
          codigoLibro: this.codigoLibroSeleccionado,
          anio: this.anio,
          mes: this.mes,
        })
        .pipe(catchError(() => of([]))),
    })
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: ({ configs, gens }) => {
          this.configuraciones = configs;
          this.generaciones = gens;
        },
        error: (err) => this.manejarError(err),
      });
  }

  consultarHistorial(): void {
    this.cargando = true;
    this.mensajeError = null;
    this.librosService
      .listarGeneraciones({
        codigoLibro: this.codigoLibroSeleccionado,
        anio: Number(this.anio),
        mes: Number(this.mes),
      })
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (gens) => {
          this.generaciones = gens;
        },
        error: (err) => this.manejarError(err),
      });
  }

  prevalidarLibro(): void {
    if (this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.librosService
      .obtenerPrevalidacion(this.codigoLibroSeleccionado, Number(this.anio), Number(this.mes))
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (pre) => {
          this.prevalidacion = pre;
        },
        error: (err) => this.manejarError(err),
      });
  }

  consultarConciliacion(): void {
    if (this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.librosService
      .obtenerConciliacion(Number(this.anio), Number(this.mes))
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (conc) => {
          this.conciliacion = conc;
        },
        error: (err) => this.manejarError(err),
      });
  }

  generarLibro(regenerar = false): void {
    if (!this.puedeGenerar || this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.requiereRecarga = false;

    const payload = {
      codigoLibro: this.codigoLibroSeleccionado,
      anio: Number(this.anio),
      mes: Number(this.mes),
      sistema: this.libroActualCatalogo.sistema,
    };
    const obs$ = regenerar
      ? this.librosService.regenerar(payload)
      : this.librosService.generar(payload);

    obs$
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (gen) => {
          this.mensajeExito = `${regenerar ? 'Regeneración' : 'Generación'} completada: ${gen.nombreArchivo} (Versión ${gen.numeroVersion}, estado ${gen.estado}).`;
          this.verDetalle(gen.generacionLibroElectronicoId);
          this.consultarHistorial();
        },
        error: (err) => this.manejarError(err),
      });
  }

  verDetalle(id: number): void {
    this.cargando = true;
    this.mensajeError = null;
    forkJoin({
      gen: this.librosService.obtenerGeneracionPorId(id),
      obs: this.librosService.listarObservaciones(id).pipe(catchError(() => of([]))),
    })
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: ({ gen, obs }) => {
          this.generacionSeleccionada = gen;
          this.observacionesDetalle = obs.length > 0 ? obs : gen.observaciones ?? [];
        },
        error: (err) => this.manejarError(err),
      });
  }

  cambiarEstado(gen: GeneracionLibroElectronicoDto): void {
    if (!this.puedeConfigurar || this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.librosService
      .cambiarEstadoGeneracion(gen.generacionLibroElectronicoId, {
        estado: this.estadoDestinoTransicion,
        rowVersion: gen.rowVersion,
      })
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (actualizada) => {
          this.generacionSeleccionada = actualizada;
          this.mensajeExito = `Estado actualizado a ${actualizada.estado}.`;
          this.consultarHistorial();
        },
        error: (err) => this.manejarError(err),
      });
  }

  descargarTxt(gen: GeneracionLibroElectronicoDto): void {
    if (this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.librosService
      .descargarTxt(gen.generacionLibroElectronicoId, gen.nombreArchivo)
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (arch) => {
          descargarArchivoBlob(arch.blob, arch.nombreArchivo);
          const headerSha = arch.sha256Header?.trim() || null;
          const coincide = !headerSha || headerSha.toLowerCase() === (gen.hashSha256 || '').toLowerCase();
          this.ultimoHashDescargado = {
            archivo: arch.nombreArchivo,
            headerSha256: headerSha,
            esperadoSha256: gen.hashSha256,
            coincide,
          };
          this.mensajeExito = `Archivo TXT descargado: ${arch.nombreArchivo}`;
        },
        error: (err) => this.manejarError(err),
      });
  }

  // Configuración PLE/SIRE
  abrirNuevaConfiguracion(): void {
    this.configEditandoId = null;
    this.configForm = this.crearConfigDefault();
    this.mostrarFormConfig = true;
  }

  editarConfiguracion(c: ConfiguracionLibroElectronicoDto): void {
    this.configEditandoId = c.configuracionLibroElectronicoId;
    this.configForm = {
      empresaNombre: c.empresaNombre || '',
      rucEmpresa: c.rucEmpresa,
      sistema: c.sistema,
      codigoLibro: c.codigoLibro,
      versionEstructura: c.versionEstructura,
      codigoOportunidad: c.codigoOportunidad,
      indicadorOperaciones: c.indicadorOperaciones,
      indicadorContenido: c.indicadorContenido,
      indicadorMoneda: c.indicadorMoneda,
      fechaInicioVigencia: c.fechaInicioVigencia?.slice(0, 10) || fechaHoyIso(),
      fechaFinVigencia: c.fechaFinVigencia ? c.fechaFinVigencia.slice(0, 10) : '',
      activo: c.activo,
      rowVersion: c.rowVersion,
    };
    this.mostrarFormConfig = true;
  }

  guardarConfiguracion(): void {
    if (!this.puedeConfigurar || this.procesandoAccion) return;
    if (!/^\d{11}$/.test(this.configForm.rucEmpresa.trim())) {
      this.mensajeError = 'El RUC de la empresa debe tener exactamente 11 dígitos.';
      return;
    }

    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    const base = {
      empresaNombre: this.configForm.empresaNombre.trim() || null,
      rucEmpresa: this.configForm.rucEmpresa.trim(),
      sistema: this.configForm.sistema,
      codigoLibro: this.configForm.codigoLibro,
      versionEstructura: this.configForm.versionEstructura.trim(),
      codigoOportunidad: this.configForm.codigoOportunidad.trim(),
      indicadorOperaciones: this.configForm.indicadorOperaciones.trim(),
      indicadorContenido: this.configForm.indicadorContenido.trim(),
      indicadorMoneda: this.configForm.indicadorMoneda.trim(),
      fechaInicioVigencia: this.configForm.fechaInicioVigencia,
      fechaFinVigencia: this.configForm.fechaFinVigencia?.trim() || null,
      activo: Boolean(this.configForm.activo),
    };
    const obs$ = this.configEditandoId
      ? this.librosService.actualizarConfiguracion(this.configEditandoId, {
          ...base,
          rowVersion: this.configForm.rowVersion,
        })
      : this.librosService.crearConfiguracion(base);

    obs$
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (c) => {
          this.mensajeExito = `Configuración ${c.codigoLibro} (${c.sistema}) guardada correctamente.`;
          this.mostrarFormConfig = false;
          this.cargarInicial();
        },
        error: (err) => this.manejarError(err),
      });
  }

  recargarTrasConcurrencia(): void {
    this.requiereRecarga = false;
    this.mensajeError = null;
    this.cargarInicial();
  }

  private manejarError(err: unknown): void {
    const detalle = this.errorService.procesarError(err);
    this.mensajeError = detalle.mensaje;
    this.requiereRecarga = detalle.requiereRecargar || detalle.esConflictoRowVersion;
  }

  private crearConfigDefault() {
    return {
      empresaNombre: 'TIENDAS MASS S.A.',
      rucEmpresa: '20600000001',
      sistema: 'PLE' as SistemaLibroElectronico,
      codigoLibro: '050100' as CodigoLibroElectronico,
      versionEstructura: '5.1',
      codigoOportunidad: '00',
      indicadorOperaciones: '1',
      indicadorContenido: '1',
      indicadorMoneda: '1',
      fechaInicioVigencia: fechaHoyIso(),
      fechaFinVigencia: '',
      activo: true,
      rowVersion: '',
    };
  }
}
