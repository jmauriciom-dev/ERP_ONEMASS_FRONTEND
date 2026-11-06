import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Proveedor } from "../../models/compras/proveedor";
import { Observable } from "rxjs";

@Injectable({
  providedIn: 'root'
})

export class ProveedorService{

  private http = inject(HttpClient);
  private url = 'https://erp-onemass-backend-h8d8hwd3dncbbhay.canadacentral-01.azurewebsites.net/api/proveedores';

  getProveedores():Observable<Proveedor[]>{
    return this.http.get<Proveedor[]>(this.url);
  }
}
