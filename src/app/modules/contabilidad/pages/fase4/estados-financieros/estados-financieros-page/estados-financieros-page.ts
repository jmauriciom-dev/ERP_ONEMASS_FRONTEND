import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { SucursalCatalogo } from '../../../../../../core/models/compras/catalogos';
import {
  CentroCostoListaDto,
  TipoReporteEstadoFinanciero,
} from '../../../../../../core/models/finanzas';
import { CatalogosService } from '../../../../../../core/services/compras/catalogos.service';
import { CentrosCostoService } from '../../../../../../core/services/finanzas';
import { EstadoResultadosPanel } from '../components/estado-resultados-panel/estado-resultados-panel';
import { EstadoSituacionPanel } from '../components/estado-situacion-panel/estado-situacion-panel';
import { FlujoEfectivoPanel } from '../components/flujo-efectivo-panel/flujo-efectivo-panel';

@Component({
  selector: 'app-estados-financieros-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    EstadoSituacionPanel,
    EstadoResultadosPanel,
    FlujoEfectivoPanel,
  ],
  templateUrl: './estados-financieros-page.html',
  styleUrl: './estados-financieros-page.css',
})
export class EstadosFinancierosPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly catalogosService = inject(CatalogosService);
  private readonly centrosCostoService = inject(CentrosCostoService);
  private readonly cdr = inject(ChangeDetectorRef);

  reporteActivo: TipoReporteEstadoFinanciero = 'situacion-financiera';

  sucursales: SucursalCatalogo[] = [];
  centrosCosto: CentroCostoListaDto[] = [];

  ngOnInit(): void {
    const reporteData = this.route.snapshot.data?.['reporte'] as
      | TipoReporteEstadoFinanciero
      | undefined;
    const reporteQuery = this.route.snapshot.queryParamMap.get('reporte') as
      | TipoReporteEstadoFinanciero
      | null;

    if (reporteData) {
      this.reporteActivo = reporteData;
    } else if (
      reporteQuery === 'situacion-financiera' ||
      reporteQuery === 'estado-resultados' ||
      reporteQuery === 'flujo-efectivo'
    ) {
      this.reporteActivo = reporteQuery;
    }

    forkJoin({
      sucursales: this.catalogosService
        .sucursales()
        .pipe(catchError(() => of([] as SucursalCatalogo[]))),
      centrosCosto: this.centrosCostoService
        .listar()
        .pipe(catchError(() => of([] as CentroCostoListaDto[]))),
    }).subscribe((res) => {
      this.sucursales = res.sucursales;
      this.centrosCosto = res.centrosCosto;
      this.cdr.markForCheck();
    });
  }

  seleccionarReporte(tipo: TipoReporteEstadoFinanciero): void {
    this.reporteActivo = tipo;
  }
}
