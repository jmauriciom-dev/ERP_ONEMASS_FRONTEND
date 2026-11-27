import { computed, DestroyRef, inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CambioSucursalEvento,
  ContextoConsultaSucursal,
  ProtectorCambioSucursal,
  TipoAlcancePantalla,
} from '../../models/seguridad/alcance-pantalla';
import { SucursalAutorizadaDto } from '../../models/seguridad/sucursal-contexto';
import { SucursalContextService } from '../sucursal-context.service';

export interface ValidacionSucursalProgramacion {
  valida: boolean;
  error?: string;
  sucursalId?: number;
}

@Injectable({
  providedIn: 'root',
})
export class ContextoSucursalFinanzasService {
  private readonly sucursalContext = inject(SucursalContextService);

  readonly sucursalActiva = computed<SucursalAutorizadaDto | null>(() =>
    this.sucursalContext.sucursalActiva(),
  );
  readonly sucursalActivaId = computed<number | null>(() =>
    this.sucursalContext.sucursalActivaId(),
  );
  readonly sucursales = computed<SucursalAutorizadaDto[]>(() =>
    this.sucursalContext.sucursales(),
  );
  readonly usuarioSinSucursal = computed<boolean>(() =>
    this.sucursalContext.usuarioSinSucursal(),
  );
  readonly tieneAlcanceGlobalConsulta = computed<boolean>(() =>
    this.sucursalContext.tieneAlcanceGlobalConsulta(),
  );
  readonly tieneAlcanceGlobalOperacion = computed<boolean>(() =>
    this.sucursalContext.tieneAlcanceGlobalOperacion(),
  );
  readonly modoConsolidado = this.sucursalContext.modoConsolidado;
  readonly sucursalConsultaEfectivaId = this.sucursalContext.sucursalConsultaEfectivaId;

  readonly contexto$ = this.sucursalContext.contexto$;
  readonly cambioSucursal$: Observable<CambioSucursalEvento> =
    this.sucursalContext.cambioSucursal$;

  alcanceConsulta$(tipo: TipoAlcancePantalla): Observable<ContextoConsultaSucursal> {
    return this.sucursalContext.alcanceConsulta$(tipo);
  }

  registrarProtectorCambios(
    protector: ProtectorCambioSucursal,
    destroyRef?: DestroyRef,
  ): () => void {
    return this.sucursalContext.registrarProtectorCambios(protector, destroyRef);
  }

  solicitarCambioSucursal(
    nuevaSucursalId: number,
    confirmarFn?: (mensaje: string) => boolean,
  ): boolean {
    return this.sucursalContext.solicitarCambioSucursal(nuevaSucursalId, confirmarFn);
  }

  establecerModoConsolidado(
    consolidado: boolean,
    confirmarFn?: (mensaje: string) => boolean,
  ): boolean {
    return this.sucursalContext.establecerModoConsolidado(consolidado, confirmarFn);
  }

  puedeConsultarSucursal(sucursalId: number | null | undefined): boolean {
    return this.sucursalContext.puedeConsultarSucursal(sucursalId);
  }

  puedeOperarSucursal(sucursalId: number | null | undefined): boolean {
    return this.sucursalContext.puedeOperarSucursal(sucursalId);
  }

  validarProgramacionSucursalUnica(
    sucursalIdsPorCuota: (number | null | undefined)[],
  ): ValidacionSucursalProgramacion {
    if (!sucursalIdsPorCuota || sucursalIdsPorCuota.length === 0) {
      return { valida: false, error: 'Debe seleccionar al menos una cuota para la programación.' };
    }

    const unicos = Array.from(
      new Set(sucursalIdsPorCuota.filter((id): id is number => typeof id === 'number' && id > 0)),
    );

    if (unicos.length === 0) {
      return { valida: false, error: 'Las cuotas seleccionadas no poseen una sucursal válida.' };
    }

    if (unicos.length > 1) {
      return {
        valida: false,
        error:
          'Todas las cuotas deben pertenecer a una única sucursal operable. Se rechazan programaciones multisucursal.',
      };
    }

    const sucursalId = unicos[0];
    if (!this.puedeOperarSucursal(sucursalId)) {
      return {
        valida: false,
        error: `No cuenta con permisos de operación para la sucursal seleccionada (ID ${sucursalId}).`,
        sucursalId,
      };
    }

    return { valida: true, sucursalId };
  }

  interpretarErrorTerritorial(error: unknown): string | null {
    return this.sucursalContext.interpretarErrorTerritorial(error);
  }
}
