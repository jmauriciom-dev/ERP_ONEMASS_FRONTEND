import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';

import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';
import { ProductoCatalogo } from '../../../../core/models/compras/catalogos';
import {
  CorregirSolicitudPedidoDto,
  CrearSolicitudPedidoDto,
  SolicitudPedido as SolicitudPedidoModelo,
} from '../../../../core/models/compras/solicitud-pedido';
import { AuthService } from '../../../../core/services/auth';
import { CatalogosService } from '../../../../core/services/compras/catalogos.service';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';
import { CatalogoServicioService, ServicioCatalogo } from '../../../../core/services/compras/catalogo-servicio.service';
import {
  MENSAJE_SESION_EXPIRADA,
  mensajeErrorSolicitudPedido,
} from '../../../../core/utils/mensaje-error-solicitud-pedido';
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
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly catalogos = inject(CatalogosService);
  private readonly solicitudes = inject(SolicitudPedidoService);
  private readonly serviciosApi = inject(CatalogoServicioService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly destroyRef = inject(DestroyRef);

  readonly areas = ['Almacén CEDI', 'Sistemas', 'Mantenimiento', 'Finanzas', 'Comercial', 'Transporte', 'Inventarios', 'Tiendas', 'Compras', 'Planeamiento', 'Recursos Humanos', 'Atención al Cliente'];
  readonly fecha = new Date().toLocaleDateString('es-PE');

  // Catálogo real de productos
  productos = signal<ProductoCatalogo[]>([]);
  servicios = signal<ServicioCatalogo[]>([]);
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
  sucursalFormularioId = signal<number | null>(null);

  corrigiendo = computed(() => this.corrigiendoId() !== null);
  sucursalActiva = computed(() => this.auth.sucursalActiva());
  sucursalActivaId = computed(() => this.auth.sucursalActivaId());
  sucursalActivaValida = computed(() => {
    const sucursal = this.sucursalActiva();
    const id = this.sucursalActivaId();
    return !!sucursal && id !== null && Number.isInteger(id) && id > 0 && sucursal.sucursalId === id;
  });
  sucursalCambioDetectado = computed(
    () => !this.corrigiendo() && this.sucursalFormularioId() !== this.sucursalActivaId(),
  );
  puedeSolicitarRol = computed(() =>
    this.auth.tieneRol('SOLICITANTE_AREA', ROL_GENERAL_PRUEBAS),
  );
  puedeCorregirSolicitud = computed(() => {
    const original = this.original();
    if (
      !this.corrigiendo() ||
      original?.estado !== 'RECHAZADA' ||
      original.sucursalId === null ||
      !Number.isInteger(original.sucursalId) ||
      original.sucursalId <= 0 ||
      !this.puedeSolicitarRol() ||
      (!this.auth.tieneRol(ROL_GENERAL_PRUEBAS) &&
        original.creadoPorUsuarioId !== this.auth.usuario()?.usuarioId)
    ) {
      return false;
    }
    return this.auth.sucursales().some(
      sucursal => sucursal.sucursalId === original.sucursalId && sucursal.puedeOperar,
    );
  });
  soloLecturaCorreccion = computed(() => this.corrigiendo() && !this.puedeCorregirSolicitud());
  estadoTerritorial = computed(() => {
    if (!this.sucursalActivaValida()) return 'Sin sucursal seleccionada';
    return this.sucursalActiva()?.puedeOperar ? 'Operación permitida' : 'Solo consulta';
  });

  itemsCatalogo = computed<OpcionCatalogo[]>(() =>
    this.tipo() !== 'SERVICIO'
      ? this.productos()
          .filter((p) => p.tipoCatalogo === this.tipo())
          .map((p) => ({ valor: String(p.id), texto: `${p.sku} · ${p.nombre}` }))
      : this.servicios().map((s) => ({ valor: s.nombre, texto: `${s.codigo} · ${s.nombre}` }))
  );

  puedeAgregar = computed(() => this.itemSel() !== '' && Number.isInteger(this.cantidad()) && (this.cantidad() ?? 0) > 0);

  escribirCantidad(evento: Event): void {
    this.capturarSucursalFormularioSiDisponible();
    const campo = evento.target as HTMLInputElement;
    if (!/^\d*$/.test(campo.value)) {
      campo.value = this.cantidad()?.toString() ?? '';
      return;
    }
    this.cantidad.set(campo.value === '' ? null : Number(campo.value));
  }
  detallesValidos = computed(
    () =>
      this.lineas().length > 0 &&
      this.lineas().every(
        linea =>
          Number.isInteger(linea.cantidad) &&
          linea.cantidad > 0 &&
          (linea.productoId === null
            ? linea.descripcion.trim().length > 0
            : Number.isInteger(linea.productoId) && linea.productoId > 0),
      ),
  );
  puedeEnviar = computed(
    () =>
      this.area() !== '' &&
      this.detallesValidos() &&
      !this.enviando() &&
      (this.corrigiendo()
        ? this.puedeCorregirSolicitud()
        : this.puedeSolicitarRol() &&
          this.sucursalActivaValida() &&
          this.sucursalActiva()?.puedeOperar === true &&
          this.sucursalFormularioId() === this.sucursalActivaId())
  );
  totalUnidades = computed(() => this.lineas().reduce((s, l) => s + l.cantidad, 0));

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () =>
        (this.lineas().length > 0 || Boolean(this.area().trim()) || Boolean(this.observacion().trim())) &&
        !this.enviando() &&
        !this.enviada(),
      this.destroyRef,
    );
    this.capturarSucursalFormularioSiDisponible();
    this.cargarServicios();
    this.catalogos.productos().subscribe({
      next: (datos) => {
        this.productos.set(datos);
        this.cargandoCatalogo.set(false);
      },
      error: (err) => {
        this.manejarError(err, 'No se pudo cargar el catálogo de productos.');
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
        this.manejarError(err, 'No se pudo cargar la solicitud a corregir.'),
    });
  }

  cambiarTipo(t: TipoSolicitud): void {
    if (this.tipo() === t) return;
    this.capturarSucursalFormularioSiDisponible();
    this.tipo.set(t);
    this.itemSel.set('');
    this.cantidad.set(null);
    this.lineas.set([]);
  }

  agregar(): void {
    this.capturarSucursalFormularioSiDisponible();
    const cant = this.cantidad() ?? 0;
    if (!this.itemSel() || !Number.isInteger(cant) || cant <= 0) return;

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
      error: err => this.manejarError(err, 'No se pudo cargar el catálogo de servicios.'),
    });
  }

  quitar(clave: string): void {
    this.capturarSucursalFormularioSiDisponible();
    this.lineas.update((ls) => ls.filter((l) => l.clave !== clave));
  }

  cambiarArea(valor: string): void {
    this.capturarSucursalFormularioSiDisponible();
    this.area.set(valor);
  }

  cambiarObservacion(valor: string): void {
    this.capturarSucursalFormularioSiDisponible();
    this.observacion.set(valor);
  }

  cambiarItem(valor: string): void {
    this.capturarSucursalFormularioSiDisponible();
    this.itemSel.set(valor);
  }

  cambiarCantidad(valor: number | null): void {
    this.capturarSucursalFormularioSiDisponible();
    this.cantidad.set(valor);
  }

  adoptarSucursalActiva(): void {
    if (!this.sucursalActivaValida()) {
      this.error.set('Seleccione una sucursal antes de registrar la solicitud.');
      return;
    }
    this.sucursalFormularioId.set(this.sucursalActivaId());
    this.error.set(null);
  }

  enviar(): void {
    if (this.enviando() || this.enviada()) return;
    let sucursalId: number | null = null;
    if (this.corrigiendo()) {
      if (!this.puedeCorregirSolicitud()) {
        this.error.set(this.mensajeBloqueoCorreccion());
        return;
      }
    } else {
      if (!this.validarSucursalNueva()) return;
      sucursalId = this.sucursalActivaId();
      if (sucursalId === null || !Number.isInteger(sucursalId) || sucursalId <= 0) {
        this.error.set('Seleccione una sucursal antes de registrar la solicitud.');
        return;
      }
    }
    if (!this.puedeEnviar()) return;
    if (this.lineas().some(l => !Number.isInteger(l.cantidad) || l.cantidad <= 0)) {
      this.error.set('Las cantidades deben ser unidades enteras mayores que cero.');
      return;
    }

    const id = this.corrigiendoId();
    const detalles = this.lineas().map(linea =>
      linea.productoId === null
        ? { descripcion: linea.descripcion, cantidad: linea.cantidad }
        : { productoId: linea.productoId, cantidad: linea.cantidad },
    );
    let peticion: Observable<SolicitudPedidoModelo>;
    if (id !== null) {
      peticion = this.solicitudes.corregir(id, {
          areaSolicitante: this.area(),
          tipo: this.tipo(),
          observacion: this.observacion().trim() || undefined,
          detalles,
        } satisfies CorregirSolicitudPedidoDto);
    } else {
      if (sucursalId === null) return;
      peticion = this.solicitudes.crear({
        sucursalId,
        areaSolicitante: this.area(),
        tipo: this.tipo(),
        observacion: this.observacion().trim() || undefined,
        detalles,
      } satisfies CrearSolicitudPedidoDto);
    }

    this.enviando.set(true);
    this.error.set(null);
    peticion.subscribe({
      next: (s) => {
        this.enviada.set(s);
        this.enviando.set(false);
      },
      error: (err) => {
        this.manejarError(err, 'No se pudo guardar la solicitud.');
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
    this.sucursalFormularioId.set(this.sucursalActivaValida() ? this.sucursalActivaId() : null);
  }

  puedeEditarFormulario(): boolean {
    return !this.corrigiendo() || this.puedeCorregirSolicitud();
  }

  mensajeBloqueoEnvio(): string {
    if (this.corrigiendo()) return this.mensajeBloqueoCorreccion();
    if (!this.sucursalActivaValida()) return 'Seleccione una sucursal antes de registrar la solicitud.';
    if (this.sucursalCambioDetectado()) {
      return 'La sucursal activa cambió. Revise la solicitud antes de continuar.';
    }
    if (!this.sucursalActiva()?.puedeOperar) {
      return 'La sucursal seleccionada está disponible solo para consulta.';
    }
    if (!this.puedeSolicitarRol()) return 'No tienes un rol autorizado para registrar solicitudes.';
    return 'Selecciona un área y agrega al menos un ítem válido.';
  }

  private validarSucursalNueva(): boolean {
    if (!this.sucursalActivaValida()) {
      this.error.set('Seleccione una sucursal antes de registrar la solicitud.');
      return false;
    }
    if (this.sucursalCambioDetectado()) {
      this.error.set('La sucursal activa cambió. Revise la solicitud antes de continuar.');
      return false;
    }
    if (!this.sucursalActiva()?.puedeOperar) {
      this.error.set('La sucursal seleccionada está disponible solo para consulta.');
      return false;
    }
    if (!this.puedeSolicitarRol()) {
      this.error.set('No tienes un rol autorizado para registrar solicitudes.');
      return false;
    }
    return true;
  }

  private mensajeBloqueoCorreccion(): string {
    const solicitud = this.original();
    if (solicitud?.sucursalId === null || solicitud?.sucursalId === undefined) {
      return 'Solicitud histórica sin sucursal. Solo lectura.';
    }
    if (this.auth.sucursales().some(s => s.sucursalId === solicitud.sucursalId && s.puedeConsultar && !s.puedeOperar)) {
      return 'La sucursal seleccionada está disponible solo para consulta.';
    }
    return 'No tiene permiso para corregir en la sucursal de la solicitud.';
  }

  private capturarSucursalFormularioSiDisponible(): void {
    if (this.sucursalFormularioId() !== null || !this.sucursalActivaValida()) return;
    this.sucursalFormularioId.set(this.sucursalActivaId());
  }

  private manejarError(err: unknown, defecto: string): void {
    if (err instanceof HttpErrorResponse && err.status === 401) {
      this.error.set(MENSAJE_SESION_EXPIRADA);
      this.auth.salir().subscribe(() => void this.router.navigate(['/']));
      return;
    }
    this.error.set(mensajeErrorSolicitudPedido(err, defecto));
  }

  verPdf(solicitud: SolicitudPedidoModelo): void {
    void verSolicitudPedidoPdf(solicitud).catch(e => this.error.set(mensajeDeError(e, 'No se pudo abrir el PDF.')));
  }

  descargarPdf(solicitud: SolicitudPedidoModelo): void {
    void descargarSolicitudPedidoPdf(solicitud).catch(e => this.error.set(mensajeDeError(e, 'No se pudo descargar el PDF.')));
  }
}
