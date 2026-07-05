import { Pregnancy, User } from '../models/Pregnancy';

export class PregnancyController {
  static calculateWeeks(dueDate: Date): number {
    const today = new Date();
    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.floor(diffDays / 7);
  }

  static getTips(weeks: number): string[] {
    // Example tips based on weeks
    if (weeks < 12) {
      return ['Descansa mucho', 'Evita ciertos alimentos'];
    } else if (weeks < 24) {
      return ['Haz ejercicio suave', 'Monitorea tu peso'];
    } else {
      return ['Prepara la habitación del bebé', 'Asiste a clases de preparación'];
    }
  }
}