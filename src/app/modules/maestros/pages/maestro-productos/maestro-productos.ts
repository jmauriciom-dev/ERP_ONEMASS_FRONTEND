import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';

import { AuthService } from '../../../../core/services/auth';
import { CatalogoServicioService, ServicioCatalogo } from '../../../../core/services/compras/catalogo-servicio.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';
import {
  CategoriaProducto,
  CrearEditarProductoDto,
  Producto,
  UnidadMedida,
} from '../../../inventario/models/producto.model';
import { ProductoService } from '../../../inventario/services/producto.service';

type TipoCatalogo = 'MATERIAL' | 'ACTIVO' | 'SERVICIO';

function productoVacio(tipo: 'MATERIAL' | 'ACTIVO'): CrearEditarProductoDto {
  return {
    sku: tipo === 'ACTIVO' ? 'ACT-' : 'PROD-',
    codigoBarras: '',
    nombre: '',
    tipoCatalogo: tipo,
    descripcion: '',
    categoriaProductoId: 0,
    unidadMedidaId: 0,
    pesoKg: 0,
    volumenM3: 0,
    precioVentaBase: 0,
    stockMinimo: 0,
    stockMaximo: 0,
    puntoReorden: 0,
    activo: true,
  };
}

@Component({
  selector: 'app-maestro-productos',
  imports: [FormsModule],
  templateUrl: './maestro-productos.html',
  styleUrl: './maestro-productos.css',
})
export class MaestroProductos implements OnInit {
  private readonly productosApi = inject(ProductoService);
  private readonly serviciosApi = inject(CatalogoServicioService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly esConsultaVentas = this.router.url.startsWith('/ventas/');

  readonly tipo = signal<TipoCatalogo>('MATERIAL');
  readonly busqueda = signal('');
  readonly estadoFiltro = signal<'ACTIVOS' | 'TODOS'>('ACTIVOS');
  readonly productos = signal<Producto[]>([]);
  readonly servicios = signal<ServicioCatalogo[]>([]);
  readonly categorias = signal<CategoriaProducto[]>([]);
  readonly unidades = signal<UnidadMedida[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly editorAbierto = signal(false);
  readonly seleccionadoId = signal<number | null>(null);
  readonly error = signal<string | null>(null);
  readonly aviso = signal<string | null>(null);

  readonly puedeAdministrar = computed(() =>
    !this.esConsultaVentas && this.auth.tieneRol('GESTOR_MAESTROS', 'ACCESO_GENERAL_PRUEBAS')
  );
  readonly filasProductos = computed(() => this.productos().filter(p =>
    p.tipoCatalogo === this.tipo() &&
    (this.estadoFiltro() === 'TODOS' || p.activo) &&
    `${p.sku} ${p.nombre} ${p.categoriaProducto?.nombre ?? ''}`
      .toLocaleLowerCase().includes(this.busqueda().trim().toLocaleLowerCase())
  ));
  readonly filasServicios = computed(() => this.servicios().filter(s =>
    (this.estadoFiltro() === 'TODOS' || s.activo) &&
    `${s.codigo} ${s.nombre}`.toLocaleLowerCase().includes(this.busqueda().trim().toLocaleLowerCase())
  ));

  formProducto = productoVacio('MATERIAL');
  formServicio = { codigo: 'SERV-', nombre: '', activo: true };

  ngOnInit(): void { this.recargar(); }

  cambiarTipo(tipo: TipoCatalogo): void {
    if (this.esConsultaVentas && tipo === 'SERVICIO') return;
    this.tipo.set(tipo);
    this.busqueda.set('');
    this.cerrarEditor();
  }

  recargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    forkJoin({
      productos: this.productosApi.listar(),
      categorias: this.productosApi.categorias(),
      unidades: this.productosApi.unidades(),
      servicios: this.esConsultaVentas ? of([] as ServicioCatalogo[]) : this.serviciosApi.listar(true),
    }).subscribe({
      next: datos => {
        this.productos.set(datos.productos);
        this.categorias.set(datos.categorias);
        this.unidades.set(datos.unidades);
        this.servicios.set(datos.servicios);
        this.cargando.set(false);
      },
      error: err => {
        this.error.set(mensajeDeError(err, 'No se pudieron cargar los datos maestros.'));
        this.cargando.set(false);
      },
    });
  }

  nuevo(): void {
    if (!this.puedeAdministrar()) return;
    this.seleccionadoId.set(null);
    this.error.set(null);
    this.aviso.set(null);
    if (this.tipo() === 'SERVICIO') {
      this.formServicio = { codigo: 'SERV-', nombre: '', activo: true };
    } else {
      this.formProducto = productoVacio(this.tipo() as 'MATERIAL' | 'ACTIVO');
    }
    this.editorAbierto.set(true);
  }

  editarProducto(producto: Producto): void {
    if (!this.puedeAdministrar()) return;
    this.seleccionadoId.set(producto.id);
    this.formProducto = {
      sku: producto.sku,
      codigoBarras: producto.codigoBarras,
      nombre: producto.nombre,
      tipoCatalogo: producto.tipoCatalogo,
      descripcion: producto.descripcion,
      categoriaProductoId: producto.categoriaProductoId,
      unidadMedidaId: producto.unidadMedidaId,
      pesoKg: producto.pesoKg,
      volumenM3: producto.volumenM3,
      precioVentaBase: producto.precioVentaBase,
      stockMinimo: producto.stockMinimo,
      stockMaximo: producto.stockMaximo,
      puntoReorden: producto.puntoReorden,
      activo: producto.activo,
    };
    this.error.set(null);
    this.aviso.set(null);
    this.editorAbierto.set(true);
  }

  editarServicio(servicio: ServicioCatalogo): void {
    if (!this.puedeAdministrar()) return;
    this.seleccionadoId.set(servicio.id);
    this.formServicio = { codigo: servicio.codigo, nombre: servicio.nombre, activo: servicio.activo };
    this.error.set(null);
    this.aviso.set(null);
    this.editorAbierto.set(true);
  }

  cerrarEditor(): void {
    this.editorAbierto.set(false);
    this.seleccionadoId.set(null);
  }

  guardar(): void {
    if (!this.puedeAdministrar() || this.guardando()) return;
    this.error.set(null);
    this.aviso.set(null);
    const id = this.seleccionadoId();

    if (this.tipo() === 'SERVICIO') {
      const codigo = this.formServicio.codigo.trim().toUpperCase();
      const nombre = this.formServicio.nombre.trim();
      if (!codigo || codigo === 'SERV-' || !nombre) {
        this.error.set('Completa el código y el nombre del servicio.');
        return;
      }
      this.guardando.set(true);
      const peticion = id === null
        ? this.serviciosApi.crear(codigo, nombre)
        : this.serviciosApi.editar(id, codigo, nombre, this.formServicio.activo);
      peticion.subscribe({
        next: servicio => {
          this.servicios.update(lista => [...lista.filter(s => s.id !== servicio.id), servicio]
            .sort((a, b) => a.nombre.localeCompare(b.nombre)));
          if (id === null) { this.busqueda.set(''); this.estadoFiltro.set('ACTIVOS'); }
          this.aviso.set(id === null ? 'Servicio registrado en el catálogo.' : 'Servicio actualizado.');
          this.guardando.set(false);
          this.cerrarEditor();
        },
        error: err => {
          this.error.set(mensajeDeError(err, 'No se pudo guardar el servicio.'));
          this.guardando.set(false);
        },
      });
      return;
    }

    const dto = { ...this.formProducto,
      sku: this.formProducto.sku.trim().toUpperCase(),
      nombre: this.formProducto.nombre.trim(),
      codigoBarras: this.formProducto.codigoBarras.trim(),
      descripcion: this.formProducto.descripcion.trim(),
    };
    if (!dto.sku || dto.sku === 'PROD-' || dto.sku === 'ACT-' || !dto.nombre ||
        dto.categoriaProductoId <= 0 || dto.unidadMedidaId <= 0) {
      this.error.set('Completa el SKU, nombre, categoría y unidad de medida.');
      return;
    }
    if ([dto.pesoKg, dto.volumenM3, dto.precioVentaBase, dto.stockMinimo,
         dto.stockMaximo, dto.puntoReorden].some(x => typeof x !== 'number' || !Number.isFinite(x) || x < 0) ||
        [dto.stockMinimo, dto.stockMaximo, dto.puntoReorden].some(x => !Number.isInteger(x)) ||
        (dto.stockMaximo > 0 && dto.stockMaximo < dto.stockMinimo)) {
      this.error.set('Revisa los valores numéricos y los límites de stock.');
      return;
    }
    this.guardando.set(true);
    const peticion = id === null ? this.productosApi.crear(dto) : this.productosApi.editar(id, dto);
    peticion.subscribe({
      next: producto => {
        this.productos.update(lista => [...lista.filter(p => p.id !== producto.id), producto]
          .sort((a, b) => a.sku.localeCompare(b.sku)));
        if (id === null) { this.busqueda.set(''); this.estadoFiltro.set('ACTIVOS'); }
        this.aviso.set(id === null ? 'Producto registrado en el catálogo.' : 'Producto actualizado.');
        this.guardando.set(false);
        this.cerrarEditor();
      },
      error: err => {
        this.error.set(mensajeDeError(err, 'No se pudo guardar el producto.'));
        this.guardando.set(false);
      },
    });
  }
}
