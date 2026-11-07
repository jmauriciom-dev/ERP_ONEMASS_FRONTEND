import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG }
  from '../../../core/config/api.config';

import {
  ComprobanteProveedorLista
} from '../models/comprobante-proveedor';

@Injectable({
  providedIn: 'root',
})
export class ComprobanteProveedorService {
  private readonly http = inject(HttpClient);

  private readonly url =
    `${API_CONFIG.baseUrl}/comprobantes-proveedor`;

  listar():
    Observable<ComprobanteProveedorLista[]> {
    return this.http.get<ComprobanteProveedorLista[]>(
      this.url
    );
  }
}
