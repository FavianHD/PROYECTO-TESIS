require('dotenv/config');

const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function ensureConversation(participantId, participantName, participantRole) {
  return prisma.conversation.upsert({
    where: { participantId },
    update: { participantName, participantRole },
    create: { participantId, participantName, participantRole },
  });
}

async function addMessageIfEmpty(conversationId, message) {
  const count = await prisma.message.count({ where: { conversationId } });
  if (count > 0) return;

  await prisma.message.createMany({
    data: message,
  });
}

async function main() {
  await prisma.rolSistema.createMany({
    data: [
      { nombreRol: 'administrador', descripcion: 'Acceso total al sistema' },
      { nombreRol: 'obstetra', descripcion: 'Gestion clinica de gestantes' },
      { nombreRol: 'enfermera', descripcion: 'Controles, suplementacion y citas' },
    ],
    skipDuplicates: true,
  });

  await prisma.factorRiesgoCatalogo.createMany({
    data: [
      { nombreFactor: 'Cesarea anterior', descripcion: 'Gestante con antecedente de cesarea previa', categoria: 'obstetrico' },
      { nombreFactor: 'Parto multiple', descripcion: 'Embarazo con mas de un feto', categoria: 'obstetrico' },
      { nombreFactor: 'Adolescente', descripcion: 'Gestante menor de 18 anos', categoria: 'social' },
      { nombreFactor: 'Anosa', descripcion: 'Gestante mayor de 35 anos', categoria: 'obstetrico' },
      { nombreFactor: 'Preeclampsia previa', descripcion: 'Antecedente de preeclampsia en embarazo anterior', categoria: 'medico' },
      { nombreFactor: 'Diabetes gestacional', descripcion: 'Diagnostico de diabetes durante el embarazo', categoria: 'medico' },
      { nombreFactor: 'Anemia', descripcion: 'Hemoglobina por debajo del valor normal', categoria: 'medico' },
      { nombreFactor: 'Embarazo no deseado', descripcion: 'Gestante que no planifico el embarazo', categoria: 'social' },
      { nombreFactor: 'Gran multipara', descripcion: 'Gestante con 5 o mas partos previos', categoria: 'obstetrico' },
      { nombreFactor: 'Aborto recurrente', descripcion: 'Antecedente de 2 o mas abortos espontaneos', categoria: 'obstetrico' },
    ],
    skipDuplicates: true,
  });

  await prisma.servicioSistema.createMany({
    data: [
      { nombreServicio: 'Laboratorio', descripcion: 'Examenes de sangre, orina y otros analisis clinicos' },
      { nombreServicio: 'Odontologia', descripcion: 'Atencion dental durante el embarazo' },
      { nombreServicio: 'Medicina', descripcion: 'Consulta medica general' },
      { nombreServicio: 'Obstetricia', descripcion: 'Control prenatal con obstetra' },
      { nombreServicio: 'Nutricion', descripcion: 'Consejeria nutricional para gestantes' },
    ],
    skipDuplicates: true,
  });

  await prisma.suplemento.createMany({
    data: [
      { nombre: 'Hierro', descripcion: 'Sulfato ferroso para prevenir anemia durante el embarazo' },
      { nombre: 'Acido folico', descripcion: 'Previene defectos del tubo neural en el feto' },
      { nombre: 'Calcio', descripcion: 'Suplemento de calcio para desarrollo oseo fetal' },
      { nombre: 'Vitamina D', descripcion: 'Favorece absorcion de calcio y desarrollo inmune' },
    ],
    skipDuplicates: true,
  });

  const conv1 = await ensureConversation('p1', 'Maria Gonzales Perez', 'Paciente');
  const conv2 = await ensureConversation('p2', 'Juana Quispe Flores', 'Paciente');
  const conv3 = await ensureConversation('p3', 'Ana Jimenez Castro', 'Paciente');

  await addMessageIfEmpty(conv1.id, [
    {
      conversationId: conv1.id,
      senderId: 'p1',
      senderName: 'Maria Gonzales Perez',
      recipientId: 'doctor-1',
      recipientName: 'Dr. Alejandro Torres',
      content: 'Hola doctor, tengo una duda sobre mi control prenatal.',
      type: 'text',
      read: false,
    },
    {
      conversationId: conv1.id,
      senderId: 'doctor-1',
      senderName: 'Dr. Alejandro Torres',
      recipientId: 'p1',
      recipientName: 'Maria Gonzales Perez',
      content: 'Claro Maria, cuenteme por favor.',
      type: 'text',
      read: true,
    },
  ]);

  await addMessageIfEmpty(conv2.id, [
    {
      conversationId: conv2.id,
      senderId: 'p2',
      senderName: 'Juana Quispe Flores',
      recipientId: 'doctor-1',
      recipientName: 'Dr. Alejandro Torres',
      content: 'Doctor, me siento mareada desde anoche.',
      type: 'alert',
      read: false,
    },
  ]);

  await addMessageIfEmpty(conv3.id, [
    {
      conversationId: conv3.id,
      senderId: 'doctor-1',
      senderName: 'Dr. Alejandro Torres',
      recipientId: 'p3',
      recipientName: 'Ana Jimenez Castro',
      content: 'Recordatorio: su proximo control es el viernes a las 10:00 AM.',
      type: 'reminder',
      read: false,
    },
  ]);

  const totalConversations = await prisma.conversation.count();
  const totalMessages = await prisma.message.count();
  const totalRoles = await prisma.rolSistema.count();
  const totalFactores = await prisma.factorRiesgoCatalogo.count();
  const totalServicios = await prisma.servicioSistema.count();
  const totalSuplementos = await prisma.suplemento.count();

  console.log('Seed completado');
  console.log(`Roles: ${totalRoles}`);
  console.log(`Factores de riesgo: ${totalFactores}`);
  console.log(`Servicios: ${totalServicios}`);
  console.log(`Suplementos: ${totalSuplementos}`);
  console.log(`Conversaciones: ${totalConversations}`);
  console.log(`Mensajes: ${totalMessages}`);
}

main()
  .catch((error) => {
    console.error('Error en seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
