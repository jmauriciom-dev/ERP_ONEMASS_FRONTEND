import { Component, HostListener, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AuthService, CrearUsuarioErp, RolErp, UsuarioErp } from '../../../../core/services/auth';
import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';

const GRUPOS = [
  { nombre: 'Acceso de pruebas', codigos: [ROL_GENERAL_PRUEBAS] },
  { nombre: 'Seguridad', codigos: ['ADMIN_ERP', 'AUDITOR', 'GERENCIA'] },
  { nombre: 'Datos maestros', codigos: ['GESTOR_MAESTROS'] },
  { nombre: 'Compras', codigos: ['SOLICITANTE_AREA', 'JEFATURA_AREA', 'ANALISTA_COMPRAS', 'COMITE_COMPRAS'] },
  { nombre: 'Recepción, inventario y activos', codigos: ['OPERADOR_RECEPCION', 'INSPECTOR_CALIDAD', 'CONTROL_INVENTARIO', 'CONTROL_PATRIMONIAL'] },
  { nombre: 'Distribución y transporte', codigos: ['OPERADOR_TIENDA', 'COORDINADOR_DISTRIBUCION', 'OPERARIO_CEDI', 'CONDUCTOR'] },
  { nombre: 'Planeamiento', codigos: ['ANALISTA_PLANEAMIENTO'] },
  { nombre: 'Finanzas', codigos: ['ANALISTA_CXP', 'PROGRAMADOR_PAGOS', 'AUTORIZADOR_PAGOS', 'EJECUTOR_TESORERIA', 'CONTADOR'] },
  { nombre: 'Ventas y CRM', codigos: ['VENDEDOR_CAJERO', 'ATENCION_CLIENTE'] },
];
const ROLES_EXCLUSIVOS = ['ADMIN_ERP', 'AUDITOR', 'GERENCIA', ROL_GENERAL_PRUEBAS];

@Component({
  selector: 'app-usuarios-seguridad',
  imports: [FormsModule],
  templateUrl: './usuarios-seguridad.html',
  styleUrl: './usuarios-seguridad.css',
})
export class UsuariosSeguridad implements OnInit {
  private readonly auth = inject(AuthService);
  readonly grupos = GRUPOS;
  readonly rolGeneral = ROL_GENERAL_PRUEBAS;
  readonly usuarios = signal<UsuarioErp[]>([]);
  readonly roles = signal<RolErp[]>([]);
  readonly editando = signal<UsuarioErp | null>(null);
  readonly modalAbierto = signal<'nuevo' | 'editar' | null>(null);
  readonly rolesEdicion = signal<string[]>([]);
  readonly procesando = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');
  nuevo: CrearUsuarioErp = this.formularioVacio();

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    forkJoin({ usuarios: this.auth.usuarios(), roles: this.auth.roles() }).subscribe({
      next: datos => { this.usuarios.set(datos.usuarios); this.roles.set(datos.roles); },
      error: err => this.error.set(mensajeDeError(err, 'No se pudieron cargar los usuarios y roles.')),
    });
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
    if (this.procesando()) return;
    this.error.set('');
    this.modalAbierto.set('nuevo');
  }

  cerrarModal(): void {
    if (this.procesando()) return;
    this.modalAbierto.set(null);
    this.editando.set(null);
    this.error.set('');
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void { if (this.modalAbierto()) this.cerrarModal(); }

  crear(): void {
    if (this.procesando() || this.modalAbierto() !== 'nuevo' || !this.nuevo.roles.length) return;
    this.procesando.set(true); this.error.set(''); this.mensaje.set('');
    this.auth.crearUsuario(this.nuevo).subscribe({
      next: usuario => {
        this.usuarios.update(lista => [...lista, usuario].sort((a, b) => a.correo.localeCompare(b.correo)));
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

  private formularioVacio(): CrearUsuarioErp {
    return { correo: '', contrasena: '', nombre: '', apellidos: '', tipoDocumento: 'DNI', numeroDocumento: '', roles: [] };
  }
}
