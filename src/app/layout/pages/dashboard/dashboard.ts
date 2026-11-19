import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Header } from "../../components/header/header";
import { AuthService } from '../../../core/services/auth';
import { ROLES_MODULO } from '../../../core/config/acceso.config';

interface ModuloERP {
  id: string;
  titulo: string;
  grupos: number;
  ruta: string;
  imagen: string; // ruta a la imagen del icono (ver notas al final del componente)
}

@Component({
  imports: [CommonModule, FormsModule, Header, RouterLink],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard {

  /**
   * IMPORTANTE — dónde poner las imágenes que descargaste:
   *
   * 1. Copia tus imágenes (png, jpg o svg) dentro de:
   *      public/imagenes/
   *    Ejemplo: public/imagenes/compra.png
   *
   * 2. Angular sirve todo lo que está en "public" directamente desde la raíz
   *    del sitio (sin incluir la palabra "public" en la ruta).
   *
   * 3. Aquí abajo, en cada módulo, escribe la ruta empezando con "/imagenes/...",
   *    tal como se ve en los ejemplos:
   */

  terminoBusqueda: string = '';

  modulos: ModuloERP[] = [
    {
      id: 'compras',
      titulo: 'Compras y Abastecimiento',
      grupos: 4,
      ruta: '/compras',
      imagen: '/imagenes/compra.png'
    },
    {
      id: 'inventarios',
      titulo: 'Inventarios y Logística',
      grupos: 5,
      ruta: '/inventarios',
      imagen: '/imagenes/inventario.png'
    },
    {
      id: 'ventas',
      titulo: 'Ventas',
      grupos: 6,
      ruta: '/ventas',
      imagen: '/imagenes/venta.png'
    },
    {
      id: 'crm',
      titulo: 'Atención al Cliente',
      grupos: 4,
      ruta: '/crm',
      imagen: '/imagenes/cliente.png'
    },
    {
      id: 'contabilidad',
      titulo: 'Contabilidad y Finanzas',
      grupos: 4,
      ruta: '/contabilidad',
      imagen: '/imagenes/contabilidad.png'
    },
    {
      id: 'planeamiento',
      titulo: 'Planeamiento y Demanda',
      grupos: 2,
      ruta: '/planeamiento',
      imagen: '/imagenes/demanda.png'
    },
    {
      id: 'rrhh',
      titulo: 'Recursos Humanos',
      grupos: 6,
      ruta: '/rrhh',
      imagen: '/imagenes/personal.png'
    },
    {
      id: 'mantenimiento',
      titulo: 'Mantenimiento de Activos',
      grupos: 3,
      ruta: '/mantenimiento',
      imagen: '/imagenes/mantenimiento.png'
    },
    {
      id: 'reportes',
      titulo: 'Reportes',
      grupos: 4,
      ruta: '/reportes',
      imagen: '/imagenes/reporte.png'
    },
    {
      id: 'maestros',
      titulo: 'Maestros',
      grupos: 2,
      ruta: '/maestros/sucursales',
      imagen: '/imagenes/inventario.png'
    },
    {
      id: 'seguridad',
      titulo: 'Seguridad y usuarios',
      grupos: 1,
      ruta: '/seguridad/usuarios',
      imagen: '/imagenes/reporte.png'
    }
  ];

  get modulosFiltrados(): ModuloERP[] {
    const termino = this.terminoBusqueda.trim().toLowerCase();
    return this.modulos.filter(m =>
      (ROLES_MODULO[m.id]?.some(rol => this.auth.tieneRol(rol)) ?? false) &&
      (!termino || m.titulo.toLowerCase().includes(termino)));
  }

  constructor(private router: Router, readonly auth: AuthService) {}

  seleccionarModulo(modulo: ModuloERP): void {
    this.router.navigate([modulo.ruta]);
  }
}
