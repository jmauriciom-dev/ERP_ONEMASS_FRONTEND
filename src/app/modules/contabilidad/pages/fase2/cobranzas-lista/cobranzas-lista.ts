import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { CobranzaClienteListaDto } from '../../../../../core/models/finanzas';
import {
  CobranzasClienteService,
  ErrorFinanzasService,
} from '../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import { formatearReferenciaCobranza } from '../../../../../shared/utils/finanzas-fase2.util';

@Component({
  selector: 'app-cobranzas-lista',
  standalone: true,
  imports: [CommonModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './cobranzas-lista.html',
})
export class CobranzasLista implements OnInit {
  private readonly cobranzasService = inject(CobranzasClienteService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly formatearReferencia = formatearReferenciaCobranza;

  cobranzas: CobranzaClienteListaDto[] = [];
  cargando = false;
  mensajeError = '';

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.cobranzasService
      .listar()
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (lista) => {
          this.cobranzas = Array.isArray(lista) ? lista : [];
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }
}
