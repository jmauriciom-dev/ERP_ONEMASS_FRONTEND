import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ProductoCatalogo } from '../../../../core/models/compras/catalogos';
import {
  SolicitudPedido as SolicitudPedidoModelo,
  SolicitudPedidoGuardar,
} from '../../../../core/models/compras/solicitud-pedido';
import { CatalogosService } from '../../../../core/services/compras/catalogos.service';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';
import { CatalogoServicioService, ServicioCatalogo } from '../../../../core/services/compras/catalogo-servicio.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';
import { descargarSolicitudPedidoPdf, verSolicitudPedidoPdf } from '../../../../core/utils/solicitud-pedido-pdf';
import { SOLICITUDES_PERSONALES } from '../../../../core/config/solicitudes.config';

type TipoSolicitud = 'MATERIAL' | 'ACTIVO' | 'SERVICIO';

interface LineaForm {
  clave: string; // identifica la línea para sumar o quitar
  productoId: number | null;
  sku: string;
  descripcion: string;
  unidad: string;
  cantidad: number;
}

interface OpcionCatalogo {
  valor: string;
  texto: string;
}

@Component({
  selector: 'app-solicitud-pedido',
  imports: [FormsModule, RouterLink],
  templateUrl: './solicitud-pedido.html',
  styleUrl: './solicitud-pedido.css',
})
export class SolicitudPedido implements OnInit {
  readonly personal = inject(SOLICITUDES_PERSONALES);
  readonly rutaBandeja = this.personal ? '/solicitudes-compra/mis-solicitudes' : '/compras/solicitudes/bandeja';
  private readonly ruta = inject(ActivatedRoute);
  private readonly catalogos = inject(CatalogosService);
  private readonly solicitudes = inject(SolicitudPedidoService);
  private readonly serviciosApi = inject(CatalogoServicioService);

  readonly areas = ['Almacén CEDI', 'Sistemas', 'Mantenimiento', 'Finanzas', 'Comercial', 'Transporte', 'Inventarios', 'Tiendas', 'Compras', 'Planeamiento', 'Recursos Humanos', 'Atención al Cliente'];
  readonly fecha = new Date().toLocaleDateString('es-PE');

  // Catálogo real de productos
  productos = signal<ProductoCatalogo[]>([]);
  servicios = signal<ServicioCatalogo[]>([]);
  nuevoServicioCodigo = signal('');
  nuevoServicioNombre = signal('');
  cargandoCatalogo = signal(true);

  // Cabecera
  tipo = signal<TipoSolicitud>('MATERIAL');
  area = signal('');
  observacion = signal('');

  // Detalle
  itemSel = signal('');
  cantidad = signal<number | null>(null);
  lineas = signal<LineaForm[]>([]);

  // Estado de la pantalla
  corrigiendoId = signal<number | null>(null);
  original = signal<SolicitudPedidoModelo | null>(null);
  enviando = signal(false);
  enviada = signal<SolicitudPedidoModelo | null>(null);
  error = signal<string | null>(null);

  corrigiendo = computed(() => this.corrigiendoId() !== null);

  itemsCatalogo = computed<OpcionCatalogo[]>(() =>
    this.tipo() !== 'SERVICIO'
      ? this.productos()
          .filter((p) => p.tipoCatalogo === this.tipo())
          .map((p) => ({ valor: String(p.id), texto: `${p.sku} · ${p.nombre}` }))
      : this.servicios().map((s) => ({ valor: s.nombre, texto: `${s.codigo} · ${s.nombre}` }))
  );

  puedeAgregar = computed(() => this.itemSel() !== '' && (this.cantidad() ?? 0) > 0);
  puedeEnviar = computed(
    () => this.area() !== '' && this.lineas().length > 0 && !this.enviando()
  );
  totalUnidades = computed(() => this.lineas().reduce((s, l) => s + l.cantidad, 0));

  ngOnInit(): void {
    this.cargarServicios();
    this.catalogos.productos().subscribe({
      next: (datos) => {
        this.productos.set(datos);
        this.cargandoCatalogo.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err, 'No se pudo cargar el catálogo de productos.'));
        this.cargandoCatalogo.set(false);
      },
    });

    // Actividad "Corregir solicitud": llega desde la bandeja con ?corregir=<id>
    const id = Number(this.ruta.snapshot.queryParamMap.get('corregir'));
    if (id > 0) {
      this.cargarParaCorregir(id);
    }
  }

  private cargarParaCorregir(id: number): void {
    this.solicitudes.obtener(id).subscribe({
      next: (s) => {
        if (s.estado !== 'RECHAZADA') {
          this.error.set('Solo se pueden corregir solicitudes rechazadas.');
          return;
        }

        this.corrigiendoId.set(s.id);
        this.original.set(s);
        this.tipo.set(s.tipo === 'SERVICIO' ? 'SERVICIO' : s.tipo === 'ACTIVO' ? 'ACTIVO' : 'MATERIAL');
        this.area.set(s.areaSolicitante);
        this.observacion.set(s.observacion ?? '');
        this.lineas.set(
          s.detalles.map((d) => ({
            clave: d.productoId ? `P${d.productoId}` : `S|${d.descripcion}`,
            productoId: d.productoId,
            sku: d.productoSku ?? '',
            descripcion: d.descripcion,
            unidad: d.unidad,
            cantidad: d.cantidad,
          }))
        );
      },
      error: (err) =>
        this.error.set(mensajeDeError(err, 'No se pudo cargar la solicitud a corregir.')),
    });
  }

  cambiarTipo(t: TipoSolicitud): void {
    if (this.tipo() === t) return;
    this.tipo.set(t);
    this.itemSel.set('');
    this.cantidad.set(null);
    this.lineas.set([]);
  }

  agregar(): void {
    const cant = this.cantidad() ?? 0;
    if (!this.itemSel() || cant <= 0) return;

    let nueva: LineaForm;

    if (this.tipo() !== 'SERVICIO') {
      const p = this.productos().find(
        (x) => String(x.id) === this.itemSel() && x.tipoCatalogo === this.tipo()
      );
      if (!p) return;

      nueva = {
        clave: `P${p.id}`,
        productoId: p.id,
        sku: p.sku,
        descripcion: p.nombre,
        unidad: p.unidad ?? 'UND',
        cantidad: cant,
      };
    } else {
      nueva = {
        clave: `S|${this.itemSel()}`,
        productoId: null,
        sku: '',
        descripcion: this.itemSel(),
        unidad: 'SERV',
        cantidad: cant,
      };
    }

    const existe = this.lineas().some((l) => l.clave === nueva.clave);

    this.lineas.update((ls) =>
      existe
        ? ls.map((l) => (l.clave === nueva.clave ? { ...l, cantidad: l.cantidad + cant } : l))
        : [...ls, nueva]
    );

    this.itemSel.set('');
    this.cantidad.set(null);
  }

  cargarServicios(): void {
    this.serviciosApi.listar().subscribe({
      next: datos => this.servicios.set(datos),
      error: err => this.error.set(mensajeDeError(err, 'No se pudo cargar el catálogo de servicios.')),
    });
  }

  crearServicio(): void {
    const codigo = this.nuevoServicioCodigo().trim();
    const nombre = this.nuevoServicioNombre().trim();
    if (!codigo || !nombre) return;
    this.serviciosApi.crear(codigo, nombre).subscribe({
      next: s => {
        this.servicios.update(lista => [...lista, s].sort((a, b) => a.nombre.localeCompare(b.nombre)));
        this.itemSel.set(s.nombre);
        this.nuevoServicioCodigo.set('');
        this.nuevoServicioNombre.set('');
      },
      error: err => this.error.set(mensajeDeError(err, 'No se pudo registrar el servicio.')),
    });
  }

  quitar(clave: string): void {
    this.lineas.update((ls) => ls.filter((l) => l.clave !== clave));
  }

  enviar(): void {
    if (!this.puedeEnviar()) return;

    const dto: SolicitudPedidoGuardar = {
      areaSolicitante: this.area(),
      tipo: this.tipo(),
      observacion: this.observacion().trim() || undefined,
      detalles: this.lineas().map((l) => ({
        productoId: l.productoId,
        descripcion: l.productoId ? undefined : l.descripcion,
        cantidad: l.cantidad,
      })),
    };

    this.enviando.set(true);
    this.error.set(null);

    const id = this.corrigiendoId();
    const peticion = id !== null
      ? this.solicitudes.corregir(id, dto)
      : this.solicitudes.crear(dto);

    peticion.subscribe({
      next: (s) => {
        this.enviada.set(s);
        this.enviando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err, 'No se pudo guardar la solicitud.'));
        this.enviando.set(false);
      },
    });
  }

  nueva(): void {
    this.corrigiendoId.set(null);
    this.original.set(null);
    this.enviada.set(null);
    this.error.set(null);
    this.tipo.set('MATERIAL');
    this.area.set('');
    this.observacion.set('');
    this.itemSel.set('');
    this.cantidad.set(null);
    this.lineas.set([]);
  }

  verPdf(solicitud: SolicitudPedidoModelo): void {
    void verSolicitudPedidoPdf(solicitud).catch(e => this.error.set(mensajeDeError(e, 'No se pudo abrir el PDF.')));
  }

  descargarPdf(solicitud: SolicitudPedidoModelo): void {
    void descargarSolicitudPedidoPdf(solicitud).catch(e => this.error.set(mensajeDeError(e, 'No se pudo descargar el PDF.')));
  }
}
