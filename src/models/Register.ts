export interface RegisterFormData {
  nombres: string;
  apellidos: string;
  dni: string;
  correoElectronico: string;
  area: string;
  contrasena?: string;
  fotoPerfil?: string;
}

export interface PasswordStrength {
  score: number; // 0-3: Débil, Media, Fuerte
  label: string;
  color: string;
}
