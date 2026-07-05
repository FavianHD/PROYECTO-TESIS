const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const gestante = await prisma.gestanteSistema.findUnique({
      where: { dni: '45781569' }
    });
    
    if (gestante) {
      const fecha = new Date(gestante.fechaNacimiento);
      const day = String(fecha.getUTCDate()).padStart(2, '0');
      const month = String(fecha.getUTCMonth() + 1).padStart(2, '0');
      const year = fecha.getUTCFullYear();
      const formattedDate = `${day}-${month}-${year}`;
      const rawDate = gestante.fechaNacimiento.toISOString().split('T')[0];
      
      console.log('Telefono:', gestante.telefono);
      console.log('FechaNacimiento:', formattedDate);
      console.log('RawFechaNacimiento:', rawDate);
    } else {
      console.log('Gestante no encontrada');
    }
  } catch (error) {
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
