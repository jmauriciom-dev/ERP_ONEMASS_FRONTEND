import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

import {
  claseEstado,
  ESTADOS_SOLICITUD,
  etiquetaEstado,
} from '../../../../core/models/compras/estados-compras';
import { SolicitudPedidoLista } from '../../../../core/models/compras/solicitud-pedido';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';
import { descargarSolicitudPedidoPdf, verSolicitudPedidoPdf } from '../../../../core/utils/solicitud-pedido-pdf';
import { SOLICITUDES_PERSONALES } from '../../../../core/config/solicitudes.config';
import { AuthService } from '../../../../core/services/auth';
import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';

@Component({
  selector: 'app-bandeja-solicitudes',
  imports: [RouterLink, DatePipe, FormsModule],
  templateUrl: './bandeja-solicitudes.html',
  styleUrl: './bandeja-solicitudes.css',
})
export class BandejaSolicitudes implements OnInit {
  readonly personal = inject(SOLICITUDES_PERSONALES);
  readonly rutaNueva = this.personal ? '/solicitudes-compra/nueva' : '/compras/solicitudes/nueva';
  private readonly servicio = inject(SolicitudPedidoService);
  readonly auth = inject(AuthService);
  readonly puedeSolicitar = () => this.auth.tieneRol('SOLICITANTE_AREA', ROL_GENERAL_PRUEBAS);
  readonly puedeAutorizar = () => this.auth.tieneRol('JEFATURA_AREA', ROL_GENERAL_PRUEBAS);
  readonly puedeCotizar = () => this.auth.tieneRol('ANALISTA_COMPRAS', ROL_GENERAL_PRUEBAS);

  readonly estados = ESTADOS_SOLICITUD;
  readonly filtros = [{ valor: 'TODAS', etiqueta: 'Todas', clase: '' }, ...ESTADOS_SOLICITUD];

  filtro = signal('TODAS');
  busqueda = signal('');
  pagina = signal(1);
  readonly porPagina = 8;
  solicitudes = signal<SolicitudPedidoLista[]>([]);
  cargando = signal(true);
  error = signal<string | null>(null);

  coincidencias = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return this.solicitudes().filter(s =>
      `${s.numero} ${s.areaSolicitante} ${s.tipo}`.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(texto)
    );
  });

  filas = computed(() =>
    this.filtro() === 'TODAS'
      ? this.coincidencias()
      : this.coincidencias().filter((s) => s.estado === this.filtro())
  );
  totalPaginas = computed(() => Math.max(1, Math.ceil(this.filas().length / this.porPagina)));
  paginaActual = computed(() => Math.min(this.pagina(), this.totalPaginas()));
  filasPagina = computed(() => this.filas().slice(
    (this.paginaActual() - 1) * this.porPagina, this.paginaActual() * this.porPagina
  ));
  desde = computed(() => this.filas().length ? (this.paginaActual() - 1) * this.porPagina + 1 : 0);
  hasta = computed(() => Math.min(this.paginaActual() * this.porPagina, this.filas().length));

  buscar(texto: string): void {
    this.busqueda.set(texto);
    this.pagina.set(1);
  }

  filtrar(estado: string): void {
    this.filtro.set(estado);
    this.pagina.set(1);
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.servicio.listar().subscribe({
      next: (datos) => {
        this.solicitudes.set(datos);
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err, 'No se pudieron cargar las solicitudes.'));
        this.cargando.set(false);
      },
    });
  }

  cantidad(valor: string): number {
    return valor === 'TODAS'
      ? this.coincidencias().length
      : this.coincidencias().filter((s) => s.estado === valor).length;
  }

  etiqueta(estado: string): string {
    return etiquetaEstado(this.estados, estado);
  }

  clase(estado: string): string {
    return claseEstado(this.estados, estado);
  }

  pdf(id: number, descargar = false): void {
    const ventana = descargar ? null : window.open('', '_blank');
    if (!descargar && !ventana) { this.error.set('Permite las ventanas emergentes para ver el PDF.'); return; }
    if (ventana) ventana.document.body.textContent = 'Cargando solicitud...';
    this.servicio.obtener(id).subscribe({
      next: solicitud => void (descargar ? descargarSolicitudPedidoPdf(solicitud) : verSolicitudPedidoPdf(solicitud, ventana))
        .catch(e => this.error.set(mensajeDeError(e, 'No se pudo generar el PDF.'))),
      error: err => { ventana?.close(); this.error.set(mensajeDeError(err, 'No se pudo cargar la solicitud para el PDF.')); },
    });
  }
}
