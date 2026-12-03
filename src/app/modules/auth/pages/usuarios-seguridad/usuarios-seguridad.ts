import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';
import { SucursalCatalogo } from '../../../../core/models/compras/catalogos';
import {
  ActualizarUsuarioSucursalItemDto,
  ActualizarUsuarioSucursalesDto,
  UsuarioSucursalAsignacionDto,
  UsuarioSucursalesAdminDto,
} from '../../../../core/models/seguridad/usuario-sucursal';
import { AuthService, CrearUsuarioErp, RolErp, UsuarioErp } from '../../../../core/services/auth';
import { CatalogosService } from '../../../../core/services/compras/catalogos.service';
import { UsuarioSucursalService } from '../../../../core/services/seguridad/usuario-sucursal.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';
import {
  evaluarPoliticaContrasena,
  validarConfirmacionContrasena,
} from '../../../../core/utils/politica-contrasena';

const GRUPOS = [
  { nombre: 'Acceso de pruebas', codigos: [ROL_GENERAL_PRUEBAS] },
  { nombre: 'Seguridad', codigos: ['ADMIN_ERP', 'AUDITOR', 'GERENCIA'] },
  { nombre: 'Datos maestros', codigos: ['GESTOR_MAESTROS'] },
  { nombre: 'Compras', codigos: ['SOLICITANTE_AREA', 'JEFATURA_AREA', 'ANALISTA_COMPRAS', 'COMITE_COMPRAS'] },
  { nombre: 'Recepción, inventario y activos', codigos: ['OPERADOR_RECEPCION', 'INSPECTOR_CALIDAD', 'CONTROL_INVENTARIO', 'CONTROL_PATRIMONIAL'] },
  { nombre: 'Distribución y transporte', codigos: ['OPERADOR_TIENDA', 'COORDINADOR_DISTRIBUCION', 'OPERARIO_CEDI', 'CONDUCTOR'] },
  { nombre: 'Planeamiento', codigos: ['ANALISTA_PLANEAMIENTO'] },
  {
    nombre: 'Finanzas',
    codigos: [
      'ANALISTA_CXP',
      'ANALISTA_CXC',
      'ANALISTA_INGRESOS',
      'ANALISTA_EGRESOS',
      'CAJERO_TESORERIA',
      'RESPONSABLE_FONDO_FIJO',
      'APROBADOR_EGRESOS',
      'PROGRAMADOR_PAGOS',
      'AUTORIZADOR_PAGOS',
      'EJECUTOR_TESORERIA',
      'CONTADOR',
      'CONTADOR_GENERAL',
    ],
  },
  { nombre: 'Ventas y CRM', codigos: ['VENDEDOR_CAJERO', 'ATENCION_CLIENTE'] },
];
const ROLES_EXCLUSIVOS = ['ADMIN_ERP', 'AUDITOR', 'GERENCIA', ROL_GENERAL_PRUEBAS];
const ROLES_ADMIN_SUCURSALES = ['ADMIN_ERP', ROL_GENERAL_PRUEBAS];
const ROLES_ALCANCE_GLOBAL = ['ADMIN_ERP', ROL_GENERAL_PRUEBAS];
const ROLES_CONSULTA_GLOBAL = ['AUDITOR', 'GERENCIA'];

export const MENSAJE_AUTOASIGNACION = 'No puedes modificar tus propias asignaciones de sucursal.';
export const MENSAJE_AUTORESET = 'No puedes restablecer tu propia contraseña desde esta opción.';
export const MENSAJE_USUARIO_INACTIVO_RESET =
  'No se puede restablecer la contraseña de un usuario inactivo o deshabilitado.';
export const MENSAJE_CONCURRENCIA_RESET =
  'El usuario fue actualizado por otra operación. Se recargó la información; ingresa nuevamente la contraseña para continuar.';
const MENSAJE_SIN_PERMISO_RESET = 'Solo el rol ADMIN_ERP puede restablecer contraseñas.';
const MENSAJE_SIN_PERMISO_SUCURSALES = 'No tienes permiso para administrar sucursales.';
export const MENSAJE_CONCURRENCIA_SUCURSALES =
  'Las asignaciones fueron modificadas por otro usuario. Vuelva a cargar e intente nuevamente.';

export interface FilaAsignacionSucursal {
  sucursalId: number;
  codigo: string;
  nombre: string;
  tipoSucursal: string;
  asignada: boolean;
  esPrincipal: boolean;
  puedeConsultar: boolean;
  puedeOperar: boolean;
  fechaInicio: string;
  fechaFin: string;
  habilitado: boolean;
  existiaEnBackend: boolean;
  estabaHabilitadaEnBackend: boolean;
  fueraDeCatalogo?: boolean;
}

@Component({
  selector: 'app-usuarios-seguridad',
  imports: [FormsModule],
  templateUrl: './usuarios-seguridad.html',
  styleUrl: './usuarios-seguridad.css',
})
export class UsuariosSeguridad implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly usuarioSucursalService = inject(UsuarioSucursalService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly router = inject(Router);

  readonly grupos = GRUPOS;
  readonly rolGeneral = ROL_GENERAL_PRUEBAS;
  readonly mensajeAutoasignacion = MENSAJE_AUTOASIGNACION;

  readonly usuarios = signal<UsuarioErp[]>([]);
  readonly roles = signal<RolErp[]>([]);
  readonly busquedaUsuario = signal('');
  readonly filtroBusquedaActivo = computed(
    () => this.normalizarTextoBusqueda(this.busquedaUsuario()).length > 0,
  );
  readonly usuariosFiltrados = computed<UsuarioErp[]>(() => {
    const termino = this.normalizarTextoBusqueda(this.busquedaUsuario());
    const lista = this.usuarios();
    if (!termino) return lista;

    const tokens = termino.split(/\s+/).filter(Boolean);
    const rolesPorCodigo = new Map(this.roles().map(rol => [rol.codigo, rol.nombre]));

    return lista.filter(usuario => {
      const roles = usuario.roles ?? [];
      const etiquetasAcceso = [
        roles.includes(ROL_GENERAL_PRUEBAS) ? 'General de pruebas' : '',
        !roles.length ? 'Sin rol' : '',
      ];
      const textoBuscable = this.normalizarTextoBusqueda(
        [
          usuario.nombre ?? '',
          usuario.apellidos ?? '',
          usuario.correo ?? '',
          usuario.estado ?? '',
          ...roles,
          ...roles.map(codigo => rolesPorCodigo.get(codigo) ?? ''),
          ...etiquetasAcceso,
          this.indicadorTerritorial(usuario),
        ].join(' '),
      );

      return tokens.every(token => textoBuscable.includes(token));
    });
  });
  readonly editando = signal<UsuarioErp | null>(null);
  readonly modalAbierto = signal<
    'nuevo' | 'editar' | 'sucursales' | 'estado' | 'restablecer' | null
  >(null);
  readonly usuarioEstado = signal<UsuarioErp | null>(null);
  readonly rolesEdicion = signal<string[]>([]);
  readonly procesando = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');
  nuevo: CrearUsuarioErp = this.formularioVacio();

  // Estado modal restablecer contraseña (nunca se persiste)
  readonly usuarioRestablecer = signal<UsuarioErp | null>(null);
  readonly nuevaContrasenaReset = signal('');
  readonly confirmarContrasenaReset = signal('');
  readonly mostrarNuevaReset = signal(false);
  readonly mostrarConfirmarReset = signal(false);
  readonly tocadoNuevaReset = signal(false);
  readonly tocadoConfirmarReset = signal(false);
  readonly debeCambiarContrasenaReset = signal(true);
  readonly cerrarSesionesReset = signal(true);
  readonly motivoReset = signal('');
  readonly procesandoRestablecer = signal(false);
  readonly errorRestablecerModal = signal('');
  readonly requiereReingresarReset = signal(false);

  // Estado territorial por usuario (carga bajo demanda, sin N+1)
  readonly usuarioSeleccionadoSucursales = signal<UsuarioErp | null>(null);
  readonly usuarioSucursales = signal<UsuarioSucursalesAdminDto | null>(null);
  readonly catalogoSucursales = signal<SucursalCatalogo[]>([]);
  readonly filasSucursales = signal<FilaAsignacionSucursal[]>([]);
  readonly cargandoSucursalesModal = signal(false);
  readonly guardandoSucursales = signal(false);
  readonly errorSucursalesModal = signal('');
  readonly necesitaRecargarSucursales = signal(false);
  readonly conteoSucursalesPorUsuario = signal<Record<number, number>>({});
  readonly haySucursalesActivas = computed(() =>
    this.catalogoSucursales().some(s => s.activo && Number.isInteger(s.id) && s.id > 0),
  );
  private solicitudSucursalesId = 0;

  readonly puedeAdministrarSucursales = computed(
    () => this.auth.tieneRol?.(...ROLES_ADMIN_SUCURSALES) ?? false,
  );
  readonly puedeRestablecerContrasena = computed(
    () => this.auth.tieneRol?.('ADMIN_ERP') ?? false,
  );
  readonly evaluacionPoliticaReset = computed(() =>
    evaluarPoliticaContrasena(this.nuevaContrasenaReset(), {
      usuarioName: this.usuarioRestablecer()?.usuarioName,
      correo: this.usuarioRestablecer()?.correo,
    }),
  );
  readonly errorConfirmacionReset = computed(() =>
    validarConfirmacionContrasena(
      this.nuevaContrasenaReset(),
      this.confirmarContrasenaReset(),
    ),
  );
  readonly puedeEnviarRestablecer = computed(() => {
    const usuario = this.usuarioRestablecer();
    return (
      this.modalAbierto() === 'restablecer' &&
      Boolean(usuario) &&
      !this.procesandoRestablecer() &&
      this.puedeRestablecerUsuario(usuario!) &&
      this.evaluacionPoliticaReset().esValida &&
      this.errorConfirmacionReset() === null
    );
  });
  readonly usuarioAutenticadoId = computed(() => this.auth.usuario?.()?.usuarioId ?? null);
  readonly sucursalesAsignadasCount = computed(
    () =>
      this.filasSucursales().filter(
        f => f.asignada && f.habilitado && !this.estaVencida(f) && !this.esFutura(f),
      ).length,
  );
  readonly tieneAsignacionesVencidas = computed(() =>
    this.filasSucursales().some(f => this.estaVencida(f)),
  );
  readonly tieneAsignacionesFuturas = computed(() =>
    this.filasSucursales().some(f => this.esFutura(f)),
  );
  readonly tieneErroresFecha = computed(() =>
    this.filasSucursales().some(f => this.fechaFinInvalida(f)),
  );

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    forkJoin({ usuarios: this.auth.usuarios(), roles: this.auth.roles() }).subscribe({
      next: datos => {
        this.usuarios.set(datos.usuarios);
        this.roles.set(datos.roles);
        const seleccionadoReset = this.usuarioRestablecer();
        if (this.modalAbierto() === 'restablecer' && seleccionadoReset) {
          const actualizado = datos.usuarios.find(
            u => u.usuarioId === seleccionadoReset.usuarioId,
          );
          if (actualizado) {
            this.usuarioRestablecer.set(actualizado);
          }
        }
      },
      error: err => this.error.set(mensajeDeError(err, 'No se pudieron cargar los usuarios y roles.')),
    });
  }

  actualizarBusqueda(valor: string): void {
    this.busquedaUsuario.set(valor);
  }

  limpiarBusqueda(): void {
    this.busquedaUsuario.set('');
  }

  rolesDelGrupo(codigos: string[]): RolErp[] { return this.roles().filter(rol => codigos.includes(rol.codigo)); }

  accesoGeneralDisponible(edicion = false): boolean {
    if (!this.roles().some(rol => rol.codigo === ROL_GENERAL_PRUEBAS)) return false;
    const usuarioActual = edicion ? this.editando()?.usuarioId : null;
    return !this.usuarios().some(usuario =>
      usuario.usuarioId !== usuarioActual && usuario.roles.includes(ROL_GENERAL_PRUEBAS));
  }

  seleccionarAccesoGeneral(edicion = false): void {
    if (!this.accesoGeneralDisponible(edicion)) return;
    if (edicion) this.rolesEdicion.set([ROL_GENERAL_PRUEBAS]);
    else this.nuevo.roles = [ROL_GENERAL_PRUEBAS];
  }

  rolIncompatible(codigo: string, edicion = false): boolean {
    const seleccionados = edicion ? this.rolesEdicion() : this.nuevo.roles;
    if (codigo === ROL_GENERAL_PRUEBAS && !this.accesoGeneralDisponible(edicion)) return true;
    if (seleccionados.includes(codigo) || seleccionados.length === 0) return false;
    return ROLES_EXCLUSIVOS.includes(codigo) || seleccionados.some(rol => ROLES_EXCLUSIVOS.includes(rol));
  }

  cambiarRol(codigo: string, activo: boolean, edicion = false): void {
    const actuales = edicion ? this.rolesEdicion() : this.nuevo.roles;
    const nuevos = activo ? [...actuales, codigo] : actuales.filter(r => r !== codigo);
    if (edicion) this.rolesEdicion.set([...new Set(nuevos)]);
    else this.nuevo.roles = [...new Set(nuevos)];
  }

  abrirRolesNuevo(): void {
    if (this.procesando() || this.guardandoSucursales()) return;
    this.error.set('');
    this.modalAbierto.set('nuevo');
  }

  cerrarModal(): void {
    if (this.procesando() || this.guardandoSucursales() || this.procesandoRestablecer()) return;
    this.modalAbierto.set(null);
    this.editando.set(null);
    this.usuarioEstado.set(null);
    this.error.set('');
    this.limpiarEstadoModalSucursales();
    this.limpiarEstadoModalRestablecer();
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void { if (this.modalAbierto()) this.cerrarModal(); }

  crear(): void {
    if (this.procesando() || this.modalAbierto() !== 'nuevo' || !this.nuevo.roles.length) return;
    this.procesando.set(true); this.error.set(''); this.mensaje.set('');
    this.auth.crearUsuario(this.nuevo).subscribe({
      next: usuario => {
        this.usuarios.update(lista => [...lista, usuario].sort((a, b) => a.correo.localeCompare(b.correo)));
        this.busquedaUsuario.set('');
        this.nuevo = this.formularioVacio(); this.modalAbierto.set(null);
        this.mensaje.set('Usuario creado. Ya puede iniciar sesión con el correo y la contraseña asignados.');
        this.procesando.set(false);
      },
      error: err => { this.error.set(mensajeDeError(err, 'No se pudo crear el usuario.')); this.procesando.set(false); },
    });
  }

  editar(usuario: UsuarioErp): void {
    this.editando.set(usuario);
    this.rolesEdicion.set([...usuario.roles]);
    this.error.set('');
    this.modalAbierto.set('editar');
  }

  guardarRoles(): void {
    const usuario = this.editando();
    if (!usuario || this.modalAbierto() !== 'editar' || !this.rolesEdicion().length || this.procesando()) return;
    this.procesando.set(true); this.error.set(''); this.mensaje.set('');
    this.auth.asignarRoles(usuario.usuarioId, this.rolesEdicion()).subscribe({
      next: actualizado => {
        this.usuarios.update(lista => lista.map(u => u.usuarioId === actualizado.usuarioId ? actualizado : u));
        this.editando.set(null); this.modalAbierto.set(null);
        this.mensaje.set('Roles actualizados. El cambio se aplica a las siguientes solicitudes del usuario.');
        this.procesando.set(false);
      },
      error: err => { this.error.set(mensajeDeError(err, 'No se pudieron actualizar los roles.')); this.procesando.set(false); },
    });
  }

  abrirEstado(usuario: UsuarioErp): void {
    if (this.esUsuarioAutenticado(usuario)) return;
    this.usuarioEstado.set(usuario);
    this.error.set('');
    this.modalAbierto.set('estado');
  }

  confirmarEstado(): void {
    const usuario = this.usuarioEstado();
    if (!usuario || this.procesando() || this.esUsuarioAutenticado(usuario)) return;
    const activar = usuario.estado !== 'ACTIVO';
    this.procesando.set(true);
    this.error.set('');
    this.auth.cambiarEstadoUsuario(usuario.usuarioId, activar).subscribe({
      next: actualizado => {
        this.usuarios.update(lista => lista.map(u => u.usuarioId === actualizado.usuarioId ? actualizado : u));
        this.mensaje.set(activar ? 'Cuenta reactivada.' : 'Cuenta desactivada. Sus sesiones quedaron revocadas.');
        this.usuarioEstado.set(null);
        this.modalAbierto.set(null);
        this.procesando.set(false);
      },
      error: err => {
        this.error.set(mensajeDeError(err, 'No se pudo cambiar el estado del usuario.'));
        this.procesando.set(false);
      },
    });
  }

  // ---------- Restablecimiento administrativo de contraseña (ADMIN_ERP) ----------

  esUsuarioInactivoODeshabilitado(usuario: UsuarioErp): boolean {
    return (
      usuario.habilitado === false ||
      (usuario.estado ?? '').trim().toUpperCase() !== 'ACTIVO'
    );
  }

  puedeRestablecerUsuario(usuario: UsuarioErp): boolean {
    return (
      this.puedeRestablecerContrasena() &&
      !this.esUsuarioAutenticado(usuario) &&
      !this.esUsuarioInactivoODeshabilitado(usuario)
    );
  }

  motivoBloqueoRestablecer(usuario: UsuarioErp): string {
    if (this.esUsuarioAutenticado(usuario)) {
      return MENSAJE_AUTORESET;
    }
    if (this.esUsuarioInactivoODeshabilitado(usuario)) {
      return MENSAJE_USUARIO_INACTIVO_RESET;
    }
    return 'Restablecer contraseña';
  }

  abrirRestablecerContrasena(usuario: UsuarioErp): void {
    if (this.procesando() || this.guardandoSucursales() || this.procesandoRestablecer()) return;
    if (!this.puedeRestablecerContrasena()) {
      this.error.set(MENSAJE_SIN_PERMISO_RESET);
      return;
    }
    if (this.esUsuarioAutenticado(usuario)) {
      this.error.set(MENSAJE_AUTORESET);
      return;
    }
    if (this.esUsuarioInactivoODeshabilitado(usuario)) {
      this.error.set(MENSAJE_USUARIO_INACTIVO_RESET);
      return;
    }

    this.error.set('');
    this.mensaje.set('');
    this.limpiarEstadoModalRestablecer();
    this.usuarioRestablecer.set(usuario);
    this.modalAbierto.set('restablecer');
  }

  confirmarRestablecerContrasena(): void {
    this.tocadoNuevaReset.set(true);
    this.tocadoConfirmarReset.set(true);

    const usuario = this.usuarioRestablecer();
    if (!usuario || !this.puedeEnviarRestablecer()) {
      return;
    }

    this.procesandoRestablecer.set(true);
    this.errorRestablecerModal.set('');
    this.requiereReingresarReset.set(false);
    this.mensaje.set('');

    const motivoLimpio = this.motivoReset().trim();
    const rowVersionUsuario = usuario.rowVersion?.trim();

    this.auth
      .restablecerContrasenaUsuario(usuario.usuarioId, {
        nuevaContrasena: this.nuevaContrasenaReset(),
        confirmarContrasena: this.confirmarContrasenaReset(),
        debeCambiarContrasena: this.debeCambiarContrasenaReset(),
        cerrarSesiones: this.cerrarSesionesReset(),
        ...(motivoLimpio ? { motivo: motivoLimpio } : {}),
        ...(rowVersionUsuario ? { rowVersionUsuario } : {}),
      })
      .subscribe({
        next: res => {
          this.procesandoRestablecer.set(false);
          this.usuarios.update(lista =>
            lista.map(item =>
              item.usuarioId === usuario.usuarioId
                ? {
                    ...item,
                    requiereCambioContrasena: res.requiereCambioContrasena,
                    debeCambiarPassword: res.debeCambiarPassword,
                    passwordActualizadaEnUtc: res.passwordActualizadaEnUtc,
                    rowVersion: res.rowVersionUsuario || item.rowVersion,
                  }
                : item,
            ),
          );

          const mensajeConfirmacion =
            res.mensaje?.trim() ||
            (res.sesionesRevocadas > 0
              ? `Contraseña restablecida correctamente (${res.sesionesRevocadas} sesión(es) cerrada(s)).`
              : 'Contraseña restablecida correctamente.');

          this.modalAbierto.set(null);
          this.limpiarEstadoModalRestablecer();
          this.mensaje.set(mensajeConfirmacion);
        },
        error: err => {
          this.procesandoRestablecer.set(false);
          this.manejarErrorRestablecer(err, usuario.usuarioId);
        },
      });
  }

  private manejarErrorRestablecer(err: unknown, usuarioId: number): void {
    if (!(err instanceof HttpErrorResponse)) {
      this.errorRestablecerModal.set('No se pudo restablecer la contraseña.');
      return;
    }

    const crudo = mensajeDeError(err, 'No se pudo restablecer la contraseña.');
    const normalizado = crudo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    if (err.status === 401) {
      this.modalAbierto.set(null);
      this.limpiarEstadoModalRestablecer();
      this.error.set('Tu sesión expiró. Inicia sesión nuevamente.');
      this.auth.cerrarSesionLocal?.();
      void this.router.navigate(['/']);
      return;
    }

    if (err.status === 404) {
      this.modalAbierto.set(null);
      this.limpiarEstadoModalRestablecer();
      this.error.set('El usuario seleccionado ya no existe. Se actualizó la lista.');
      this.cargar();
      return;
    }

    if (err.status === 409) {
      this.limpiarContrasenasModalRestablecer();
      if (normalizado.includes('inactiv') || normalizado.includes('deshabilit')) {
        this.errorRestablecerModal.set(crudo || MENSAJE_USUARIO_INACTIVO_RESET);
        this.usuarios.update(lista =>
          lista.map(u =>
            u.usuarioId === usuarioId ? { ...u, estado: 'INACTIVO', habilitado: false } : u,
          ),
        );
        this.usuarioRestablecer.update(actual =>
          actual && actual.usuarioId === usuarioId
            ? { ...actual, estado: 'INACTIVO', habilitado: false }
            : actual,
        );
        this.cargar();
        return;
      }

      this.requiereReingresarReset.set(true);
      this.errorRestablecerModal.set(MENSAJE_CONCURRENCIA_RESET);
      this.cargar();
      return;
    }

    if (err.status === 403) {
      this.errorRestablecerModal.set(
        crudo || 'No tienes autorización ADMIN_ERP o intentaste restablecer tu propia cuenta.',
      );
      return;
    }

    if (err.status === 400 || err.status === 422) {
      this.errorRestablecerModal.set(crudo);
      return;
    }

    this.errorRestablecerModal.set(crudo);
  }

  private limpiarContrasenasModalRestablecer(): void {
    this.nuevaContrasenaReset.set('');
    this.confirmarContrasenaReset.set('');
    this.mostrarNuevaReset.set(false);
    this.mostrarConfirmarReset.set(false);
    this.tocadoNuevaReset.set(false);
    this.tocadoConfirmarReset.set(false);
  }

  private limpiarEstadoModalRestablecer(): void {
    this.usuarioRestablecer.set(null);
    this.limpiarContrasenasModalRestablecer();
    this.debeCambiarContrasenaReset.set(true);
    this.cerrarSesionesReset.set(true);
    this.motivoReset.set('');
    this.procesandoRestablecer.set(false);
    this.errorRestablecerModal.set('');
    this.requiereReingresarReset.set(false);
  }

  // ---------- Administración territorial (Sucursales por Usuario) ----------

  esUsuarioAutenticado(usuario: UsuarioErp): boolean {
    const actualId = this.usuarioAutenticadoId();
    return actualId !== null && usuario.usuarioId === actualId;
  }

  esCuentaAlcanceGlobal(roles: string[]): boolean {
    return roles.some(rol => ROLES_ALCANCE_GLOBAL.includes(rol));
  }

  esCuentaConsultaGlobal(roles: string[]): boolean {
    return roles.some(rol => ROLES_CONSULTA_GLOBAL.includes(rol));
  }

  esCuentaGlobal(roles: string[]): boolean {
    return this.esCuentaAlcanceGlobal(roles) || this.esCuentaConsultaGlobal(roles);
  }

  indicadorTerritorial(usuario: UsuarioErp): string {
    if (this.esCuentaAlcanceGlobal(usuario.roles)) return 'Alcance global';
    if (this.esCuentaConsultaGlobal(usuario.roles)) return 'Consulta global';
    const conteo = this.conteoSucursalesPorUsuario()[usuario.usuarioId];
    if (conteo !== undefined) {
      if (conteo === 0) return 'Sin asignaciones';
      return conteo === 1 ? '1 sucursal' : `${conteo} sucursales`;
    }
    return 'Administrar';
  }

  claseIndicadorTerritorial(usuario: UsuarioErp): string {
    if (this.esCuentaAlcanceGlobal(usuario.roles)) return 'etiqueta global';
    if (this.esCuentaConsultaGlobal(usuario.roles)) return 'etiqueta consulta-global';
    const conteo = this.conteoSucursalesPorUsuario()[usuario.usuarioId];
    if (conteo === 0) return 'etiqueta sin-rol';
    return 'etiqueta';
  }

  abrirSucursales(usuario: UsuarioErp): void {
    if (this.procesando() || this.guardandoSucursales()) return;
    if (!this.puedeAdministrarSucursales()) {
      this.error.set(MENSAJE_SIN_PERMISO_SUCURSALES);
      return;
    }
    if (this.esUsuarioAutenticado(usuario)) {
      this.error.set(MENSAJE_AUTOASIGNACION);
      return;
    }

    this.error.set('');
    this.mensaje.set('');
    this.usuarioSeleccionadoSucursales.set(usuario);
    this.usuarioSucursales.set(null);
    this.filasSucursales.set([]);
    this.errorSucursalesModal.set('');
    this.necesitaRecargarSucursales.set(false);
    this.modalAbierto.set('sucursales');
    this.cargarDetalleSucursales(usuario.usuarioId);
  }

  recargarSucursales(): void {
    const usuario = this.usuarioSeleccionadoSucursales();
    if (!usuario || this.cargandoSucursalesModal() || this.guardandoSucursales()) return;
    this.cargarDetalleSucursales(usuario.usuarioId);
  }

  cambiarAsignada(sucursalId: number, asignada: boolean): void {
    const hoy = this.fechaHoyInput();
    let reactivadaComoPrincipal = false;

    const actualizadas = this.filasSucursales().map(fila => {
      if (fila.sucursalId !== sucursalId) return fila;
      if (asignada) {
        if (!fila.existiaEnBackend) {
          const rolesObjetivo =
            this.usuarioSucursales()?.roles ?? this.usuarioSeleccionadoSucursales()?.roles ?? [];
          const esSoloConsulta = this.esCuentaConsultaGlobal(rolesObjetivo);
          const yaTienePrincipalActiva = this.filasSucursales().some(
            f => f.sucursalId !== sucursalId && f.asignada && f.habilitado && f.esPrincipal,
          );
          return {
            ...fila,
            asignada: true,
            habilitado: true,
            esPrincipal: !yaTienePrincipalActiva,
            puedeConsultar: true,
            puedeOperar: !esSoloConsulta,
            fechaInicio: hoy,
            fechaFin: '',
          };
        }
        reactivadaComoPrincipal = fila.esPrincipal;
        const fechaFinVencida = Boolean(fila.fechaFin && fila.fechaFin < hoy);
        return {
          ...fila,
          asignada: true,
          habilitado: true,
          fechaInicio: fila.fechaInicio || hoy,
          fechaFin: fechaFinVencida ? '' : fila.fechaFin,
        };
      }
      return {
        ...fila,
        asignada: false,
        habilitado: false,
        esPrincipal: false,
      };
    });

    this.filasSucursales.set(
      reactivadaComoPrincipal
        ? actualizadas.map(f =>
            f.sucursalId === sucursalId ? f : { ...f, esPrincipal: false },
          )
        : actualizadas,
    );
    this.errorSucursalesModal.set('');
  }

  cambiarPrincipal(sucursalId: number, esPrincipal: boolean): void {
    const hoy = this.fechaHoyInput();
    this.filasSucursales.update(lista =>
      lista.map(fila => {
        if (fila.sucursalId !== sucursalId) {
          return esPrincipal ? { ...fila, esPrincipal: false } : fila;
        }
        if (esPrincipal) {
          return {
            ...fila,
            asignada: true,
            habilitado: true,
            esPrincipal: true,
            puedeConsultar: true,
            fechaInicio: fila.fechaInicio || hoy,
          };
        }
        return { ...fila, esPrincipal: false };
      }),
    );
    this.errorSucursalesModal.set('');
  }

  cambiarPuedeConsultar(sucursalId: number, puedeConsultar: boolean): void {
    this.filasSucursales.update(lista =>
      lista.map(fila => {
        if (fila.sucursalId !== sucursalId) return fila;
        if (!puedeConsultar) {
          return {
            ...fila,
            puedeConsultar: false,
            puedeOperar: false,
            esPrincipal: false,
          };
        }
        return { ...fila, puedeConsultar: true };
      }),
    );
    this.errorSucursalesModal.set('');
  }

  cambiarPuedeOperar(sucursalId: number, puedeOperar: boolean): void {
    const hoy = this.fechaHoyInput();
    this.filasSucursales.update(lista =>
      lista.map(fila => {
        if (fila.sucursalId !== sucursalId) return fila;
        if (puedeOperar) {
          return {
            ...fila,
            asignada: true,
            habilitado: true,
            puedeOperar: true,
            puedeConsultar: true,
            fechaInicio: fila.fechaInicio || hoy,
          };
        }
        return { ...fila, puedeOperar: false };
      }),
    );
    this.errorSucursalesModal.set('');
  }

  cambiarFechaInicio(sucursalId: number, fechaInicio: string): void {
    this.filasSucursales.update(lista =>
      lista.map(fila => (fila.sucursalId === sucursalId ? { ...fila, fechaInicio } : fila)),
    );
    this.errorSucursalesModal.set('');
  }

  cambiarFechaFin(sucursalId: number, fechaFin: string): void {
    this.filasSucursales.update(lista =>
      lista.map(fila => (fila.sucursalId === sucursalId ? { ...fila, fechaFin } : fila)),
    );
    this.errorSucursalesModal.set('');
  }

  fechaFinInvalida(fila: FilaAsignacionSucursal): boolean {
    if (!fila.asignada && !fila.estabaHabilitadaEnBackend) return false;
    return !!fila.fechaFin && !!fila.fechaInicio && fila.fechaFin < fila.fechaInicio;
  }

  estaVencida(fila: FilaAsignacionSucursal): boolean {
    return (
      fila.asignada &&
      fila.habilitado &&
      Boolean(fila.fechaFin) &&
      fila.fechaFin < this.fechaHoyInput()
    );
  }

  esFutura(fila: FilaAsignacionSucursal): boolean {
    return (
      fila.asignada &&
      fila.habilitado &&
      Boolean(fila.fechaInicio) &&
      fila.fechaInicio > this.fechaHoyInput()
    );
  }

  estadoFilaTexto(fila: FilaAsignacionSucursal): string {
    if (fila.asignada && fila.habilitado) {
      if (this.estaVencida(fila)) return 'Vencida';
      if (this.esFutura(fila)) return 'Programada';
      return 'Habilitada';
    }
    if (fila.existiaEnBackend) return 'Deshabilitada';
    return 'No asignada';
  }

  guardarSucursales(): void {
    const admin = this.usuarioSucursales();
    if (
      this.modalAbierto() !== 'sucursales' ||
      this.guardandoSucursales() ||
      this.cargandoSucursalesModal() ||
      !admin
    ) {
      return;
    }

    if (this.usuarioAutenticadoId() !== null && admin.usuarioId === this.usuarioAutenticadoId()) {
      this.errorSucursalesModal.set(MENSAJE_AUTOASIGNACION);
      return;
    }

    const dto = this.construirPayloadSucursales(admin.rowVersionUsuario);
    if (!dto) return;

    this.guardandoSucursales.set(true);
    this.errorSucursalesModal.set('');
    this.necesitaRecargarSucursales.set(false);
    this.mensaje.set('');

    this.usuarioSucursalService.actualizarAsignaciones(admin.usuarioId, dto).subscribe({
      next: actualizado => {
        this.usuarioSucursales.set(actualizado);
        this.actualizarConteoUsuario(actualizado);
        this.guardandoSucursales.set(false);
        this.modalAbierto.set(null);
        this.usuarioSeleccionadoSucursales.set(null);
        this.filasSucursales.set([]);
        this.errorSucursalesModal.set('');
        this.necesitaRecargarSucursales.set(false);
        this.mensaje.set('Sucursales asignadas correctamente.');
      },
      error: err => {
        this.guardandoSucursales.set(false);
        this.manejarErrorSucursales(err, 'No se pudieron guardar las asignaciones de sucursal.');
      },
    });
  }

  private cargarDetalleSucursales(usuarioId: number): void {
    const solicitudId = ++this.solicitudSucursalesId;
    this.cargandoSucursalesModal.set(true);
    this.errorSucursalesModal.set('');
    this.necesitaRecargarSucursales.set(false);

    forkJoin({
      admin: this.usuarioSucursalService.obtenerAsignaciones(usuarioId),
      catalogo: this.catalogosService.sucursales(),
    }).subscribe({
      next: ({ admin, catalogo }) => {
        if (solicitudId !== this.solicitudSucursalesId) return;
        this.usuarioSucursales.set(admin);
        const listaCatalogo = Array.isArray(catalogo) ? catalogo : [];
        this.catalogoSucursales.set(listaCatalogo);
        this.actualizarConteoUsuario(admin);
        this.filasSucursales.set(this.construirFilas(admin, listaCatalogo));
        this.cargandoSucursalesModal.set(false);
      },
      error: err => {
        if (solicitudId !== this.solicitudSucursalesId) return;
        this.cargandoSucursalesModal.set(false);
        this.manejarErrorSucursales(err, 'No fue posible consultar las sucursales.', true);
      },
    });
  }

  private construirFilas(
    admin: UsuarioSucursalesAdminDto,
    catalogo: SucursalCatalogo[],
  ): FilaAsignacionSucursal[] {
    const hoy = this.fechaHoyInput();
    const mapa = new Map<number, UsuarioSucursalAsignacionDto>();
    for (const asig of admin.asignaciones ?? []) {
      if (Number.isInteger(asig.sucursalId) && asig.sucursalId > 0) {
        mapa.set(asig.sucursalId, asig);
      }
    }

    const activas = catalogo.filter(s => s.activo && Number.isInteger(s.id) && s.id > 0);
    const filas: FilaAsignacionSucursal[] = activas.map(s => {
      const asig = mapa.get(s.id);
      if (asig) {
        mapa.delete(s.id);
        return {
          sucursalId: s.id,
          codigo: s.codigo,
          nombre: s.nombre,
          tipoSucursal: s.tipoSucursal,
          asignada: asig.habilitado,
          esPrincipal: asig.esPrincipal,
          puedeConsultar: asig.puedeConsultar,
          puedeOperar: asig.puedeOperar,
          fechaInicio: this.aFechaInput(asig.fechaInicio) || hoy,
          fechaFin: this.aFechaInput(asig.fechaFin),
          habilitado: asig.habilitado,
          existiaEnBackend: true,
          estabaHabilitadaEnBackend: asig.habilitado,
        };
      }
      return {
        sucursalId: s.id,
        codigo: s.codigo,
        nombre: s.nombre,
        tipoSucursal: s.tipoSucursal,
        asignada: false,
        esPrincipal: false,
        puedeConsultar: true,
        puedeOperar: false,
        fechaInicio: hoy,
        fechaFin: '',
        habilitado: true,
        existiaEnBackend: false,
        estabaHabilitadaEnBackend: false,
      };
    });

    for (const asig of mapa.values()) {
      filas.push({
        sucursalId: asig.sucursalId,
        codigo: asig.sucursalCodigo,
        nombre: asig.sucursalNombre,
        tipoSucursal: asig.tipoSucursal,
        asignada: asig.habilitado,
        esPrincipal: asig.esPrincipal,
        puedeConsultar: asig.puedeConsultar,
        puedeOperar: asig.puedeOperar,
        fechaInicio: this.aFechaInput(asig.fechaInicio) || hoy,
        fechaFin: this.aFechaInput(asig.fechaFin),
        habilitado: asig.habilitado,
        existiaEnBackend: true,
        estabaHabilitadaEnBackend: asig.habilitado,
        fueraDeCatalogo: true,
      });
    }

    return filas;
  }

  private construirPayloadSucursales(
    rowVersionUsuario: string,
  ): ActualizarUsuarioSucursalesDto | null {
    const filasAEnviar = this.filasSucursales().filter(f => f.asignada || f.existiaEnBackend);

    const idsVistos = new Set<number>();
    const asignaciones: ActualizarUsuarioSucursalItemDto[] = [];
    let cantidadPrincipales = 0;

    for (const fila of filasAEnviar) {
      if (!Number.isInteger(fila.sucursalId) || fila.sucursalId <= 0) {
        this.errorSucursalesModal.set('Se detectó una sucursal con identificador inválido.');
        return null;
      }
      if (idsVistos.has(fila.sucursalId)) {
        this.errorSucursalesModal.set('No se pueden enviar sucursales duplicadas.');
        return null;
      }
      idsVistos.add(fila.sucursalId);

      const habilitada = fila.asignada && fila.habilitado;
      if (habilitada && !fila.fechaInicio) {
        this.errorSucursalesModal.set(
          `Debe indicar la fecha de inicio para la sucursal ${fila.codigo}.`,
        );
        return null;
      }
      if (this.fechaFinInvalida(fila)) {
        this.errorSucursalesModal.set(
          'La fecha de fin no puede ser anterior a la fecha de inicio.',
        );
        return null;
      }
      if (habilitada && fila.puedeOperar && !fila.puedeConsultar) {
        this.errorSucursalesModal.set(
          'Una sucursal con permiso de operación debe incluir permiso de consulta.',
        );
        return null;
      }
      if (habilitada && fila.esPrincipal && !fila.puedeConsultar) {
        this.errorSucursalesModal.set('La sucursal principal debe tener permiso de consulta.');
        return null;
      }

      const esPrincipal = habilitada ? fila.esPrincipal : false;
      if (esPrincipal) cantidadPrincipales++;

      asignaciones.push({
        sucursalId: fila.sucursalId,
        esPrincipal,
        puedeConsultar: fila.puedeConsultar,
        puedeOperar: habilitada ? fila.puedeOperar : false,
        fechaInicio: this.aFechaIso(fila.fechaInicio || this.fechaHoyInput()),
        fechaFin: fila.fechaFin ? this.aFechaFinIso(fila.fechaFin) : null,
        habilitado: habilitada,
      });
    }

    if (cantidadPrincipales > 1) {
      this.errorSucursalesModal.set('Solo puede existir una sucursal principal por usuario.');
      return null;
    }

    return { rowVersionUsuario, asignaciones };
  }

  private manejarErrorSucursales(err: unknown, defecto: string, esConsulta = false): void {
    if (!(err instanceof HttpErrorResponse)) {
      this.errorSucursalesModal.set(defecto);
      return;
    }

    const crudo = mensajeDeError(err, defecto);
    const limpio = this.sanitizarMensajeBackend(crudo, defecto);
    const normalizado = limpio.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    if (err.status === 0) {
      this.errorSucursalesModal.set('No se pudo conectar con el servidor.');
      return;
    }
    if (err.status === 401) {
      if (esConsulta) {
        this.errorSucursalesModal.set('La sesión expiró.');
        this.error.set('La sesión expiró.');
        return;
      }
      this.modalAbierto.set(null);
      this.limpiarEstadoModalSucursales();
      this.error.set('Tu sesión expiró. Inicia sesión nuevamente.');
      this.auth.salir?.().subscribe(() => this.router.navigate(['/']));
      return;
    }
    if (err.status === 403) {
      if (normalizado.includes('propia') || normalizado.includes('autoasign')) {
        this.errorSucursalesModal.set(MENSAJE_AUTOASIGNACION);
        return;
      }
      this.errorSucursalesModal.set(MENSAJE_SIN_PERMISO_SUCURSALES);
      return;
    }
    if (err.status === 404) {
      this.errorSucursalesModal.set('El usuario o la sucursal seleccionada no existe.');
      return;
    }
    if (err.status === 409) {
      this.necesitaRecargarSucursales.set(true);
      this.errorSucursalesModal.set(MENSAJE_CONCURRENCIA_SUCURSALES);
      return;
    }
    if (err.status === 400 || err.status === 422) {
      this.errorSucursalesModal.set(
        limpio !== defecto
          ? limpio
          : 'Los datos de asignación no son válidos. Revise permisos, fechas y sucursales.',
      );
      return;
    }
    if (err.status >= 500) {
      if (esConsulta || defecto === 'No fue posible consultar las sucursales.') {
        this.errorSucursalesModal.set('No fue posible consultar las sucursales.');
      } else {
        this.errorSucursalesModal.set(
          'Ocurrió un error en el servidor. Intente nuevamente en unos minutos.',
        );
      }
      return;
    }
    this.errorSucursalesModal.set(limpio);
  }

  private sanitizarMensajeBackend(texto: string, fallback: string): string {
    if (!texto) return fallback;
    const patronInterno =
      /stack\s*trace|system\.|microsoft\.|sqlclient|sql\s*server|inner\s+exception|\b(select|insert|update|delete)\b[\s\S]*\b(from|into|set|where)\b/i;
    return patronInterno.test(texto) ? fallback : texto;
  }

  private actualizarConteoUsuario(admin: UsuarioSucursalesAdminDto): void {
    const hoy = this.fechaHoyInput();
    const vigentes = (admin.asignaciones ?? []).filter(a => {
      if (!a.habilitado || !a.puedeConsultar) return false;
      const inicio = this.aFechaInput(a.fechaInicio);
      const fin = this.aFechaInput(a.fechaFin);
      if (inicio && inicio > hoy) return false;
      if (fin && fin < hoy) return false;
      return true;
    }).length;
    this.conteoSucursalesPorUsuario.update(actual => ({
      ...actual,
      [admin.usuarioId]: vigentes,
    }));
  }

  private limpiarEstadoModalSucursales(): void {
    this.solicitudSucursalesId++;
    this.usuarioSeleccionadoSucursales.set(null);
    this.usuarioSucursales.set(null);
    this.filasSucursales.set([]);
    this.cargandoSucursalesModal.set(false);
    this.guardandoSucursales.set(false);
    this.errorSucursalesModal.set('');
    this.necesitaRecargarSucursales.set(false);
  }

  private fechaHoyInput(): string {
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }

  private aFechaInput(valor: string | null | undefined): string {
    if (!valor) return '';
    if (/^\d{4}-\d{2}-\d{2}/.test(valor)) return valor.slice(0, 10);
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) return '';
    const anio = fecha.getUTCFullYear();
    const mes = String(fecha.getUTCMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getUTCDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }

  private aFechaIso(fechaInput: string): string {
    return fechaInput.includes('T') ? fechaInput : `${fechaInput}T00:00:00Z`;
  }

  private aFechaFinIso(fechaInput: string): string {
    return fechaInput.includes('T') ? fechaInput : `${fechaInput}T23:59:59Z`;
  }

  private normalizarTextoBusqueda(valor: string): string {
    return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  private formularioVacio(): CrearUsuarioErp {
    return { correo: '', contrasena: '', nombre: '', apellidos: '', tipoDocumento: 'DNI', numeroDocumento: '', roles: [] };
  }
}
