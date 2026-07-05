import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { signWebToken } from '@/lib/jwt-web';

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json({ error: 'Usuario y contraseña son requeridos' }, { status: 400 });
    }

    const usuario = await prisma.usuarioSistema.findFirst({
      where: {
        OR: [{ dni: username }, { correo: username }],
        estado: 'activo',
      },
      include: { rol: true },
    });

    if (!usuario) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 401 });
    }

    const passwordValid = await bcrypt.compare(password, usuario.contrasena);
    if (!passwordValid) {
      return NextResponse.json({ error: 'Contraseña incorrecta' }, { status: 401 });
    }

    const userSafe = {
      id: String(usuario.idUsuario),
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      dni: usuario.dni,
      email: usuario.correo,
      telefono: usuario.telefono || '',
      fechaNacimiento: '',
      area: usuario.rol?.nombreRol || '',
      numeroColegatura: '',
      direccion: '',
      fotoPerfil: usuario.fotoPerfil || '',
      especialidad: usuario.rol?.nombreRol || '',
      rol: usuario.rol?.nombreRol || '',
      estado: usuario.estado,
    };

    await prisma.auditoriaSistema.create({
      data: {
        modulo: 'auth',
        accion: 'login',
        entidad: 'usuario',
        entidadId: String(usuario.idUsuario),
        actorId: String(usuario.idUsuario),
        actorNombre: `${usuario.nombres} ${usuario.apellidos}`.trim(),
        actorRol: usuario.rol?.nombreRol || '',
        detalle: `Ingreso al sistema con usuario ${username}`,
      },
    });

    const jwtToken = signWebToken({
      sub: String(usuario.idUsuario),
      dni: usuario.dni,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      rol: usuario.rol?.nombreRol || '',
      email: usuario.correo,
      fotoPerfil: usuario.fotoPerfil || '',
    });

    return NextResponse.json({
      token: jwtToken,
      userId: String(usuario.idUsuario),
      user: userSafe,
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
