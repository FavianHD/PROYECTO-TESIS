import { NextRequest } from 'next/server';
import { getContactoController, upsertContactoController } from '@/server/contacto/controller';

export const dynamic = 'force-dynamic';

export async function GET() {
  return getContactoController();
}

export async function PUT(req: NextRequest) {
  return upsertContactoController(req);
}

export async function POST(req: NextRequest) {
  return upsertContactoController(req);
}
