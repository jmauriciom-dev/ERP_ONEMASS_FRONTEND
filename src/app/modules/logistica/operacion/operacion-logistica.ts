import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { LogisticaApi } from './logistica-api';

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

@Component({
  selector: 'app-operacion-logistica',
  imports: [FormsModule],
  templateUrl: './operacion-logistica.html',
  styleUrl: './operacion-logistica.css',
})
export class OperacionLogistica {
  private readonly api = inject(LogisticaApi);
  readonly cadenaFrio = inject(ActivatedRoute).snapshot.data['cadenaFrio'] === true;
  readonly secciones: { id: Seccion; titulo: string; icono: string }[] = [
    { id: 'viajes', titulo: 'Viajes', icono: 'truck' }, { id: 'vehiculos', titulo: 'Vehículos', icono: 'truck-front' },
    { id: 'conductores', titulo: 'Conductores', icono: 'person-vcard' }, { id: 'rutas', titulo: 'Rutas', icono: 'signpost-split' },

  ];
  readonly ids: Record<Seccion, string> = {
    viajes: 'idProgramacionTransporte', vehiculos: 'idVehiculo', conductores: 'idConductor',
    rutas: 'idRuta', camaras: 'idCamaraFrio',
  };
  readonly seccion = signal<Seccion>(this.cadenaFrio ? 'camaras' : 'viajes');
  readonly registros = signal<Registro[]>([]);
  readonly solicitudes = signal<Registro[]>([]);
  readonly detalle = signal<Registro | null>(null);
  readonly lecturas = signal<Registro[]>([]);
  readonly eventos = signal<Registro[]>([]);
  readonly ocupado = signal(false);
  readonly mensaje = signal('');
  readonly error = signal('');
  readonly formulario = signal<Registro | null>(null);
  readonly idEdicion = signal<number | null>(null);
  incidencia = { tipoIncidencia: '', descripcion: '', nivelGravedad: 'Baja' };
  lectura: { temperaturaRegistrada: number | null; observaciones: string } = {
    temperaturaRegistrada: null, observaciones: '',
  };
  acciones: Record<number, string> = {};

  constructor() {
    void this.abrir(this.seccion());
  }

  get campos(): Campo[] {
    const seccion = this.seccion();
    return seccion === 'viajes' ? [] : CAMPOS[seccion];
  }

  get seccionActiva() {
    return this.cadenaFrio
      ? 'Cámaras frigoríficas'
      : this.secciones.find((opcion) => opcion.id === this.seccion())?.titulo;
  }

  get columnas(): Campo[] {
    const seccion = this.seccion();
    return seccion === 'viajes' ? [] : this.campos.filter(([nombre]) => COLUMNAS[seccion].includes(nombre));
  }

  private get ruta(): string {
    const seccion = this.seccion();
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

  abrir(seccion: Seccion): Promise<void> {
    return this.ejecutar(async () => {
      this.seccion.set(seccion);
      this.detalle.set(null);
      this.formulario.set(null);
      this.registros.set([]);
      this.solicitudes.set([]);
      await this.cargar();
    });
  }

  private async cargar(): Promise<void> {
    this.registros.set(await this.api.solicitar<Registro[]>(this.ruta));
    if (this.seccion() === 'viajes') {
      this.solicitudes.set(await this.api.solicitar<Registro[]>('transporte/solicitudes'));
    }
  }

  editar(registro?: Registro): void {
    this.detalle.set(null);
    this.idEdicion.set(registro ? this.id(registro) : null);
    this.formulario.set(Object.fromEntries(this.campos.map(([nombre, , formato]) => {
      const valor = registro?.[nombre];
      if (formato === 'date' && typeof valor === 'string') return [nombre, valor.slice(0, 10)];
      if (valor !== undefined) return [nombre, valor];
      if (Array.isArray(formato)) return [nombre, formato[0]];
      if (formato === 'checkbox') return [nombre, false];
      return [nombre, nombre === 'tipoDocumento' ? 'DNI' : null];
    })));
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
      this.formulario.set(null);
      await this.cargar();
      this.mensaje.set('Registro guardado.');
    });
  }

  id(registro: Registro): number {
    return Number(registro[this.ids[this.seccion()]]);
  }

  ver(registro: Registro): Promise<void> {
    return this.ejecutar(async () => {
      this.detalle.set(registro);
      this.formulario.set(null);
      this.eventos.set([]);
      this.lecturas.set([]);
      this.acciones = {};
      this.incidencia = { tipoIncidencia: '', descripcion: '', nivelGravedad: 'Baja' };
      this.lectura = { temperaturaRegistrada: null, observaciones: '' };
      await this.cargarDetalle();
    });
  }

  private async cargarDetalle(): Promise<void> {
    const registro = this.detalle();
    if (!registro) return;
    const base = this.ruta + '/' + this.id(registro);
    if (this.seccion() === 'viajes') {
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
      const esViaje = this.seccion() === 'viajes';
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
      const ruta = this.seccion() === 'viajes'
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
