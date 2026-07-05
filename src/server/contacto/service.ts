import type { ContactoInput } from './validation';
import { findActiveContacto, upsertActiveContacto } from './repository';

export async function getActiveContactoService() {
  return findActiveContacto();
}

export async function saveActiveContactoService(input: ContactoInput) {
  return upsertActiveContacto(input);
}
