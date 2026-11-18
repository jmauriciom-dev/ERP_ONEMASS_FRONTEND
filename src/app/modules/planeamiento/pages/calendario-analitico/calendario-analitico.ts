import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CalendarioAnaliticoService } from '../../../../core/services/planeamiento/calendario-analitico.service';
import { DimFecha } from '../../../../core/models/planeamiento/dim-fecha';

const DIAS_SEMANA = ['', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

@Component({
  selector: 'app-calendario-analitico',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './calendario-analitico.html',
  styleUrl: '../../planeamiento-compartido.css',
})
export class CalendarioAnalitico implements OnInit {
  private calendarioService = inject(CalendarioAnaliticoService);

  anio = signal<number>(new Date().getFullYear());
  dias = signal<DimFecha[]>([]);
  cargando = signal<boolean>(true);
  errorMensaje = signal<string | null>(null);

  ngOnInit(): void {
    this.cargarCalendario();
  }

  nombreDia(dia: DimFecha): string {
    return DIAS_SEMANA[dia.diaSemana] ?? '';
  }

  totalFeriados(): number {
    return this.dias().filter((d) => d.esFeriado).length;
  }

  cambiarAnio(delta: number): void {
    this.anio.update((valor) => valor + delta);
    this.cargarCalendario();
  }

  cargarCalendario(): void {
    this.cargando.set(true);
    this.errorMensaje.set(null);

    this.calendarioService.getCalendario(this.anio()).subscribe({
      next: (data) => {
        this.dias.set(data);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al obtener el calendario analítico:', err);
        this.errorMensaje.set(err?.error?.mensaje ?? 'No se pudo conectar con el servidor.');
        this.cargando.set(false);
      },
    });
  }
}
