import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { Proveedor } from "../../models/compras/proveedor";

@Injectable({
  providedIn: 'root'
})
export class ProveedorService {
  private http = inject(HttpClient);
  private url = 'https://erp-onemass-backend-h8d8hwd3dncbbhay.canadacentral-01.azurewebsites.net/api/proveedores';

  getProveedores(): Observable<Proveedor[]> {
    return this.http.get<Proveedor[]>(this.url);
  }

  crearProveedor(proveedor: Proveedor): Observable<any> {
    return this.http.post(this.url, proveedor);
  }

  actualizarProveedor(id: number, proveedor: Proveedor): Observable<any> {
    return this.http.put(`${this.url}/${id}`, proveedor);
  }
}
