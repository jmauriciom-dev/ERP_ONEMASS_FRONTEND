import { inject, Injectable, isDevMode } from '@angular/core';
import { API_CONFIG } from '../../../core/config/api.config';
import { AuthService } from '../../../core/services/auth';

@Injectable({ providedIn: 'root' })
export class LogisticaApi {
  private readonly auth = inject(AuthService);
  private readonly baseUrl = isDevMode() ? '/api' : API_CONFIG.baseUrl;

  async solicitar<T>(ruta: string, metodo = 'GET', datos?: unknown): Promise<T> {
    const respuesta = await this.enviar(ruta, metodo, datos);
    if (respuesta.status === 204) return undefined as T;

    const json = await this.leerJson(respuesta);
    if (json === null) throw new Error('La API devolvió una respuesta inesperada.');
    return json as T;
  }

  async descargarArchivo(ruta: string, nombre: string): Promise<void> {
    const respuesta = await this.enviar(ruta, 'GET');
    const url = URL.createObjectURL(await respuesta.blob());
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private async enviar(ruta: string, metodo: string, datos?: unknown): Promise<Response> {
    const headers = new Headers();
    const token = this.auth.token();
    if (token) headers.set('Authorization', 'Bearer ' + token);
    const esFormulario = datos instanceof FormData;
    if (datos !== undefined && !esFormulario) headers.set('Content-Type', 'application/json');

    const respuesta = await fetch(this.baseUrl + '/' + ruta, {
      method: metodo,
      headers,
      body: esFormulario ? datos : datos === undefined ? undefined : JSON.stringify(datos),
    });

    if (respuesta.status === 401) throw new Error('Inicia sesión para acceder a Logística.');
    if (respuesta.status === 403) throw new Error('Tu usuario no tiene permiso para esta operación.');
    if (!respuesta.ok) {
      const json = await this.leerJson(respuesta);
      const validaciones = Object.values(json?.errors ?? {}).flat().join(' ');
      throw new Error(json?.mensaje || validaciones || `Error de API (${respuesta.status}). No se pudo completar la operación.`);
    }

    return respuesta;
  }

  private leerJson(respuesta: Response): Promise<{
    mensaje?: string;
    errors?: Record<string, string[]>;
  } | null> {
    return respuesta.headers.get('content-type')?.includes('json') ? respuesta.json() : Promise.resolve(null);
  }
}
