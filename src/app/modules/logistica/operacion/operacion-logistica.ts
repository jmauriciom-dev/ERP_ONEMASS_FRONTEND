import { NgTemplateOutlet } from '@angular/common';
import { afterNextRender, Component, computed, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import type { GuiaRemision, RecepcionTienda } from '../../../core/models/distribucion/distribucion';
import { descargarGuiaPdf } from '../../../core/utils/guia-pdf';
import { AuthService } from '../../../core/services/auth';
import { ROL_GENERAL_PRUEBAS } from '../../../core/config/acceso.config';
import { LogisticaApi } from './logistica-api';
import { generarConstanciaEntregaPdf } from './constancia-entrega-pdf';

interface DocumentosViaje {
  numeroPedido: string | null;
  guia: GuiaRemision | null;
  recepcion: RecepcionTienda | null;
}

interface ArchivoEntrega {
  id: number;
  nombreArchivo: string;
  tamanoBytes: number;
  fechaCreacion: string;
}

interface EvidenciasViaje {
  recepcionRegistrada: boolean;
  archivos: ArchivoEntrega[];
}

interface DatosFlete {
  importe: number;
  monedaCodigo: string;
  referencia: string | null;
  observacion: string | null;
  version: string;
}

interface FleteViaje {
  flete: DatosFlete | null;
  monedas: { codigo: string; nombre: string }[];
}

type VistaViaje = 'documentos' | 'incidencias' | 'evidencias' | 'flete';
type Catalogo = 'vehiculos' | 'conductores' | 'rutas' | 'camaras';
type Seccion = 'viajes' | Catalogo;
type Valor = string | number | boolean | null;
type Registro = Record<string, Valor>;
type Campo = [nombre: string, etiqueta: string, formato: number | string | string[], requerido?: boolean];

const CAMPOS: Record<Catalogo, Campo[]> = {
  vehiculos: [
    ["placa","Placa",10],
    ["marca","Marca",50],
    ["modelo","Modelo",50],
    ["tipoVehiculo","Tipo de vehículo",30],
    ["capacidadKg","Capacidad (kg)","number"],
    ["esRefrigerado","Refrigerado","checkbox"],
    ["anioFabricacion","Año de fabricación","integer",false],
    ["fechaVencimientoSoat","Vencimiento del SOAT","date",false],
    ["fechaVencimientoRevisionTecnica","Vencimiento de la revisión","date",false],
    ["observaciones","Observaciones",300,false],
    ["estado","Estado",["Disponible","Mantenimiento","Inactivo"]],
  ],
  conductores: [
    ["nombres","Nombres",100],
    ["apellidos","Apellidos",100],
    ["tipoDocumento","Tipo de documento",20],
    ["numeroDocumento","Número de documento",20],
    ["numeroLicencia","Número de licencia",30],
    ["categoriaLicencia","Categoría",20],
    ["fechaVencimientoLicencia","Vencimiento de la licencia","date"],
    ["telefono","Teléfono",20,false],
    ["correoElectronico","Correo","email",false],
    ["estado","Estado",["Activo","Inactivo"]],
  ],
  rutas: [
    ["codigoRuta","Código",20],
    ["nombreRuta","Nombre",100],
    ["origen","Origen",200],
    ["destino","Destino",200],
    ["distanciaKm","Distancia (km)","number",false],
    ["tiempoEstimadoMinutos","Tiempo estimado (min)","integer",false],
    ["estado","Estado",["Activa","Inactiva"]],
  ],
  camaras: [
    ["codigoCamara","Código",20],
    ["nombreCamara","Nombre",100],
    ["ubicacion","Ubicación",200],
    ["capacidadKg","Capacidad (kg)","number"],
    ["temperaturaMinima","Mínima (°C)","number"],
    ["temperaturaMaxima","Máxima (°C)","number"],
    ["observaciones","Observaciones",300,false],
    ["estado","Estado",["Operativa","Mantenimiento","Inactiva"]],
  ],
};

const COLUMNAS: Record<Catalogo, string[]> = {
  vehiculos: ['placa', 'marca', 'modelo', 'tipoVehiculo', 'capacidadKg', 'esRefrigerado', 'estado'],
  conductores: ['nombres', 'apellidos', 'numeroLicencia', 'categoriaLicencia', 'fechaVencimientoLicencia', 'estado'],
  rutas: ['codigoRuta', 'nombreRuta', 'origen', 'destino', 'distanciaKm', 'estado'],
  camaras: ['codigoCamara', 'nombreCamara', 'ubicacion', 'temperaturaMinima', 'temperaturaMaxima', 'estado'],
};

const PANTALLAS = {
  viajes: { titulo: 'Gestión de viajes', icono: 'truck' },
  vehiculos: { titulo: 'Registro de vehículos', icono: 'truck-front', nombreRegistro: 'vehículo' },
  conductores: { titulo: 'Registro de conductores', icono: 'person-vcard', nombreRegistro: 'conductor' },
  rutas: { titulo: 'Registro de rutas', icono: 'signpost-split', nombreRegistro: 'ruta' },
  camaras: { titulo: 'Cadena de frío', icono: 'snow', nombreRegistro: 'cámara' },
} satisfies Record<Seccion, { titulo: string; icono: string; nombreRegistro?: string }>;

type AccionRegistro = 'registrar' | 'editar' | 'ver' | 'eliminar';

@Component({
  selector: 'app-operacion-logistica',
  imports: [FormsModule, NgTemplateOutlet, RouterLink],
  templateUrl: './operacion-logistica.html',
  styleUrl: './operacion-logistica.css',
})
export class OperacionLogistica {
  private readonly api = inject(LogisticaApi);
  private readonly auth = inject(AuthService);
  puede(rol: string): boolean { return this.auth.tieneRol(rol, ROL_GENERAL_PRUEBAS); }
  private readonly injector = inject(Injector);
  private readonly dialogoRegistro = viewChild.required<ElementRef<HTMLDialogElement>>('dialogoRegistro');
  private readonly dialogoViaje = viewChild.required<ElementRef<HTMLDialogElement>>('dialogoViaje');
  readonly seccion = (inject(ActivatedRoute).snapshot.data['seccion'] as Seccion | undefined) ?? 'viajes';
  readonly pantalla = PANTALLAS[this.seccion];
  readonly cadenaFrio = this.seccion === 'camaras';
  readonly ids: Record<Seccion, string> = {
    viajes: 'idProgramacionTransporte', vehiculos: 'idVehiculo', conductores: 'idConductor',
    rutas: 'idRuta', camaras: 'idCamaraFrio',
  };
  readonly registros = signal<Registro[]>([]);
  readonly solicitudes = signal<Registro[]>([]);
  readonly detalle = signal<Registro | null>(null);
  readonly vistaViaje = signal<VistaViaje>('documentos');
  readonly paginaSolicitudes = signal(1);
  private readonly solicitudesPorPagina = 4;
  readonly totalPaginasSolicitudes = computed(() =>
    Math.max(1, Math.ceil(this.solicitudes().length / this.solicitudesPorPagina)),
  );
  readonly solicitudesDePagina = computed(() => {
    const inicio = (this.paginaSolicitudes() - 1) * this.solicitudesPorPagina;
    return this.solicitudes().slice(inicio, inicio + this.solicitudesPorPagina);
  });
  readonly viajesPorSolicitud = computed(() => {
    const viajes = new Map<Valor, Registro>();
    for (const viaje of this.registros()) {
      const solicitud = viaje['idSolicitudTransporte'];
      if (!viajes.has(solicitud)) viajes.set(solicitud, viaje);
    }
    return viajes;
  });
  readonly documentos = signal<DocumentosViaje | null>(null);
  readonly errorDocumentos = signal('');
  readonly evidencias = signal<EvidenciasViaje | null>(null);
  readonly archivoEntrega = signal<File | null>(null);
  readonly fleteViaje = signal<FleteViaje | null>(null);
  datosFlete: Omit<DatosFlete, 'importe' | 'version'> & { importe: number | null } = {
    importe: null, monedaCodigo: '', referencia: null, observacion: null,
  };
  readonly lecturas = signal<Registro[]>([]);
  readonly eventos = signal<Registro[]>([]);
  readonly alertasPendientes = computed(() => this.eventos().filter(evento => evento['estado'] === 'Pendiente').length);
  readonly ocupado = signal(false);
  readonly mensaje = signal('');
  readonly error = signal('');
  readonly formulario = signal<Registro | null>(null);
  readonly accionRegistro = signal<AccionRegistro>('registrar');
  readonly idEdicion = signal<number | null>(null);
  incidencia = { tipoIncidencia: '', descripcion: '', nivelGravedad: 'Baja' };
  lectura: { temperaturaRegistrada: number | null; observaciones: string } = {
    temperaturaRegistrada: null, observaciones: '',
  };
  acciones: Record<number, string> = {};

  constructor() {
    void this.actualizar();
  }

  get campos(): Campo[] {
    const seccion = this.seccion;
    return seccion === 'viajes' ? [] : CAMPOS[seccion];
  }

  get nombreRegistro(): string {
    return this.seccion === 'viajes' ? 'registro' : PANTALLAS[this.seccion].nombreRegistro;
  }

  get tituloRegistro(): string {
    const accion = this.accionRegistro();
    return accion.charAt(0).toUpperCase() + accion.slice(1) + ' ' + this.nombreRegistro;
  }

  get columnas(): Campo[] {
    const seccion = this.seccion;
    return seccion === 'viajes' ? [] : this.campos.filter(([nombre]) => COLUMNAS[seccion].includes(nombre));
  }

  private get ruta(): string {
    const seccion = this.seccion;
    if (seccion === 'viajes') return 'transporte/programaciones';
    return seccion === 'camaras' ? 'cadena-frio/camaras' : 'transporte/' + seccion;
  }

  private async ejecutar(tarea: () => Promise<void>): Promise<void> {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.error.set('');
    this.mensaje.set('');
    try {
      await tarea();
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'No se pudo completar la operación.');
    } finally {
      this.ocupado.set(false);
    }
  }

  actualizar(): Promise<void> {
    return this.ejecutar(async () => {
      this.detalle.set(null);
      this.formulario.set(null);
      this.registros.set([]);
      this.solicitudes.set([]);
      this.paginaSolicitudes.set(1);
      await this.cargar();
    });
  }

  private async cargar(): Promise<void> {
    this.registros.set(await this.api.solicitar<Registro[]>(this.ruta));
    if (this.seccion === 'viajes') {
      this.solicitudes.set(await this.api.solicitar<Registro[]>('transporte/solicitudes'));
    }
  }

  editar(registro?: Registro): void {
    const datos = Object.fromEntries(this.campos.map(([nombre, , formato]) => {
      const valor = registro?.[nombre];
      if (formato === 'date' && typeof valor === 'string') return [nombre, valor.slice(0, 10)];
      if (valor !== undefined) return [nombre, valor];
      if (Array.isArray(formato)) return [nombre, formato[0]];
      if (formato === 'checkbox') return [nombre, false];
      return [nombre, nombre === 'tipoDocumento' ? 'DNI' : null];
    }));
    this.abrirRegistro(registro ? 'editar' : 'registrar', datos, registro ? this.id(registro) : null);
  }

  consultarRegistro(registro: Registro): void {
    this.abrirRegistro('ver', registro, this.id(registro));
  }

  confirmarEliminar(registro: Registro): void {
    this.abrirRegistro('eliminar', registro, this.id(registro));
  }

  private abrirRegistro(accion: AccionRegistro, datos: Registro, id: number | null): void {
    this.error.set('');
    this.mensaje.set('');
    this.detalle.set(null);
    this.accionRegistro.set(accion);
    this.idEdicion.set(id);
    this.formulario.set(datos);

    afterNextRender(() => {
      if (!this.formulario()) return;
      const dialogo = this.dialogoRegistro().nativeElement;
      if (!dialogo.open) dialogo.showModal();
      dialogo.querySelector<HTMLElement>('form input, form select, [data-foco-registro]')?.focus();
    }, { injector: this.injector });
  }

  cancelarRegistro(evento?: Event): void {
    evento?.preventDefault();
    if (!this.ocupado()) this.cerrarRegistro();
  }

  private cerrarRegistro(): void {
    const dialogo = this.dialogoRegistro().nativeElement;
    if (dialogo.open) dialogo.close();
    this.formulario.set(null);
    this.error.set('');
  }

  guardar(): Promise<void> {
    return this.ejecutar(async () => {
      const formulario = this.formulario();
      if (!formulario) return;
      const datos = Object.fromEntries(Object.entries(formulario).map(([campo, valor]) =>
        [campo, typeof valor === 'string' ? valor.trim() || null : valor],
      ));
      const id = this.idEdicion();
      await this.api.solicitar(id === null ? this.ruta : this.ruta + '/' + id, id === null ? 'POST' : 'PUT', datos);
      this.cerrarRegistro();
      await this.cargar();
      this.mensaje.set('Registro guardado.');
    });
  }

  eliminarRegistro(): Promise<void> {
    return this.ejecutar(async () => {
      const id = this.idEdicion();
      if (id === null || this.accionRegistro() !== 'eliminar') return;

      await this.api.solicitar(this.ruta + '/' + id, 'DELETE');
      this.registros.update(registros => registros.filter(registro => this.id(registro) !== id));
      this.cerrarRegistro();
      this.mensaje.set('Registro eliminado del catálogo.');
    });
  }

  id(registro: Registro): number {
    return Number(registro[this.ids[this.seccion]]);
  }

  cambiarPaginaSolicitudes(pagina: number): void {
    if (this.ocupado() || pagina < 1 || pagina > this.totalPaginasSolicitudes()) return;
    this.detalle.set(null);
    this.paginaSolicitudes.set(pagina);
  }

  verViaje(viaje: Registro): void {
    if (this.ocupado()) return;

    this.vistaViaje.set('documentos');
    void this.ver(viaje);
    afterNextRender(() => {
      const dialogo = this.dialogoViaje().nativeElement;
      if (this.detalle() && !dialogo.open) dialogo.showModal();
    }, { injector: this.injector });
  }

  cerrarViaje(evento?: Event): void {
    evento?.preventDefault();
    if (this.ocupado()) return;

    this.dialogoViaje().nativeElement.close();
    this.detalle.set(null);
    this.error.set('');
  }

  ver(registro: Registro): Promise<void> {
    return this.ejecutar(async () => {
      this.detalle.set(registro);
      this.documentos.set(null);
      this.errorDocumentos.set('');
      this.evidencias.set(null);
      this.archivoEntrega.set(null);
      this.fleteViaje.set(null);
      this.formulario.set(null);
      this.eventos.set([]);
      this.lecturas.set([]);
      this.acciones = {};
      this.incidencia = { tipoIncidencia: '', descripcion: '', nivelGravedad: 'Baja' };
      this.lectura = { temperaturaRegistrada: null, observaciones: '' };
      await this.cargarDocumentos(registro);
      await this.cargarDetalle();
    });
  }

  cambiarVistaViaje(vista: VistaViaje, viaje: Registro): void {
    if (this.ocupado()) return;
    if (vista !== this.vistaViaje()) this.archivoEntrega.set(null);
    this.vistaViaje.set(vista);
    this.error.set('');
    this.mensaje.set('');

    if (vista === 'flete' && !this.fleteViaje()) void this.actualizarFlete(viaje);
    if (vista === 'evidencias' && !this.evidencias()) {
      void this.ejecutar(async () => {
        this.evidencias.set(await this.api.solicitar<EvidenciasViaje>(this.rutaViaje(viaje) + '/evidencias'));
      });
    }
  }

  seleccionarArchivoEntrega(input: HTMLInputElement): void {
    this.archivoEntrega.set(input.files?.item(0) ?? null);
  }

  adjuntarEvidencia(viaje: Registro, input: HTMLInputElement): Promise<void> {
    return this.ejecutar(async () => {
      const archivo = this.archivoEntrega();
      const evidencias = this.evidencias();
      if (!archivo || !evidencias?.recepcionRegistrada) return;
      if (archivo.size === 0 || archivo.size > 5 * 1024 * 1024)
        throw new Error('Selecciona un archivo de hasta 5 MB.');

      const datos = new FormData();
      datos.append('archivo', archivo);
      const guardado = await this.api.solicitar<ArchivoEntrega>(this.rutaViaje(viaje) + '/evidencias', 'POST', datos);
      this.evidencias.set({ ...evidencias, archivos: [guardado, ...evidencias.archivos] });
      input.value = '';
      this.archivoEntrega.set(null);
      this.mensaje.set('Evidencia adjuntada.');
    });
  }

  descargarEvidencia(viaje: Registro, archivo: ArchivoEntrega): Promise<void> {
    return this.ejecutar(() => this.api.descargarArchivo(
      this.rutaViaje(viaje) + '/evidencias/' + archivo.id, archivo.nombreArchivo,
    ));
  }

  descargarConstanciaEntrega(viaje: Registro): Promise<void> {
    return this.ejecutar(async () => {
      await this.cargarDocumentos(viaje);
      const datos = this.documentos();
      if (!datos?.recepcion || !datos.numeroPedido)
        throw new Error('Primero registra la recepción en tienda para generar la constancia.');

      const doc = await generarConstanciaEntregaPdf(datos.recepcion, {
        viaje: String(viaje['codigoSolicitud'] ?? this.id(viaje)),
        pedido: datos.numeroPedido,
        guia: datos.guia?.numeroCompleto ?? 'Sin guía registrada',
        origen: String(viaje['origen'] ?? ''),
        destino: String(viaje['destino'] ?? ''),
        placa: String(viaje['placa'] ?? ''),
        conductor: String(viaje['conductor'] ?? ''),
      });
      doc.save('constancia-entrega-CE-' + datos.recepcion.id + '.pdf');
    });
  }
  actualizarFlete(viaje: Registro): Promise<void> {
    return this.ejecutar(async () => {
      const datos = await this.api.solicitar<FleteViaje>(this.rutaViaje(viaje) + '/flete');
      this.fleteViaje.set(datos);
      this.datosFlete = {
        importe: datos.flete?.importe ?? null,
        monedaCodigo: datos.flete?.monedaCodigo ?? datos.monedas[0]?.codigo ?? '',
        referencia: datos.flete?.referencia ?? null,
        observacion: datos.flete?.observacion ?? null,
      };
    });
  }

  guardarFlete(viaje: Registro): Promise<void> {
    return this.ejecutar(async () => {
      const actual = this.fleteViaje();
      if (!actual || this.datosFlete.importe === null || !this.datosFlete.monedaCodigo) return;

      const flete = await this.api.solicitar<DatosFlete>(this.rutaViaje(viaje) + '/flete', 'PUT', {
        ...this.datosFlete, version: actual.flete?.version ?? null,
      });
      this.fleteViaje.set({ ...actual, flete });
      this.mensaje.set('Flete guardado.');
    });
  }

  private rutaViaje(viaje: Registro): string {
    return 'transporte/programaciones/' + this.id(viaje);
  }

  private async cargarDocumentos(registro: Registro): Promise<void> {
    if (this.seccion !== 'viajes') return;
    try {
      const ruta = this.rutaViaje(registro) + '/documentos';
      this.documentos.set(await this.api.solicitar<DocumentosViaje>(ruta));
    } catch (error) {
      this.errorDocumentos.set(error instanceof Error ? error.message : 'No se pudieron cargar los documentos.');
    }
  }

  async descargarGuia(guia: GuiaRemision, pedido: string): Promise<void> {
    try {
      await descargarGuiaPdf(guia, pedido);
    } catch {
      this.error.set('No se pudo generar el PDF de la guía.');
    }
  }

  private async cargarDetalle(): Promise<void> {
    const registro = this.detalle();
    if (!registro) return;
    const base = this.ruta + '/' + this.id(registro);
    if (this.seccion === 'viajes') {
      this.eventos.set(await this.api.solicitar<Registro[]>(base + '/incidencias'));
    } else {
      const [lecturas, alertas] = await Promise.all([
        this.api.solicitar<Registro[]>(base + '/lecturas'),
        this.api.solicitar<Registro[]>(base + '/alertas'),
      ]);
      this.lecturas.set(lecturas);
      this.eventos.set(alertas);
    }
  }

  registrarEvento(registro: Registro): Promise<void> {
    return this.ejecutar(async () => {
      const esViaje = this.seccion === 'viajes';
      const base = this.ruta + '/' + this.id(registro);
      const resultado = await this.api.solicitar<{ alertaGenerada?: boolean }>(
        base + (esViaje ? '/incidencias' : '/lecturas'), 'POST', esViaje ? this.incidencia : this.lectura,
      );
      this.incidencia = { tipoIncidencia: '', descripcion: '', nivelGravedad: 'Baja' };
      this.lectura = { temperaturaRegistrada: null, observaciones: '' };
      await this.cargarDetalle();
      this.mensaje.set(resultado.alertaGenerada ? 'Lectura registrada. Se generó una alerta.' : 'Registro guardado.');
    });
  }

  cerrarEvento(id: number): Promise<void> {
    return this.ejecutar(async () => {
      const ruta = this.seccion === 'viajes'
        ? `transporte/incidencias/${id}/resolver`
        : `cadena-frio/alertas/${id}/atender`;
      await this.api.solicitar(ruta, 'POST', { accionCorrectiva: this.acciones[id]?.trim() });
      delete this.acciones[id];
      await this.cargarDetalle();
      this.mensaje.set('Acción correctiva guardada.');
    });
  }

  idEvento(evento: Registro): number {
    return Number(evento['idIncidenciaTransporte'] ?? evento['idAlertaTemperatura']);
  }

  opciones(formato: Campo[2]): string[] {
    return Array.isArray(formato) ? formato : [];
  }

  tipo(formato: Campo[2]): string {
    if (typeof formato === 'number' || Array.isArray(formato)) return 'text';
    return formato === 'integer' ? 'number' : formato;
  }

  fecha(valor: Valor): string {
    if (typeof valor !== 'string') return 'Pendiente';
    const utc = /(?:Z|[+-]\d\d:\d\d)$/.test(valor) ? valor : valor + 'Z';
    return new Date(utc).toLocaleString('es-PE', { timeZone: 'America/Lima' });
  }
}
