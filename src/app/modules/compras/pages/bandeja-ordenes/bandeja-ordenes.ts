import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';
import { OrdenCompraLista } from '../../../../core/models/compras/orden-compra';
import { AuthService } from '../../../../core/services/auth';
import { OrdenCompraService } from '../../../../core/services/compras/orden-compra.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';

@Component({
  selector: 'app-bandeja-ordenes',
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink],
  templateUrl: './bandeja-ordenes.html',
  styleUrl: './bandeja-ordenes.css',
})
export class BandejaOrdenes implements OnInit {
  private readonly api = inject(OrdenCompraService);
  private readonly auth = inject(AuthService);
  readonly puedeGestionar = () => this.auth.tieneRol('ANALISTA_COMPRAS', ROL_GENERAL_PRUEBAS);
  readonly ordenes = signal<OrdenCompraLista[]>([]);
  readonly busqueda = signal('');
  readonly estado = signal('TODAS');
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly estados = ['TODAS', 'BORRADOR', 'EMITIDA', 'ENVIADA', 'CERRADA', 'ANULADA'];
  readonly visibles = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    return this.ordenes().filter(o =>
      (this.estado() === 'TODAS' || o.estado === this.estado()) &&
      (!texto || [o.numero, o.proveedorRazonSocial, o.tipoCompra].some(valor => valor.toLocaleLowerCase().includes(texto)))
    );
  });

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.api.listar().subscribe({
      next: ordenes => {
        this.ordenes.set(this.puedeGestionar() ? ordenes : ordenes.filter(o => o.tipoCompra === 'SERVICIO'));
        this.cargando.set(false);
      },
      error: e => {
        this.error.set(mensajeDeError(e, 'No se pudieron cargar las órdenes de compra.'));
        this.cargando.set(false);
      },
    });
  }
}
