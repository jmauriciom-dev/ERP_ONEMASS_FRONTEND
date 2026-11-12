export interface Proveedor {
  proveedorId: number;
  ruc: string;
  razonSocial: string;
  nombreComercial: string|null;
  correo: string;
  telefono: string;
  direccion: string;
  monedaCodigo: string;
  monedaNombre: string;
  condicionPagoDias: number;
  estado: string;
  habilitado: boolean;
}
