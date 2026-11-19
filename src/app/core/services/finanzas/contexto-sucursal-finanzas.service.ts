import { computed, inject, Injectable } from '@angular/core';
import { AuthService } from '../auth';
import { SucursalAutorizadaDto } from '../../models/seguridad/sucursal-contexto';

export interface ValidacionSucursalProgramacion {
  valida: boolean;
  error?: string;
  sucursalId?: number;
}

@Injectable({
  providedIn: 'root',
})
export class ContextoSucursalFinanzasService {
  private readonly auth = inject(AuthService);

  readonly sucursalActiva = computed<SucursalAutorizadaDto | null>(() => this.auth.sucursalActiva());
  readonly sucursalActivaId = computed<number | null>(() => this.auth.sucursalActivaId());
  readonly sucursales = computed<SucursalAutorizadaDto[]>(() => this.auth.sucursales());

  readonly usuarioSinSucursal = computed<boolean>(() => {
    return this.auth.sucursales().length === 0;
  });

  readonly tieneAlcanceGlobalConsulta = computed<boolean>(() => {
    return this.auth.alcanceSucursales()?.alcanceGlobalConsulta ?? false;
  });

  readonly tieneAlcanceGlobalOperacion = computed<boolean>(() => {
    return this.auth.alcanceSucursales()?.alcanceGlobalOperacion ?? false;
  });

  puedeConsultarSucursal(sucursalId: number | null | undefined): boolean {
    if (this.tieneAlcanceGlobalConsulta()) return true;
    if (!sucursalId) return false;
    return this.sucursales().some(s => s.sucursalId === sucursalId && s.puedeConsultar);
  }

  puedeOperarSucursal(sucursalId: number | null | undefined): boolean {
    if (this.tieneAlcanceGlobalOperacion()) return true;
    if (!sucursalId) return false;
    return this.sucursales().some(s => s.sucursalId === sucursalId && s.puedeOperar);
  }

  validarProgramacionSucursalUnica(sucursalIdsPorCuota: (number | null | undefined)[]): ValidacionSucursalProgramacion {
    if (!sucursalIdsPorCuota || sucursalIdsPorCuota.length === 0) {
      return { valida: false, error: 'Debe seleccionar al menos una cuota para la programación.' };
    }

    const unicos = Array.from(new Set(sucursalIdsPorCuota.filter((id): id is number => typeof id === 'number' && id > 0)));

    if (unicos.length === 0) {
      return { valida: false, error: 'Las cuotas seleccionadas no poseen una sucursal válida.' };
    }

    if (unicos.length > 1) {
      return {
        valida: false,
        error: 'Todas las cuotas deben pertenecer a una única sucursal operable. Se rechazan programaciones multisucursal.',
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
    if (typeof error === 'object' && error !== null && 'status' in error && (error as { status: number }).status === 403) {
      return 'Acceso denegado: el registro u operación pertenece a una sucursal fuera de su alcance territorial asignado.';
    }
    return null;
  }
}
