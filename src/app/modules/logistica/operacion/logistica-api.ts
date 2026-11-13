import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LogisticaApi {
  async solicitar<T>(ruta: string, metodo = 'GET', datos?: unknown): Promise<T> {
    const respuesta = await fetch('/api/' + ruta, {
      method: metodo,
      headers: datos === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: datos === undefined ? undefined : JSON.stringify(datos),
    });

    if (respuesta.status === 204) return undefined as T;
    const json = respuesta.headers.get('content-type')?.includes('json')
      ? await respuesta.json()
      : null;
    if (!respuesta.ok || json === null) {
      const validaciones = Object.values(json?.errors ?? {}).flat().join(' ');
      throw new Error(json?.mensaje || validaciones || `Error de API (${respuesta.status}). Verifica que el backend esté activo.`);
    }

    return json as T;
  }
}
