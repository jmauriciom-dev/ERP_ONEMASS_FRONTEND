import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';
import { ProductoCatalogo } from '../../../../core/models/compras/catalogos';
import { GuardarPrecioProveedorProducto, PrecioProveedorProducto } from '../../../../core/models/compras/precio-proveedor';
import { Proveedor } from '../../../../core/models/compras/proveedor';
import { AuthService } from '../../../../core/services/auth';
import { CatalogosService } from '../../../../core/services/compras/catalogos.service';
import { PrecioProveedorService } from '../../../../core/services/compras/precio-proveedor.service';
import { ProveedorService } from '../../../../core/services/compras/proveedor.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';

@Component({
  selector: 'app-precios-proveedor',
  imports: [FormsModule, RouterLink],
  templateUrl: './precios-proveedor.html',
  styleUrl: './precios-proveedor.css',
})
export class PreciosProveedor implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly proveedoresApi = inject(ProveedorService);
  private readonly catalogos = inject(CatalogosService);
  private readonly api = inject(PrecioProveedorService);
  readonly proveedorId = Number(this.ruta.snapshot.paramMap.get('id'));
  readonly puedeEditar = () => this.auth.tieneRol('GESTOR_MAESTROS', 'ADMIN_ERP', ROL_GENERAL_PRUEBAS);
  readonly proveedor = signal<Proveedor | null>(null);
  readonly productos = signal<ProductoCatalogo[]>([]);
  readonly precios = signal<PrecioProveedorProducto[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');
  readonly disponibles = computed(() => this.productos().filter(p => !this.precios().some(x => x.productoId === p.id)));
  borradores: Record<number, GuardarPrecioProveedorProducto> = {};
  nuevo: GuardarPrecioProveedorProducto & { productoId: number | null } = {
    productoId: null, precioUnitario: 0, monedaCodigo: 'PEN', plazoEntregaDias: 3,
    fuente: 'REFERENCIAL_DEMO', vigenteHasta: null, habilitado: true,
  };

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    if (!Number.isInteger(this.proveedorId) || this.proveedorId <= 0) {
      this.error.set('Proveedor inválido. Vuelve al directorio.'); return;
    }
    this.cargando.set(true); this.error.set('');
    forkJoin({
      proveedores: this.proveedoresApi.getProveedores(),
      productos: this.catalogos.productos('MATERIAL'),
      precios: this.api.listar(this.proveedorId),
    }).subscribe({
      next: ({ proveedores, productos, precios }) => {
        const proveedor = proveedores.find(p => p.proveedorId === this.proveedorId) ?? null;
        this.proveedor.set(proveedor);
        this.productos.set(productos);
        this.precios.set(precios);
        this.borradores = Object.fromEntries(precios.map(p => [p.productoId, {
          precioUnitario: p.precioUnitario, monedaCodigo: p.monedaCodigo,
          plazoEntregaDias: p.plazoEntregaDias, fuente: p.fuente,
          vigenteHasta: p.vigenteHasta, habilitado: p.habilitado,
        }]));
        if (proveedor) this.nuevo.monedaCodigo = proveedor.monedaCodigo;
        else this.error.set('Proveedor no encontrado.');
        this.cargando.set(false);
      },
      error: e => { this.error.set(mensajeDeError(e, 'No se pudo cargar la lista de precios.')); this.cargando.set(false); },
    });
  }

  guardar(productoId: number, valor: GuardarPrecioProveedorProducto): void {
    if (!this.puedeEditar() || this.guardando()) return;
    if (!Number.isFinite(valor.precioUnitario) || valor.precioUnitario <= 0 ||
        !Number.isInteger(valor.plazoEntregaDias) || valor.plazoEntregaDias < 1 || valor.plazoEntregaDias > 365) {
      this.error.set('Indica un precio mayor que cero y un plazo entero de 1 a 365 días.'); return;
    }
    this.guardando.set(true); this.error.set(''); this.mensaje.set('');
    this.api.guardar(this.proveedorId, productoId, valor).subscribe({
      next: () => {
        this.guardando.set(false);
        this.mensaje.set('Precio y plazo guardados. Las cotizaciones ya registradas conservan sus importes.');
        this.nuevo = { productoId: null, precioUnitario: 0, monedaCodigo: this.proveedor()?.monedaCodigo ?? 'PEN',
          plazoEntregaDias: 3, fuente: 'REFERENCIAL_DEMO', vigenteHasta: null, habilitado: true };
        this.cargar();
      },
      error: e => { this.error.set(mensajeDeError(e, 'No se pudo guardar el precio.')); this.guardando.set(false); },
    });
  }

  guardarNuevo(): void {
    if (this.nuevo.productoId) this.guardar(this.nuevo.productoId, this.nuevo);
  }
}
