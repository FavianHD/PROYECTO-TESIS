import { z } from 'zod';

const phoneRegex = /^\+?[0-9\s-]{7,20}$/;

export const contactoInputSchema = z.object({
  nombre_establecimiento: z
    .string()
    .trim()
    .min(3, 'nombre_establecimiento debe tener al menos 3 caracteres')
    .max(120, 'nombre_establecimiento excede el máximo permitido'),
  telefono: z
    .string()
    .trim()
    .regex(phoneRegex, 'telefono no tiene un formato válido'),
  activo: z.boolean().optional().default(true),
});

export type ContactoInput = z.infer<typeof contactoInputSchema>;
