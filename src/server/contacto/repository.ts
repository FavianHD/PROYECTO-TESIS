import prisma from '@/lib/prisma';
import type { ContactoInput } from './validation';

export async function findActiveContacto() {
  return prisma.contacto.findFirst({
    where: { activo: true },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function upsertActiveContacto(input: ContactoInput) {
  return prisma.$transaction(async (tx) => {
    await tx.contacto.updateMany({ where: { activo: true }, data: { activo: false } });

    const existing = await tx.contacto.findFirst({ where: { nombreEstablecimiento: input.nombre_establecimiento } });

    if (existing) {
      return tx.contacto.update({
        where: { id: existing.id },
        data: {
          telefono: input.telefono,
          activo: true,
        },
      });
    }

    return tx.contacto.create({
      data: {
        nombreEstablecimiento: input.nombre_establecimiento,
        telefono: input.telefono,
        activo: true,
      },
    });
  });
}
