import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  ActualizarUsuarioSucursalesDto,
  UsuarioSucursalesAdminDto,
} from '../../models/seguridad/usuario-sucursal';

@Injectable({ providedIn: 'root' })
export class UsuarioSucursalService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/seguridad/usuarios`;

  obtenerAsignaciones(usuarioId: number): Observable<UsuarioSucursalesAdminDto> {
    return this.http.get<UsuarioSucursalesAdminDto>(`${this.url}/${usuarioId}/sucursales`);
  }

  actualizarAsignaciones(
    usuarioId: number,
    dto: ActualizarUsuarioSucursalesDto,
  ): Observable<UsuarioSucursalesAdminDto> {
    return this.http.put<UsuarioSucursalesAdminDto>(`${this.url}/${usuarioId}/sucursales`, dto);
  }
}
