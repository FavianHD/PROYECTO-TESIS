import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { isSuperAdminPayload, requireAdminAccess } from '@/server/authz';

type UiRole = 'Administrador' | 'Médico' | 'Enfermería' | 'Recepcionista';

function dbRoleFromUi(role: UiRole): string {
  if (role === 'Administrador') return 'administrador';
  if (role === 'Enfermería') return 'enfermera';
  if (role === 'Recepcionista') return 'recepcionista';
  return 'obstetra';
}

function uiRoleFromDb(roleName: string): UiRole {
  if (roleName === 'administrador') return 'Administrador';
  if (roleName === 'enfermera') return 'Enfermería';
  if (roleName === 'recepcionista') return 'Recepcionista';
  return 'Médico';
}

async function ensureRole(role: UiRole): Promise<number> {
  const nombreRol = dbRoleFromUi(role);
  const existing = await prisma.rolSistema.findUnique({ where: { nombreRol } });
  if (existing) return existing.idRol;
  const created = await prisma.rolSistema.create({
    data: {
      nombreRol,
      descripcion: `Rol ${role}`,
    },
  });
  return created.idRol;
}

// GET /api/admin/users
export async function GET(req: NextRequest) {
  try {
    const auth = requireAdminAccess(req);
    if (!auth.ok) return auth.response;

    const users = await prisma.usuarioSistema.findMany({
      include: { rol: true },
      orderBy: { fechaRegistro: 'desc' },
    });

    const payload = users.map((u) => ({
      id: String(u.idUsuario),
      fullName: `${u.nombres} ${u.apellidos}`.trim(),
      email: u.correo,
      role: uiRoleFromDb(u.rol?.nombreRol || 'obstetra'),
      status: u.estado === 'activo' ? 'Active' : 'Inactive',
      lastLogin: '',
      createdAt: u.fechaRegistro.toISOString(),
      updatedAt: u.fechaRegistro.toISOString(),
    }));

    return NextResponse.json(payload);
  } catch (error) {
    console.error('GET admin users error:', error);
    return NextResponse.json({ error: 'Error al obtener usuarios' }, { status: 500 });
  }
}

// POST /api/admin/users
export async function POST(req: NextRequest) {
  try {
    const auth = requireAdminAccess(req);
    if (!auth.ok) return auth.response;

    const body = await req.json();
    const { fullName, email, role, status, password } = body;

    if (!fullName || !email || !role) {
      return NextResponse.json({ error: 'Nombre, correo y rol son obligatorios' }, { status: 400 });
    }

    const rawPassword = typeof password === 'string' && password.trim().length >= 6
      ? password.trim()
      : null;

    if (!rawPassword) {
      return NextResponse.json({ error: 'La contraseña debe tener al menos 6 caracteres' }, { status: 400 });
    }

    const requestedRole = String(role || '').trim();
    const isCreatingAdmin = requestedRole === 'Administrador';
    if (isCreatingAdmin && !isSuperAdminPayload(auth.payload)) {
      return NextResponse.json(
        { error: 'Solo el superadmin puede crear usuarios con rol Administrador' },
        { status: 403 }
      );
    }

    const roleId = await ensureRole(role as UiRole);
    const [nombres, ...apellidosArr] = String(fullName).trim().split(' ');
    const apellidos = apellidosArr.join(' ') || 'Sin Apellidos';

    const exists = await prisma.usuarioSistema.findFirst({
      where: { correo: email },
    });
    if (exists) {
      return NextResponse.json({ error: 'El correo ya está registrado' }, { status: 409 });
    }

    const dniSeed = String(Date.now()).slice(-8);
    const contrasena = await bcrypt.hash(rawPassword, 10);

    const created = await prisma.usuarioSistema.create({
      data: {
        nombres: nombres || 'Usuario',
        apellidos,
        dni: dniSeed,
        correo: email,
        telefono: '',
        contrasena,
        idRol: roleId,
        estado: status === 'Inactive' ? 'inactivo' : 'activo',
      },
      include: { rol: true },
    });

    await prisma.auditoriaSistema.create({
      data: {
        modulo: 'admin',
        accion: 'crear',
        entidad: 'usuario',
        entidadId: String(created.idUsuario),
        actorId: auth.payload.sub,
        actorNombre: `${auth.payload.nombres} ${auth.payload.apellidos}`.trim(),
        actorRol: auth.payload.rol || 'administrador',
        detalle: `Usuario creado: ${created.correo}`,
      },
    });

    return NextResponse.json(
      {
        id: String(created.idUsuario),
        fullName: `${created.nombres} ${created.apellidos}`.trim(),
        email: created.correo,
        role: uiRoleFromDb(created.rol?.nombreRol || 'obstetra'),
        status: created.estado === 'activo' ? 'Active' : 'Inactive',
        lastLogin: '',
        createdAt: created.fechaRegistro.toISOString(),
        updatedAt: created.fechaRegistro.toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST admin users error:', error);
    return NextResponse.json({ error: 'Error al crear usuario' }, { status: 500 });
  }
}
