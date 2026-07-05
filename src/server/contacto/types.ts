export type ContactoDto = {
  id: number;
  nombreEstablecimiento: string;
  telefono: string;
  activo: boolean;
  updatedAt: string;
};

export type ContactoResponse = {
  contacto: ContactoDto;
};

export type ApiError = {
  error: string;
};
