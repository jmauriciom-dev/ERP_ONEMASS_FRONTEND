export const LONGITUD_MIN_CONTRASENA = 12;
export const LONGITUD_MAX_CONTRASENA = 64;

export interface ContextoUsuarioContrasena {
  usuarioName?: string | null;
  correo?: string | null;
}

export interface RequisitoContrasena {
  clave:
    | 'longitud'
    | 'mayuscula'
    | 'minuscula'
    | 'numero'
    | 'especial'
    | 'sinEspaciosExtremos'
    | 'sinDatosUsuario';
  etiqueta: string;
  cumple: boolean;
}

export interface ResultadoPoliticaContrasena {
  esValida: boolean;
  errores: string[];
  requisitos: RequisitoContrasena[];
}

export function evaluarPoliticaContrasena(
  contrasena: string,
  contexto?: ContextoUsuarioContrasena,
): ResultadoPoliticaContrasena {
  const valor = contrasena ?? '';
  const longitudOk =
    valor.length >= LONGITUD_MIN_CONTRASENA && valor.length <= LONGITUD_MAX_CONTRASENA;
  const mayusculaOk = /\p{Lu}/u.test(valor);
  const minusculaOk = /\p{Ll}/u.test(valor);
  const numeroOk = /\d/.test(valor);
  const especialOk = /[^\p{L}\p{N}\s]/u.test(valor);
  const sinEspaciosOk = valor.length > 0 && valor === valor.trim();

  const lower = valor.toLowerCase();
  const correo = (contexto?.correo ?? '').trim();
  const parteLocalCorreo = correo.includes('@') ? correo.split('@')[0].trim() : '';
  const usuarioName = (contexto?.usuarioName ?? '').trim();

  const terminosProhibidos = [usuarioName, correo, parteLocalCorreo].filter(t => t.length > 0);
  const contieneDatoUsuario =
    valor.length > 0 && terminosProhibidos.some(termino => lower.includes(termino.toLowerCase()));
  const sinDatosUsuarioOk = !contieneDatoUsuario;

  const requisitos: RequisitoContrasena[] = [
    {
      clave: 'longitud',
      etiqueta: `Entre ${LONGITUD_MIN_CONTRASENA} y ${LONGITUD_MAX_CONTRASENA} caracteres`,
      cumple: longitudOk,
    },
    {
      clave: 'mayuscula',
      etiqueta: 'Al menos una letra mayúscula',
      cumple: mayusculaOk,
    },
    {
      clave: 'minuscula',
      etiqueta: 'Al menos una letra minúscula',
      cumple: minusculaOk,
    },
    {
      clave: 'numero',
      etiqueta: 'Al menos un número',
      cumple: numeroOk,
    },
    {
      clave: 'especial',
      etiqueta: 'Al menos un carácter especial',
      cumple: especialOk,
    },
    {
      clave: 'sinEspaciosExtremos',
      etiqueta: 'Sin espacios al inicio ni al final',
      cumple: sinEspaciosOk,
    },
    {
      clave: 'sinDatosUsuario',
      etiqueta: 'No contener tu usuario ni el correo',
      cumple: sinDatosUsuarioOk,
    },
  ];

  const errores: string[] = [];
  if (!valor) {
    errores.push('La nueva contraseña es obligatoria.');
  } else {
    if (!longitudOk) {
      errores.push(
        `Debe tener entre ${LONGITUD_MIN_CONTRASENA} y ${LONGITUD_MAX_CONTRASENA} caracteres.`,
      );
    }
    if (!mayusculaOk) errores.push('Debe incluir al menos una letra mayúscula.');
    if (!minusculaOk) errores.push('Debe incluir al menos una letra minúscula.');
    if (!numeroOk) errores.push('Debe incluir al menos un número.');
    if (!especialOk) errores.push('Debe incluir al menos un carácter especial.');
    if (!sinEspaciosOk) errores.push('No debe tener espacios al inicio ni al final.');
    if (!sinDatosUsuarioOk) {
      errores.push('No debe contener el usuario, el correo ni la parte previa a @.');
    }
  }

  return {
    esValida: errores.length === 0,
    errores,
    requisitos,
  };
}

export function validarConfirmacionContrasena(nueva: string, confirmar: string): string | null {
  if (!confirmar) {
    return 'La confirmación de contraseña es obligatoria.';
  }
  if (nueva !== confirmar) {
    return 'Las contraseñas no coinciden.';
  }
  return null;
}
