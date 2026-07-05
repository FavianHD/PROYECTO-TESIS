export interface Doctor {
  id: string;
  nombres: string;
  apellidos: string;
  dni: string;
  email: string;
  telefono: string;
  fechaNacimiento: string;
  area: string;
  numeroColegatura?: string;
  direccion: string;
  fotoPerfil?: string;
  especialidad: string;
}

export interface UserSession {
  id: string;
  doctor: Doctor;
  token: string;
}
