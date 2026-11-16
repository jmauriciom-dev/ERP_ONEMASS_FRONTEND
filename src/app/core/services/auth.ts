import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { catchError, Observable, of, tap } from 'rxjs';
import { API_CONFIG } from '../config/api.config';

export interface UsuarioErp {
  usuarioId: number;
  correo: string;
  nombre: string;
  apellidos: string;
  estado: string;
  roles: string[];
}

export interface RolErp { codigo: string; nombre: string; }
export interface SesionErp { token: string; expiraUtc: string; usuario: UsuarioErp; }
export interface CrearUsuarioErp {
  correo: string; contrasena: string; nombre: string; apellidos: string;
  tipoDocumento: string; numeroDocumento: string; roles: string[];
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/seguridad`;
  readonly token = signal<string | null>(this.leerToken());
  readonly usuario = signal<UsuarioErp | null>(null);

  login(correo: string, contrasena: string): Observable<SesionErp> {
    return this.http.post<SesionErp>(`${this.url}/login`, { correo, contrasena }).pipe(tap(sesion => {
      this.token.set(sesion.token);
      this.usuario.set(sesion.usuario);
      sessionStorage.setItem('erp_sesion', sesion.token);
    }));
  }

  verificar(): Observable<UsuarioErp | null> {
    if (!this.token()) return of(null);
    return this.http.get<UsuarioErp>(`${this.url}/me`).pipe(
      tap(usuario => this.usuario.set(usuario)),
      catchError(() => { this.limpiar(); return of(null); }),
    );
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

  private limpiar(): void {
    this.token.set(null); this.usuario.set(null); sessionStorage.removeItem('erp_sesion');
  }
  private leerToken(): string | null { return typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem('erp_sesion'); }
}
