// DimFechaDto: calendario analítico
export interface DimFecha {
  id: number;
  fecha: string;
  anio: number;
  trimestre: number;
  mes: number;
  nombreMes: string;
  semanaIso: number;
  diaSemana: number; // 1 = lunes ... 7 = domingo
  esFinDeSemana: boolean;
  esFeriado: boolean;
  nombreFeriado: string | null;
  esQuincena: boolean;
}
