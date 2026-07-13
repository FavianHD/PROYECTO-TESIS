import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

function specialtyFromRoleName(roleName: string): string {
  const normalized = String(roleName || '').toLowerCase();
  if (normalized === 'medico_general' || normalized === 'medico') return 'Medicina general';
  if (normalized === 'obstetra') return 'Obstetricia';
  if (normalized === 'enfermera') return 'Enfermería';
  if (normalized === 'recepcionista') return 'Recepción';
  if (normalized === 'administrador') return 'Administración';
  return normalized || 'General';
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { nombres, apellidos, dni, email, password, area, telefono, fotoPerfil } = body;

    if (!nombres || !apellidos || !dni || !email || !password) {
      return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
    }

    const exists = await prisma.usuarioSistema.findFirst({
      where: { OR: [{ dni }, { correo: email }] },
    });

    if (exists) {
      return NextResponse.json({ error: 'El DNI o email ya está registrado' }, { status: 409 });
    }

    if (fotoPerfil && (typeof fotoPerfil !== 'string' || !fotoPerfil.startsWith('data:image/'))) {
      return NextResponse.json({ error: 'La foto de perfil debe ser una imagen válida' }, { status: 400 });
    }

    if (fotoPerfil && fotoPerfil.length > 5_000_000) {
      return NextResponse.json({ error: 'La foto de perfil excede el tamaño permitido' }, { status: 400 });
    }

    const hashed = await bcrypt.hash(password, 10);

    // Determinar el rol según el área seleccionada.
    // Seguridad: el registro público no permite crear administradores,
    // excepto durante el bootstrap del primer usuario del sistema.
    const areaLower = (area || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const countUsers = await prisma.usuarioSistema.count();
    const isBootstrapAdmin = countUsers === 0;

    if (!isBootstrapAdmin && areaLower.includes('admin')) {
      return NextResponse.json(
        { error: 'No está permitido registrar usuarios con rol administrador desde este formulario' },
        { status: 403 }
      );
    }

    let nombreRolSet = 'obstetra';
    if (areaLower.includes('medicina') || areaLower.includes('medico')) nombreRolSet = 'medico_general';
    else if (areaLower.includes('obst')) nombreRolSet = 'obstetra';
    else if (areaLower.includes('enfer')) nombreRolSet = 'enfermera';
    else if (areaLower.includes('recep')) nombreRolSet = 'recepcionista';

    if (isBootstrapAdmin) nombreRolSet = 'administrador';

    let rol = await prisma.rolSistema.findFirst({ where: { nombreRol: nombreRolSet } });
    if (!rol) {
      rol = await prisma.rolSistema.create({
        data: { nombreRol: nombreRolSet, descripcion: `Rol ${nombreRolSet}` },
      });
    }
    const rolId = rol.idRol;

    const usuario = await prisma.usuarioSistema.create({
      data: {
        nombres,
        apellidos,
        dni,
        correo: email,
        contrasena: hashed,
        telefono: telefono ?? '',
        fotoPerfil: fotoPerfil || '',
        idRol: rolId,
        estado: 'activo',
      },
      include: { rol: true },
    });

    await prisma.auditoriaSistema.create({
      data: {
        modulo: 'auth',
        accion: 'register',
        entidad: 'usuario',
        entidadId: String(usuario.idUsuario),
        actorId: String(usuario.idUsuario),
        actorNombre: `${usuario.nombres} ${usuario.apellidos}`.trim(),
        actorRol: usuario.rol?.nombreRol || '',
        detalle: `Registro de nuevo usuario (${usuario.correo})`,
      },
    });

    return NextResponse.json(
      {
        id: String(usuario.idUsuario),
        nombres: usuario.nombres,
        apellidos: usuario.apellidos,
        dni: usuario.dni,
        email: usuario.correo,
        telefono: usuario.telefono || '',
        fechaNacimiento: '',
        area: specialtyFromRoleName(usuario.rol?.nombreRol || ''),
        numeroColegatura: '',
        direccion: '',
        fotoPerfil: usuario.fotoPerfil || '',
        especialidad: specialtyFromRoleName(usuario.rol?.nombreRol || ''),
        rol: usuario.rol?.nombreRol || '',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
