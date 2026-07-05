export interface Gestante {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
  fechaNacimiento?: string;
  edad: number;
  fechaUltimaMenstruacion?: string;
  semanasGestacion: number;
  nivelRiesgo: 'Bajo' | 'Medio' | 'Alto';
  estadoControles: 'Al día' | 'Pendiente';
  proximaCita: string;
  telefono?: string;
  email?: string;
  direccion?: string;
  fechaRegistro: string;
  fpp?: string;
  fotoPerfil?: string;
  diagnosticos?: string[];
}

export interface Control {
  id: string;
  fecha: string;
  tipo: string;
  trimestre: string;
  estado: 'Completado' | 'Programado';
  descripcion: string;
  resultados?: string;
}

export interface FactorRiesgo {
  id: string;
  nombre: string;
  tipo: 'warning' | 'info' | 'error';
}

export interface Observacion {
  id: string;
  fecha: string;
  contenido: string;
  autor: string;
}

export interface GestanteFilters {
  search: string;
  semanasGestacion: string;
  nivelRiesgo: string;
}
