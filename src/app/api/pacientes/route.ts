import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

function yearsBetween(from: Date, to: Date): number {
  let years = to.getFullYear() - from.getFullYear();
  const m = to.getMonth() - from.getMonth();
  if (m < 0 || (m === 0 && to.getDate() < from.getDate())) years -= 1;
  return Math.max(years, 0);
}

function formatDate(date?: Date | null): string {
  if (!date) return '';
  return date.toISOString().slice(0, 10);
}

async function ensureDefaultUserId(): Promise<number> {
  const rolObstetra = await prisma.rolSistema.upsert({
    where: { nombreRol: 'obstetra' },
    update: {},
    create: {
      nombreRol: 'obstetra',
      descripcion: 'Gestión clínica de gestantes',
    },
  });

  const existing = await prisma.usuarioSistema.findFirst({ where: { correo: 'obstetra.sistema@local.dev' } });
  if (existing) return existing.idUsuario;

  const user = await prisma.usuarioSistema.create({
    data: {
      nombres: 'Usuario',
      apellidos: 'Sistema',
      dni: '00000001',
      correo: 'obstetra.sistema@local.dev',
      contrasena: 'hash_local_no_login',
      idRol: rolObstetra.idRol,
      estado: 'activo',
    },
  });

  return user.idUsuario;
}

// GET /api/pacientes
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') ?? '';

    const pacientes = await prisma.gestanteSistema.findMany({
      where: search
        ? {
            OR: [
              { nombres: { contains: search, mode: 'insensitive' } },
              { apellidos: { contains: search, mode: 'insensitive' } },
              { dni: { contains: search } },
            ],
          }
        : undefined,
      include: {
        embarazos: {
          where: { estadoEmbarazo: 'en_curso' },
          orderBy: { fechaRegistro: 'desc' },
          take: 1,
        },
      },
      orderBy: { fechaRegistro: 'desc' },
    });

    const mapped = pacientes.map((p) => {
      const embarazo = p.embarazos[0];
      return {
        id: String(p.idGestante),
        fullName: `${p.nombres} ${p.apellidos}`.trim(),
        dni: p.dni,
        age: yearsBetween(p.fechaNacimiento, new Date()),
        edd: formatDate(embarazo?.fechaProbableParto),
        pregnancyWeeks: embarazo?.semanasGestacion ?? 0,
        pregnancyStatus: embarazo ? 'Activo' : 'Inactivo',
        email: '',
        phone: p.telefono || '',
        address: p.caserio || '',
        profileImage: '',
      };
    });

    return NextResponse.json(mapped);
  } catch (error) {
    console.error('GET pacientes error:', error);
    return NextResponse.json({ error: 'Error al obtener pacientes' }, { status: 500 });
  }
}

// POST /api/pacientes
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body?.fullName || !body?.dni || !body?.age) {
      return NextResponse.json({ error: 'Nombre, DNI y edad son obligatorios' }, { status: 400 });
    }

    const existing = await prisma.gestanteSistema.findUnique({ where: { dni: body.dni } });
    if (existing) {
      return NextResponse.json({ error: 'Ya existe un paciente con ese DNI' }, { status: 409 });
    }

    const [nombres, ...apellidosArr] = String(body.fullName).trim().split(' ');
    const apellidos = apellidosArr.join(' ') || 'Sin Apellidos';

    const edad = Number(body.age);
    const today = new Date();
    const fechaNacimiento = new Date(today.getFullYear() - edad, today.getMonth(), today.getDate());
    const idUsuario = await ensureDefaultUserId();

    const gestante = await prisma.gestanteSistema.create({
      data: {
        dni: body.dni,
        nombres: nombres || 'Paciente',
        apellidos,
        fechaNacimiento,
        telefono: body.phone || null,
        caserio: body.address || null,
        estado: body.pregnancyStatus === 'Inactivo' ? 'inactiva' : 'activa',
        embarazos: {
          create: {
            fechaUltimaMenstruacion: new Date(),
            fechaProbableParto: body.edd ? new Date(body.edd) : null,
            semanasGestacion: Number(body.pregnancyWeeks || 0),
            numeroEmbarazo: 1,
            estadoEmbarazo: body.pregnancyStatus === 'Inactivo' ? 'culminado' : 'en_curso',
            idUsuario,
          },
        },
      },
      include: {
        embarazos: {
          orderBy: { fechaRegistro: 'desc' },
          take: 1,
        },
      },
    });

    const embarazo = gestante.embarazos[0];

    return NextResponse.json(
      {
        id: String(gestante.idGestante),
        fullName: `${gestante.nombres} ${gestante.apellidos}`.trim(),
        dni: gestante.dni,
        age: edad,
        edd: formatDate(embarazo?.fechaProbableParto),
        pregnancyWeeks: embarazo?.semanasGestacion ?? 0,
        pregnancyStatus: embarazo?.estadoEmbarazo === 'en_curso' ? 'Activo' : 'Inactivo',
        email: '',
        phone: gestante.telefono || '',
        address: gestante.caserio || '',
        profileImage: '',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST pacientes error:', error);
    return NextResponse.json({ error: 'Error al crear paciente' }, { status: 500 });
  }
}
