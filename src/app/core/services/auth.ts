import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, map, Observable, of, switchMap, tap, throwError } from 'rxjs';
import { API_CONFIG } from '../config/api.config';
import {
  AlcanceSucursalUsuarioDto,
  SucursalActivaGuardada,
  SucursalAutorizadaDto,
} from '../models/seguridad/sucursal-contexto';
import {
  CambiarContrasenaObligatorioDto,
  CambiarContrasenaObligatorioRespuestaDto,
  RestablecerContrasenaAdminDto,
  RestablecerContrasenaAdminRespuestaDto,
} from '../models/seguridad/contrasena-seguridad';

export type {
  CambiarContrasenaObligatorioDto,
  CambiarContrasenaObligatorioRespuestaDto,
  RestablecerContrasenaAdminDto,
  RestablecerContrasenaAdminRespuestaDto,
} from '../models/seguridad/contrasena-seguridad';

const CLAVE_SESION = 'erp_sesion';
const CLAVE_SUCURSAL_ACTIVA = 'erp_sucursal_activa';

export interface UsuarioErp {
  usuarioId: number;
  usuarioName?: string;
  correo: string;
  nombre: string;
  apellidos: string;
  estado: string;
  habilitado?: boolean;
  roles: string[];
  requiereCambioContrasena?: boolean;
  debeCambiarPassword?: boolean;
  passwordActualizadaEnUtc?: string | null;
  rowVersion?: string | null;
}

export interface RolErp { codigo: string; nombre: string; }
export interface SesionErp {
  token: string;
  expiraUtc: string;
  requiereCambioContrasena?: boolean;
  usuario: UsuarioErp;
}
export interface CrearUsuarioErp {
  correo: string; contrasena: string; nombre: string; apellidos: string;
  tipoDocumento: string; numeroDocumento: string; roles: string[];
}

export interface JwtClaimsErp {
  nameIdentifier?: string;
  correo?: string;
  roles?: string[];
  sucursalId?: number;
  exp?: number;
  [key: string]: unknown;
}

export function decodificarJwtPayload(token: string): JwtClaimsErp | null {
  if (!token || typeof token !== 'string') return null;
  const partes = token.split('.');
  if (partes.length < 2) return null;
  try {
    const base64Url = partes[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const parsed = JSON.parse(jsonPayload);
    const nameIdentifier =
      parsed['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ||
      parsed['nameid'] ||
      parsed['sub'] ||
      parsed['UsuarioId'];

    let roles: string[] = [];
    const rawRoles =
      parsed['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
      parsed['role'] ||
      parsed['roles'];
    if (Array.isArray(rawRoles)) {
      roles = rawRoles.map(String);
    } else if (typeof rawRoles === 'string') {
      roles = [rawRoles];
    }

    const sucursalId = parsed['sucursalId'] ? Number(parsed['sucursalId']) : undefined;
    const exp = typeof parsed['exp'] === 'number' ? parsed['exp'] : undefined;

    return {
      ...parsed,
      nameIdentifier: nameIdentifier ? String(nameIdentifier) : undefined,
      roles,
      sucursalId,
      exp,
    };
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/seguridad`;
  readonly token = signal<string | null>(this.leerToken());
  readonly usuario = signal<UsuarioErp | null>(null);
  readonly requiereCambioContrasena = signal<boolean>(false);
  readonly alcanceSucursales = signal<AlcanceSucursalUsuarioDto | null>(null);
  readonly cargandoSucursales = signal(false);
  readonly sucursalActivaId = signal<number | null>(null);

  readonly sucursales = computed<SucursalAutorizadaDto[]>(
    () => this.alcanceSucursales()?.sucursales ?? [],
  );
  readonly sucursalActiva = computed<SucursalAutorizadaDto | null>(() => {
    const id = this.sucursalActivaId();
    if (id == null) return null;
    return this.sucursales().find(s => s.sucursalId === id) ?? null;
  });
  readonly puedeCambiarSucursal = computed(
    () => this.alcanceSucursales()?.puedeCambiarSucursal ?? false,
  );
  readonly tieneAlcanceGlobal = computed(() => {
    const alcance = this.alcanceSucursales();
    return !!alcance && (alcance.alcanceGlobalConsulta || alcance.alcanceGlobalOperacion);
  });
  readonly claims = computed<JwtClaimsErp | null>(() => {
    const tok = this.token();
    return tok ? decodificarJwtPayload(tok) : null;
  });
  readonly usuarioIdDesdeToken = computed<string | null>(() => {
    return this.claims()?.nameIdentifier ?? null;
  });

  esTokenExpirado(): boolean {
    const claims = this.claims();
    if (!claims?.exp) return false;
    return claims.exp < Math.floor(Date.now() / 1000);
  }

  cerrarSesionLocal(): void {
    this.limpiar();
  }

  marcarCambioContrasenaObligatorio(requerido: boolean): void {
    this.requiereCambioContrasena.set(requerido);
    this.usuario.update(actual =>
      actual
        ? {
            ...actual,
            requiereCambioContrasena: requerido,
            debeCambiarPassword: requerido,
          }
        : actual,
    );
  }

  login(correo: string, contrasena: string): Observable<SesionErp> {
    return this.http.post<SesionErp>(`${this.url}/login`, { correo, contrasena }).pipe(
      map(sesion => {
        const requiereCambio = Boolean(
          sesion.requiereCambioContrasena ??
            sesion.usuario?.requiereCambioContrasena ??
            sesion.usuario?.debeCambiarPassword,
        );
        const usuarioNormalizado: UsuarioErp = {
          ...sesion.usuario,
          requiereCambioContrasena: requiereCambio,
        };
        return {
          ...sesion,
          requiereCambioContrasena: requiereCambio,
          usuario: usuarioNormalizado,
        };
      }),
      tap(sesion => {
        this.token.set(sesion.token);
        this.usuario.set(sesion.usuario);
        this.requiereCambioContrasena.set(Boolean(sesion.requiereCambioContrasena));
        this.alcanceSucursales.set(null);
        this.cargandoSucursales.set(false);
        this.sucursalActivaId.set(null);
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem(CLAVE_SESION, sesion.token);
        }
      }),
      switchMap(sesion =>
        sesion.requiereCambioContrasena
          ? of(sesion)
          : this.cargarAlcanceSucursales().pipe(map(() => sesion)),
      ),
    );
  }

  verificar(): Observable<UsuarioErp | null> {
    if (!this.token() || this.esTokenExpirado()) {
      this.limpiar();
      return of(null);
    }
    return this.http.get<UsuarioErp>(`${this.url}/me`).pipe(
      map(usuario => {
        const requiereCambio = Boolean(
          usuario.requiereCambioContrasena ?? usuario.debeCambiarPassword,
        );
        return {
          ...usuario,
          requiereCambioContrasena: requiereCambio,
        };
      }),
      tap(usuario => {
        this.usuario.set(usuario);
        this.requiereCambioContrasena.set(Boolean(usuario.requiereCambioContrasena));
      }),
      switchMap(usuario => {
        if (usuario.requiereCambioContrasena) {
          return of(usuario);
        }
        const alcanceActual = this.alcanceSucursales();
        if (alcanceActual && alcanceActual.usuarioId === usuario.usuarioId) {
          return of(usuario);
        }
        return this.cargarAlcanceSucursales().pipe(map(() => usuario));
      }),
      catchError(() => { this.limpiar(); return of(null); }),
    );
  }

  cargarAlcanceSucursales(): Observable<AlcanceSucursalUsuarioDto | null> {
    if (!this.token()) {
      this.alcanceSucursales.set(null);
      this.cargandoSucursales.set(false);
      this.limpiarSucursalActiva();
      return of(null);
    }
    this.cargandoSucursales.set(true);
    return this.http.get<AlcanceSucursalUsuarioDto>(`${this.url}/me/sucursales`).pipe(
      tap(alcance => {
        this.cargandoSucursales.set(false);
        this.aplicarAlcance(alcance);
      }),
      catchError(err => {
        this.cargandoSucursales.set(false);
        if (err instanceof HttpErrorResponse && err.status === 401) {
          this.limpiar();
          return throwError(() => err);
        }
        this.alcanceSucursales.set(null);
        this.limpiarSucursalActiva();
        return of(null);
      }),
    );
  }

  aplicarAlcance(alcance: AlcanceSucursalUsuarioDto): void {
    this.alcanceSucursales.set(alcance);
    const disponibles = (alcance.sucursales ?? []).filter(
      s => Number.isInteger(s.sucursalId) && s.sucursalId > 0,
    );

    if (disponibles.length === 0) {
      this.limpiarSucursalActiva();
      return;
    }

    if (disponibles.length === 1) {
      const unicaId = disponibles[0].sucursalId;
      this.sucursalActivaId.set(unicaId);
      this.guardarSucursalActiva(alcance.usuarioId, unicaId);
      return;
    }

    const guardada = this.leerSucursalActiva();
    const esGuardadaValida =
      guardada !== null &&
      guardada.usuarioId === alcance.usuarioId &&
      disponibles.some(s => s.sucursalId === guardada.sucursalId);

    const esPrincipalValida =
      alcance.sucursalPrincipalId != null &&
      disponibles.some(s => s.sucursalId === alcance.sucursalPrincipalId);

    const seleccionadaId = esGuardadaValida
      ? guardada.sucursalId
      : esPrincipalValida
        ? (alcance.sucursalPrincipalId as number)
        : disponibles[0].sucursalId;

    this.sucursalActivaId.set(seleccionadaId);
    this.guardarSucursalActiva(alcance.usuarioId, seleccionadaId);
  }

  seleccionarSucursal(sucursalId: number): void {
    const alcance = this.alcanceSucursales();
    if (!alcance || !Number.isInteger(sucursalId) || sucursalId <= 0) return;

    const disponibles = alcance.sucursales ?? [];
    const autorizada = disponibles.some(s => s.sucursalId === sucursalId);
    if (!autorizada) return;

    if (disponibles.length > 1 && !alcance.puedeCambiarSucursal) return;

    this.sucursalActivaId.set(sucursalId);
    this.guardarSucursalActiva(alcance.usuarioId, sucursalId);
  }

  leerSucursalActiva(): SucursalActivaGuardada | null {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(CLAVE_SUCURSAL_ACTIVA);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<SucursalActivaGuardada> | null;
      if (
        !parsed ||
        typeof parsed.usuarioId !== 'number' ||
        !Number.isInteger(parsed.usuarioId) ||
        parsed.usuarioId <= 0 ||
        typeof parsed.sucursalId !== 'number' ||
        !Number.isInteger(parsed.sucursalId) ||
        parsed.sucursalId <= 0
      ) {
        return null;
      }
      return { usuarioId: parsed.usuarioId, sucursalId: parsed.sucursalId };
    } catch {
      return null;
    }
  }

  guardarSucursalActiva(usuarioId: number, sucursalId: number): void {
    if (
      typeof sessionStorage === 'undefined' ||
      !Number.isInteger(usuarioId) ||
      usuarioId <= 0 ||
      !Number.isInteger(sucursalId) ||
      sucursalId <= 0
    ) {
      return;
    }
    sessionStorage.setItem(
      CLAVE_SUCURSAL_ACTIVA,
      JSON.stringify({ usuarioId, sucursalId }),
    );
  }

  limpiarSucursalActiva(): void {
    this.sucursalActivaId.set(null);
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(CLAVE_SUCURSAL_ACTIVA);
    }
  }

  salir(): Observable<unknown> {
    if (!this.token()) { this.limpiar(); return of(null); }
    return this.http.post(`${this.url}/logout`, {}).pipe(
      catchError(() => of(null)),
      tap(() => this.limpiar()),
    );
  }

  tieneRol(...roles: string[]): boolean { return this.usuario()?.roles.some(rol => roles.includes(rol)) ?? false; }
  roles(): Observable<RolErp[]> { return this.http.get<RolErp[]>(`${this.url}/roles`); }
  usuarios(): Observable<UsuarioErp[]> { return this.http.get<UsuarioErp[]>(`${this.url}/usuarios`); }
  crearUsuario(dto: CrearUsuarioErp): Observable<UsuarioErp> { return this.http.post<UsuarioErp>(`${this.url}/usuarios`, dto); }
  asignarRoles(id: number, roles: string[]): Observable<UsuarioErp> {
    return this.http.put<UsuarioErp>(`${this.url}/usuarios/${id}/roles`, { roles });
  }
  cambiarEstadoUsuario(id: number, activar: boolean): Observable<UsuarioErp> {
    return this.http.put<UsuarioErp>(`${this.url}/usuarios/${id}/estado`, { activar });
  }
  restablecerContrasenaUsuario(
    usuarioId: number,
    dto: RestablecerContrasenaAdminDto,
  ): Observable<RestablecerContrasenaAdminRespuestaDto> {
    const body: RestablecerContrasenaAdminDto = {
      nuevaContrasena: dto.nuevaContrasena,
      confirmarContrasena: dto.confirmarContrasena,
      debeCambiarContrasena: dto.debeCambiarContrasena,
      cerrarSesiones: dto.cerrarSesiones,
    };
    const motivoLimpio = dto.motivo?.trim();
    if (motivoLimpio) {
      body.motivo = motivoLimpio;
    }
    const rowVersionLimpia = dto.rowVersionUsuario?.trim();
    if (rowVersionLimpia) {
      body.rowVersionUsuario = rowVersionLimpia;
    }
    return this.http.patch<RestablecerContrasenaAdminRespuestaDto>(
      `${this.url}/usuarios/${usuarioId}/restablecer-contrasena`,
      body,
    );
  }
  cambiarContrasenaObligatorio(
    dto: CambiarContrasenaObligatorioDto,
  ): Observable<CambiarContrasenaObligatorioRespuestaDto> {
    return this.http
      .post<CambiarContrasenaObligatorioRespuestaDto>(
        `${this.url}/cambiar-contrasena-obligatorio`,
        {
          nuevaContrasena: dto.nuevaContrasena,
          confirmarContrasena: dto.confirmarContrasena,
        },
      )
      .pipe(
        tap(res => {
          this.requiereCambioContrasena.set(false);
          this.usuario.update(actual =>
            actual
              ? {
                  ...actual,
                  requiereCambioContrasena: false,
                  debeCambiarPassword: false,
                  passwordActualizadaEnUtc:
                    res.passwordActualizadaEnUtc ?? actual.passwordActualizadaEnUtc,
                }
              : actual,
          );
        }),
      );
  }

  private limpiar(): void {
    this.token.set(null);
    this.usuario.set(null);
    this.requiereCambioContrasena.set(false);
    this.alcanceSucursales.set(null);
    this.cargandoSucursales.set(false);
    this.limpiarSucursalActiva();
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(CLAVE_SESION);
    }
  }
  private leerToken(): string | null { return typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem(CLAVE_SESION); }
}
