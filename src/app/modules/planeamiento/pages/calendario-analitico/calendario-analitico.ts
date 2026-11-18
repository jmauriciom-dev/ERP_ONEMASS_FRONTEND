import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CalendarioAnaliticoService } from '../../../../core/services/planeamiento/calendario-analitico.service';
import { DimFecha } from '../../../../core/models/planeamiento/dim-fecha';

const DIAS_SEMANA = ['', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const ENCABEZADOS = ['DOM.', 'LUN.', 'MAR.', 'MIÉ.', 'JUE.', 'VIE.', 'SÁB.'];
const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

type Vista = 'calendario' | 'tabla';

interface CeldaCalendario {
  vacia: boolean;
  dia: number;
  info: DimFecha | null;
  esHoy: boolean;
}

@Component({
  selector: 'app-calendario-analitico',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './calendario-analitico.html',
  styleUrl: '../../planeamiento-compartido.css',
})
export class CalendarioAnalitico implements OnInit {
  private calendarioService = inject(CalendarioAnaliticoService);

  readonly encabezados = ENCABEZADOS;

  anio = signal<number>(new Date().getFullYear());
  mes = signal<number>(new Date().getMonth() + 1); // 1 a 12
  vista = signal<Vista>('calendario');

  dias = signal<DimFecha[]>([]);
  cargando = signal<boolean>(true);
  errorMensaje = signal<string | null>(null);

  nombreMes = computed(() => MESES[this.mes() - 1]);

  // Días del mes elegido, tal como vienen de DimFecha
  diasDelMes = computed(() => this.dias().filter((d) => d.mes === this.mes()));

  // Cuadrícula del mes: celdas vacías antes del día 1 y después del último día
  celdasMes = computed<CeldaCalendario[]>(() => {
    const delMes = this.diasDelMes();
    if (delMes.length === 0) {
      return [];
    }

    const hoy = this.hoyIso();
    const celdas: CeldaCalendario[] = [];

    // diaSemana: 1 = lunes ... 7 = domingo. La cuadrícula empieza en domingo.
    const huecosIniciales = delMes[0].diaSemana % 7;
    for (let i = 0; i < huecosIniciales; i++) {
      celdas.push({ vacia: true, dia: 0, info: null, esHoy: false });
    }

    for (const d of delMes) {
      celdas.push({
        vacia: false,
        dia: Number(d.fecha.slice(8, 10)),
        info: d,
        esHoy: d.fecha.slice(0, 10) === hoy,
      });
    }

    while (celdas.length % 7 !== 0) {
      celdas.push({ vacia: true, dia: 0, info: null, esHoy: false });
    }

    return celdas;
  });

  // Resumen del mes (panel "Notas")
  resumenMes = computed(() => {
    const delMes = this.diasDelMes();
    return {
      dias: delMes.length,
      feriados: delMes.filter((d) => d.esFeriado),
      quincenas: delMes.filter((d) => d.esQuincena),
      finesDeSemana: delMes.filter((d) => d.esFinDeSemana).length,
    };
  });

  ngOnInit(): void {
    this.cargarCalendario();
  }

  nombreDia(dia: DimFecha): string {
    return DIAS_SEMANA[dia.diaSemana] ?? '';
  }

  totalFeriados(): number {
    return this.dias().filter((d) => d.esFeriado).length;
  }

  cambiarVista(vista: Vista): void {
    this.vista.set(vista);
  }

  mesAnterior(): void {
    if (this.mes() === 1) {
      this.mes.set(12);
      this.anio.update((valor) => valor - 1);
      this.cargarCalendario();
    } else {
      this.mes.update((valor) => valor - 1);
    }
  }

  mesSiguiente(): void {
    if (this.mes() === 12) {
      this.mes.set(1);
      this.anio.update((valor) => valor + 1);
      this.cargarCalendario();
    } else {
      this.mes.update((valor) => valor + 1);
    }
  }

  irAHoy(): void {
    const hoy = new Date();
    const cambiaAnio = hoy.getFullYear() !== this.anio();

    this.anio.set(hoy.getFullYear());
    this.mes.set(hoy.getMonth() + 1);

    if (cambiaAnio) {
      this.cargarCalendario();
    }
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

  private hoyIso(): string {
    const d = new Date();
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mes}-${dia}`;
  }
}
