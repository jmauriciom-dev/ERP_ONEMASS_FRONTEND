import { computed, DestroyRef, effect, inject, Injectable, isSignal, signal } from '@angular/core';
import {
  BehaviorSubject,
  defer,
  distinctUntilChanged,
  map,
  Observable,
  Subject,
  take,
} from 'rxjs';
import {
  CambioSucursalEvento,
  ContextoConsultaSucursal,
  MotivoCambioSucursal,
  ProtectorCambioSucursal,
  ResultadoValidacionSucursalParam,
  TipoAlcancePantalla,
} from '../models/seguridad/alcance-pantalla';
import {
  AlcanceSucursalUsuarioDto,
  SucursalAutorizadaDto,
} from '../models/seguridad/sucursal-contexto';
import { AuthService } from './auth';

@Injectable({ providedIn: 'root' })
export class SucursalContextService {
  private readonly auth = inject(AuthService);

  private secuencia = 0;
  private readonly protectores = new Set<ProtectorCambioSucursal>();
  private ultimoUsuarioId: number | null = null;
  private teniaToken = false;

  readonly modoConsolidado = signal<boolean>(false);
  readonly errorTerritorial = signal<string | null>(null);

  readonly alcanceSucursales = computed<AlcanceSucursalUsuarioDto | null>(
    () => this.auth.alcanceSucursales?.() ?? null,
  );
  readonly sucursales = computed<SucursalAutorizadaDto[]>(
    () => this.auth.sucursales?.() ?? [],
  );
  readonly sucursalActivaId = computed<number | null>(
    () => this.auth.sucursalActivaId?.() ?? null,
  );
  readonly sucursalActiva = computed<SucursalAutorizadaDto | null>(() => {
    const directa = this.auth.sucursalActiva?.() ?? null;
    if (directa) return directa;
    const id = this.sucursalActivaId();
    if (id == null) return null;
    return this.sucursales().find((s) => s.sucursalId === id) ?? null;
  });
  readonly puedeCambiarSucursal = computed<boolean>(() => {
    if (typeof this.auth.puedeCambiarSucursal === 'function') {
      return Boolean(this.auth.puedeCambiarSucursal());
    }
    return this.sucursales().length > 1;
  });
  readonly usuarioSinSucursal = computed<boolean>(() => this.sucursales().length === 0);

  readonly tieneAlcanceGlobalConsulta = computed<boolean>(() => {
    const alcance = this.alcanceSucursales();
    if (alcance) return Boolean(alcance.alcanceGlobalConsulta);
    return typeof this.auth.tieneAlcanceGlobal === 'function'
      ? Boolean(this.auth.tieneAlcanceGlobal())
      : false;
  });

  readonly tieneAlcanceGlobalOperacion = computed<boolean>(() => {
    const alcance = this.alcanceSucursales();
    if (alcance) return Boolean(alcance.alcanceGlobalOperacion);
    return typeof this.auth.tieneAlcanceGlobal === 'function'
      ? Boolean(this.auth.tieneAlcanceGlobal())
      : false;
  });

  readonly tieneAlcanceGlobal = computed<boolean>(
    () => this.tieneAlcanceGlobalConsulta() || this.tieneAlcanceGlobalOperacion(),
  );

  readonly puedeUsarModoConsolidado = computed<boolean>(() =>
    this.tieneAlcanceGlobalConsulta(),
  );

  readonly sucursalConsultaEfectivaId = computed<number | null>(() => {
    if (this.modoConsolidado() && this.tieneAlcanceGlobalConsulta()) {
      return null;
    }
    return this.sucursalActivaId();
  });

  readonly etiquetaSucursalActiva = computed<string>(() => {
    const s = this.sucursalActiva();
    if (s) return `${s.codigo} · ${s.nombre}`;
    const id = this.sucursalActivaId();
    return id ? `Sucursal #${id}` : 'Sin sucursal activa';
  });

  private readonly estadoSubject = new BehaviorSubject<ContextoConsultaSucursal>(
    this.construirSnapshot(),
  );
  private readonly cambioSubject = new Subject<CambioSucursalEvento>();

  readonly contexto$ = this.estadoSubject.asObservable();
  readonly cambioSucursal$ = this.cambioSubject.asObservable();

  constructor() {
    effect(() => {
      // Leemos todas las señales reactivas relevantes para detectar cambios externos (login, logout, AuthService directo)
      const token = this.auth.token?.() ?? null;
      const usuarioId =
        this.auth.usuario?.()?.usuarioId ?? this.alcanceSucursales()?.usuarioId ?? null;
      const activeId = this.sucursalActivaId();
      const globalConsulta = this.tieneAlcanceGlobalConsulta();
      const globalOperacion = this.tieneAlcanceGlobalOperacion();
      const consolidado = this.modoConsolidado();

      const cerroSesion = this.teniaToken && !token;
      const cambioUsuario =
        this.ultimoUsuarioId !== null &&
        usuarioId !== null &&
        usuarioId !== this.ultimoUsuarioId;

      if (cerroSesion || cambioUsuario) {
        this.errorTerritorial.set(null);
        this.modoConsolidado.set(false);
      }

      this.teniaToken = Boolean(token);
      if (usuarioId !== null) {
        this.ultimoUsuarioId = usuarioId;
      } else if (!token) {
        this.ultimoUsuarioId = null;
      }

      const consolidadoVigente = cerroSesion || cambioUsuario ? false : consolidado;
      if (consolidadoVigente && !globalConsulta) {
        this.modoConsolidado.set(false);
      }

      const ultimo = this.estadoSubject.getValue();
      const consolidadoEfectivo = consolidadoVigente && globalConsulta;
      const sucursalEfectiva = consolidadoEfectivo ? null : activeId;

      if (
        ultimo.sucursalActivaId !== activeId ||
        ultimo.sucursalId !== sucursalEfectiva ||
        ultimo.consolidado !== consolidadoEfectivo ||
        ultimo.alcanceGlobalConsulta !== globalConsulta ||
        ultimo.alcanceGlobalOperacion !== globalOperacion
      ) {
        const motivo: MotivoCambioSucursal =
          activeId == null
            ? 'limpieza'
            : ultimo.consolidado !== consolidadoEfectivo && ultimo.sucursalActivaId === activeId
              ? 'modo'
              : 'usuario';
        this.sincronizarSnapshot(motivo);
      }
    });
  }

  alcanceConsulta$(tipo: TipoAlcancePantalla): Observable<ContextoConsultaSucursal> {
    if (tipo === 'CORPORATIVA') {
      return defer(() => {
        this.sincronizarSnapshotSiDifere();
        return this.estadoSubject.asObservable().pipe(
          take(1),
          map((ctx) => ({
            ...ctx,
            sucursalId: null,
            consolidado: true,
          })),
        );
      });
    }

    if (tipo === 'POR_SUCURSAL') {
      return defer(() => {
        this.sincronizarSnapshotSiDifere();
        return this.estadoSubject.asObservable().pipe(
          map((ctx) => ({
            ...ctx,
            sucursalId: ctx.sucursalActivaId,
            consolidado: false,
          })),
          distinctUntilChanged(
            (a, b) =>
              a.sucursalId === b.sucursalId &&
              a.sucursalActivaId === b.sucursalActivaId,
          ),
        );
      });
    }

    // LOCAL_O_CONSOLIDADA
    return defer(() => {
      this.sincronizarSnapshotSiDifere();
      return this.estadoSubject.asObservable().pipe(
        map((ctx) => {
          const consolidadoEfectivo = ctx.consolidado && ctx.alcanceGlobalConsulta;
          return {
            ...ctx,
            consolidado: consolidadoEfectivo,
            sucursalId: consolidadoEfectivo ? null : ctx.sucursalActivaId,
          };
        }),
        distinctUntilChanged(
          (a, b) =>
            a.sucursalId === b.sucursalId &&
            a.sucursalActivaId === b.sucursalActivaId &&
            a.consolidado === b.consolidado &&
            a.alcanceGlobalConsulta === b.alcanceGlobalConsulta,
        ),
      );
    });
  }

  registrarProtectorCambios(
    protector: ProtectorCambioSucursal,
    destroyRef?: DestroyRef,
  ): () => void {
    this.protectores.add(protector);
    const desregistrar = () => {
      this.protectores.delete(protector);
    };
    if (destroyRef) {
      destroyRef.onDestroy(desregistrar);
    }
    return desregistrar;
  }

  tieneCambiosPendientes(): { pendiente: boolean; mensaje: string } {
    for (const protector of this.protectores) {
      const resultado = protector();
      if (typeof resultado === 'string' && resultado.trim().length > 0) {
        return { pendiente: true, mensaje: resultado.trim() };
      }
      if (resultado === true) {
        return {
          pendiente: true,
          mensaje:
            'Tienes cambios sin guardar en la pantalla actual. Si cambias de sucursal o vista se perderán los datos pendientes. ¿Deseas continuar?',
        };
      }
    }
    return { pendiente: false, mensaje: '' };
  }

  solicitarCambioSucursal(
    nuevaSucursalId: number,
    confirmarFn?: (mensaje: string) => boolean,
  ): boolean {
    if (!Number.isInteger(nuevaSucursalId) || nuevaSucursalId <= 0) {
      return false;
    }

    const disponibles = this.sucursales();
    if (disponibles.length > 0) {
      const autorizada = disponibles.some((s) => s.sucursalId === nuevaSucursalId);
      if (!autorizada) {
        this.errorTerritorial.set(
          'Alcance territorial insuficiente: la sucursal solicitada no está autorizada para tu usuario.',
        );
        return false;
      }
      if (disponibles.length > 1 && !this.puedeCambiarSucursal()) {
        this.errorTerritorial.set(
          'Tu usuario no tiene habilitado el cambio de sucursal.',
        );
        return false;
      }
    }

    if (nuevaSucursalId === this.sucursalActivaId() && !this.modoConsolidado()) {
      return true;
    }

    const pendiente = this.tieneCambiosPendientes();
    if (pendiente.pendiente) {
      const confirmar =
        confirmarFn ??
        ((msg: string) => (typeof window === 'undefined' ? true : window.confirm(msg)));
      if (!confirmar(pendiente.mensaje)) {
        return false;
      }
    }

    this.errorTerritorial.set(null);
    this.modoConsolidado.set(false);
    this.auth.seleccionarSucursal?.(nuevaSucursalId);
    this.sincronizarSnapshot('usuario');
    return true;
  }

  establecerModoConsolidado(
    consolidado: boolean,
    confirmarFn?: (mensaje: string) => boolean,
  ): boolean {
    if (consolidado && !this.tieneAlcanceGlobalConsulta()) {
      this.errorTerritorial.set(
        'Alcance territorial insuficiente: la vista consolidada ("Todas las sucursales") solo está disponible para usuarios con alcance global.',
      );
      return false;
    }

    if (consolidado === this.modoConsolidado()) {
      return true;
    }

    const pendiente = this.tieneCambiosPendientes();
    if (pendiente.pendiente) {
      const confirmar =
        confirmarFn ??
        ((msg: string) => (typeof window === 'undefined' ? true : window.confirm(msg)));
      if (!confirmar(pendiente.mensaje)) {
        return false;
      }
    }

    this.errorTerritorial.set(null);
    this.modoConsolidado.set(consolidado);
    this.sincronizarSnapshot('modo');
    return true;
  }

  puedeConsultarSucursal(sucursalId: number | null | undefined): boolean {
    const global = Boolean(
      this.auth.alcanceSucursales?.()?.alcanceGlobalConsulta ?? this.auth.tieneAlcanceGlobal?.(),
    );
    if (global) return true;
    if (!sucursalId) return false;
    const lista = this.auth.sucursales?.() ?? [];
    return lista.some((s) => s.sucursalId === sucursalId && s.puedeConsultar);
  }

  puedeOperarSucursal(sucursalId: number | null | undefined): boolean {
    const global = Boolean(
      this.auth.alcanceSucursales?.()?.alcanceGlobalOperacion ?? this.auth.tieneAlcanceGlobal?.(),
    );
    if (global) return true;
    if (!sucursalId) return false;
    const lista = this.auth.sucursales?.() ?? [];
    return lista.some((s) => s.sucursalId === sucursalId && s.puedeOperar);
  }

  validarSucursalParametro(
    valor: string | number | null | undefined,
  ): ResultadoValidacionSucursalParam {
    if (valor === null || valor === undefined || String(valor).trim() === '') {
      return { valida: true, sucursalId: null };
    }

    const texto = String(valor).trim().toLowerCase();
    if (texto === 'todas' || texto === 'all' || texto === 'consolidado') {
      if (!this.tieneAlcanceGlobalConsulta()) {
        return {
          valida: false,
          sucursalId: null,
          mensaje:
            'Alcance territorial insuficiente: no tienes permiso para consultar todas las sucursales.',
        };
      }
      return { valida: true, sucursalId: null };
    }

    const id = Number(valor);
    if (!Number.isInteger(id) || id <= 0) {
      return {
        valida: false,
        sucursalId: null,
        mensaje: 'El parámetro de sucursal indicado en la URL no es válido.',
      };
    }

    if (!this.puedeConsultarSucursal(id)) {
      return {
        valida: false,
        sucursalId: id,
        mensaje: `Alcance territorial insuficiente: no tienes autorización para consultar la sucursal #${id}.`,
      };
    }

    return { valida: true, sucursalId: id };
  }

  notificarErrorTerritorial(mensaje: string): void {
    const texto = String(mensaje || '').trim();
    this.errorTerritorial.set(
      texto ||
        'Alcance territorial insuficiente: el registro u operación pertenece a una sucursal no autorizada.',
    );
  }

  limpiarErrorTerritorial(): void {
    this.errorTerritorial.set(null);
  }

  interpretarErrorTerritorial(error: unknown): string | null {
    if (
      typeof error === 'object' &&
      error !== null &&
      'status' in error &&
      (error as { status: number }).status === 403
    ) {
      return 'Alcance territorial insuficiente: el registro u operación pertenece a una sucursal fuera de su alcance territorial asignado.';
    }
    return null;
  }

  private construirSnapshot(): ContextoConsultaSucursal {
    const activeId = this.sucursalActivaId();
    const globalConsulta = this.tieneAlcanceGlobalConsulta();
    const globalOperacion = this.tieneAlcanceGlobalOperacion();
    const consolidadoEfectivo = this.modoConsolidado() && globalConsulta;
    return {
      sucursalId: consolidadoEfectivo ? null : activeId,
      sucursalActivaId: activeId,
      sucursal: this.sucursalActiva(),
      consolidado: consolidadoEfectivo,
      alcanceGlobalConsulta: globalConsulta,
      alcanceGlobalOperacion: globalOperacion,
      secuencia: this.secuencia,
    };
  }

  private sincronizarSnapshotSiDifere(): void {
    const ultimo = this.estadoSubject.getValue();
    const actual = this.construirSnapshot();
    if (
      ultimo.sucursalActivaId !== actual.sucursalActivaId ||
      ultimo.sucursalId !== actual.sucursalId ||
      ultimo.consolidado !== actual.consolidado ||
      ultimo.alcanceGlobalConsulta !== actual.alcanceGlobalConsulta ||
      ultimo.alcanceGlobalOperacion !== actual.alcanceGlobalOperacion
    ) {
      this.sincronizarSnapshot('usuario');
    }
  }

  private sincronizarSnapshot(motivo: MotivoCambioSucursal): void {
    const previo = this.estadoSubject.getValue();
    this.secuencia += 1;
    const siguiente = this.construirSnapshot();
    this.estadoSubject.next(siguiente);
    this.cambioSubject.next({
      anteriorId: previo.sucursalId,
      nuevaId: siguiente.sucursalId,
      sucursal: siguiente.sucursal,
      consolidado: siguiente.consolidado,
      secuencia: this.secuencia,
      motivo,
    });
  }
}
