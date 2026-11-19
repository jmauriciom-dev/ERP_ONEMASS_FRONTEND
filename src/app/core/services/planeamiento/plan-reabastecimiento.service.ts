import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import {
  DecisionPlanReabastecimiento,
  GenerarPlanReabastecimiento,
  OrdenReposicion,
  OrdenReposicionDetalle,
  PlanGenerado,
  PlanReabastecimiento,
  ProgramarOrdenReposicion,
} from '../../models/planeamiento/plan-reabastecimiento';

@Injectable({
  providedIn: 'root',
})
export class PlanReabastecimientoService {
  private readonly http = inject(HttpClient);

  // Coincide con [Route("api/planeamiento/reabastecimiento")] del backend
  private readonly url = `${API_CONFIG.baseUrl}/planeamiento/reabastecimiento`;

  getPlanesPorCiclo(cicloId: number): Observable<PlanReabastecimiento[]> {
    return this.http.get<PlanReabastecimiento[]>(`${this.url}/ciclo/${cicloId}`);
  }

  getPlan(id: number): Observable<PlanReabastecimiento> {
    return this.http.get<PlanReabastecimiento>(`${this.url}/${id}`);
  }

  getOrdenes(planId: number): Observable<OrdenReposicion[]> {
    return this.http.get<OrdenReposicion[]>(`${this.url}/${planId}/ordenes`);
  }

  getDetalles(ordenId: number): Observable<OrdenReposicionDetalle[]> {
    return this.http.get<OrdenReposicionDetalle[]>(`${this.url}/ordenes/${ordenId}/detalles`);
  }

  generar(cuerpo: GenerarPlanReabastecimiento): Observable<PlanGenerado> {
    return this.http.post<PlanGenerado>(`${this.url}/generar`, cuerpo);
  }

  enviarAAutorizacion(id: number): Observable<PlanReabastecimiento> {
    return this.http.post<PlanReabastecimiento>(`${this.url}/${id}/enviar-autorizacion`, {});
  }

  autorizar(id: number, cuerpo: DecisionPlanReabastecimiento): Observable<PlanReabastecimiento> {
    return this.http.post<PlanReabastecimiento>(`${this.url}/${id}/autorizar`, cuerpo);
  }

  devolver(id: number, cuerpo: DecisionPlanReabastecimiento): Observable<PlanReabastecimiento> {
    return this.http.post<PlanReabastecimiento>(`${this.url}/${id}/devolver`, cuerpo);
  }

  enviarAPO01(id: number): Observable<PlanReabastecimiento> {
    return this.http.post<PlanReabastecimiento>(`${this.url}/${id}/enviar-po01`, {});
  }

  programarOrden(ordenId: number, cuerpo: ProgramarOrdenReposicion): Observable<void> {
    return this.http.put<void>(`${this.url}/ordenes/${ordenId}/programacion`, cuerpo);
  }

  anularOrden(ordenId: number): Observable<void> {
    return this.http.post<void>(`${this.url}/ordenes/${ordenId}/anular`, {});
  }

  aprobarCantidad(detalleId: number, cantidadAprobada: number): Observable<void> {
    return this.http.put<void>(`${this.url}/detalles/${detalleId}/cantidad-aprobada`, {
      cantidadAprobada,
    });
  }
}
