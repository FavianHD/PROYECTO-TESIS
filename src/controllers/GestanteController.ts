import { Gestante, GestanteFilters, Control, FactorRiesgo, Observacion } from '@/models/Gestante';
import { getDisplayName, getSession } from '@/lib/session';

export class GestanteController {
  /** Maps a raw API response object to a typed Gestante. */
  private static mapGestante(g: Record<string, any>): Gestante {
    return {
      id: g.id,
      dni: g.dni,
      nombres: g.nombres,
      apellidos: g.apellidos,
      fechaNacimiento: g.fechaNacimiento || '',
      edad: g.edad,
      fechaUltimaMenstruacion: g.fechaUltimaMenstruacion || '',
      semanasGestacion: g.semanasGestacion,
      nivelRiesgo: g.nivelRiesgo,
      estadoControles: g.estadoControles,
      proximaCita: g.proximaCita || '',
      telefono: g.telefono || '',
      email: g.email || '',
      direccion: g.direccion || '',
      fechaRegistro: g.fechaRegistro,
      fpp: g.fpp || '',
      fotoPerfil: g.fotoPerfil || '',
      diagnosticos: (g.diagnosticos || []).map((d: Record<string, any>) => d.nombre),
    };
  }

  static async fetchGestantes(filters?: Partial<GestanteFilters>): Promise<Gestante[]> {
    const params = new URLSearchParams();
    if (filters?.search) params.set('search', filters.search);
    if (filters?.nivelRiesgo) params.set('nivelRiesgo', filters.nivelRiesgo);

    const response = await fetch(`/api/gestantes?${params.toString()}`);
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudieron cargar las gestantes');
    }

    return (payload.data ?? payload).map((g: Record<string, any>) => this.mapGestante(g));
  }

  static async createGestanteApi(data: Partial<Gestante>): Promise<Gestante> {
    const response = await fetch('/api/gestantes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudo crear la gestante');
    }

    return this.mapGestante(payload);
  }

  static async updateGestanteApi(id: string, data: Partial<Gestante>): Promise<Gestante> {
    const response = await fetch(`/api/gestantes/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudo actualizar la gestante');
    }

    return this.mapGestante(payload);
  }

  static async deleteGestanteApi(id: string): Promise<void> {
    const response = await fetch(`/api/gestantes/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const payload = await response.json();
      throw new Error(payload?.error || 'No se pudo eliminar la gestante');
    }
  }

  static async fetchGestanteById(id: string): Promise<{
    gestante: Gestante;
    controles: Control[];
    factores: FactorRiesgo[];
    observaciones: Observacion[];
  }> {
    const response = await fetch(`/api/gestantes/${id}`);
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudo cargar la gestante');
    }

    return {
      gestante: this.mapGestante(payload),
      controles: (payload.controles || []).map((c: any) => ({
        id: c.id,
        fecha: c.fecha,
        tipo: c.tipo,
        trimestre: c.trimestre,
        estado: c.estado,
        descripcion: c.descripcion,
        resultados: c.resultados || '',
      })),
      factores: (payload.factoresRiesgo || []).map((f: any) => ({
        id: f.id,
        nombre: f.nombre,
        tipo: f.tipo,
      })),
      observaciones: (payload.observaciones || []).map((o: any) => ({
        id: o.id,
        fecha: o.fecha,
        contenido: o.contenido,
        autor: o.autor,
      })),
    };
  }

  static async addObservacionApi(gestanteId: string, contenido: string): Promise<Observacion> {
    const response = await fetch(`/api/gestantes/${gestanteId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ observacionesAppend: [{
        fecha: new Date().toISOString().slice(0, 10),
        contenido,
        autor: getDisplayName(getSession()) || 'Personal de Salud',
      }] }),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || 'No se pudo guardar la observación');
    }

    const observaciones = payload.observaciones || [];
    const obs = observaciones[observaciones.length - 1];
    return {
      id: obs?.id || String(Date.now()),
      fecha: obs?.fecha || new Date().toISOString().slice(0, 10),
      contenido: obs?.contenido || contenido,
      autor: obs?.autor || getDisplayName(getSession()) || 'Personal de Salud',
    };
  }

  static async registrarAtencionApi(gestanteId: string, data: Partial<Control>): Promise<void> {
    const response = await fetch(`/api/gestantes/${gestanteId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ controlesAppend: [{
        fecha: data.fecha,
        tipo: data.tipo,
        trimestre: data.trimestre || '-',
        estado: 'Programado',
        descripcion: data.descripcion,
        resultados: data.resultados || '',
      }] }),
    });

    if (!response.ok) {
      const payload = await response.json();
      throw new Error(payload?.error || 'No se pudo registrar la atención');
    }
  }

  static getGestantes(): Gestante[] {
    return [
      {
        id: '1',
        dni: '78945612',
        nombres: 'Maria',
        apellidos: 'Quispe Flores',
        fechaNacimiento: '1996-05-10',
        edad: 28,
        semanasGestacion: 24,
        nivelRiesgo: 'Medio',
        estadoControles: 'Al día',
        proximaCita: '25/08/2024',
        telefono: '987654321',
        email: 'maria@example.com',
        direccion: 'Jr. Los Girasoles 456',
        fechaRegistro: '2024-05-15',
        fpp: '25/08/2024',
        fotoPerfil: '/avatar-maria.jpg',
        diagnosticos: ['Anemia Leve', 'Presión Arterial Elevada'],
      },
      {
        id: '2',
        dni: '45612378',
        nombres: 'Juana',
        apellidos: 'Perez Rojas',
        fechaNacimiento: '1999-02-14',
        edad: 25,
        semanasGestacion: 12,
        nivelRiesgo: 'Bajo',
        estadoControles: 'Pendiente',
        proximaCita: '15/08/2024',
        telefono: '987654322',
        email: 'juana@example.com',
        direccion: 'Calle Principal 123',
        fechaRegistro: '2024-06-20',
        fpp: '15/08/2024',
        fotoPerfil: '/avatar-juana.jpg',
        diagnosticos: [],
      },
      {
        id: '3',
        dni: '12378945',
        nombres: 'Ana',
        apellidos: 'Garcia Lopez',
        fechaNacimiento: '1994-08-21',
        edad: 30,
        semanasGestacion: 35,
        nivelRiesgo: 'Alto',
        estadoControles: 'Al día',
        proximaCita: '10/08/2024',
        telefono: '987654323',
        email: 'ana@example.com',
        direccion: 'Av. Central 789',
        fechaRegistro: '2024-03-10',
        fpp: '10/08/2024',
        fotoPerfil: '/avatar-ana.jpg',
        diagnosticos: ['Antecedente de Preeclampsia', 'Recuento Bajo de Plaquetas'],
      },
    ];
  }

  static getGestantelById(id: string): Gestante | undefined {
    return this.getGestantes().find(g => g.id === id);
  }

  static filterGestantes(gestantes: Gestante[], filters: GestanteFilters): Gestante[] {
    return gestantes.filter(g => {
      const matchesSearch =
        g.nombres.toLowerCase().includes(filters.search.toLowerCase()) ||
        g.apellidos.toLowerCase().includes(filters.search.toLowerCase()) ||
        g.dni.includes(filters.search);

      const matchesWeeks =
        filters.semanasGestacion === '' ||
        (filters.semanasGestacion === 'prematuro' && g.semanasGestacion < 37) ||
        (filters.semanasGestacion === 'termino' && g.semanasGestacion >= 37 && g.semanasGestacion <= 40) ||
        (filters.semanasGestacion === 'postermino' && g.semanasGestacion > 40);

      const matchesRisk =
        filters.nivelRiesgo === '' || g.nivelRiesgo === filters.nivelRiesgo;

      return matchesSearch && matchesWeeks && matchesRisk;
    });
  }

  static createGestante(data: Partial<Gestante>): Gestante {
    const id = String(Math.max(...this.getGestantes().map(g => parseInt(g.id))) + 1);
    return {
      id,
      dni: data.dni || '',
      nombres: data.nombres || '',
      apellidos: data.apellidos || '',
      fechaNacimiento: data.fechaNacimiento || '',
      edad: data.edad || 0,
      semanasGestacion: data.semanasGestacion || 0,
      nivelRiesgo: data.nivelRiesgo || 'Bajo',
      estadoControles: data.estadoControles || 'Pendiente',
      proximaCita: data.proximaCita || '',
      telefono: data.telefono || '',
      email: data.email || '',
      direccion: data.direccion || '',
      fechaRegistro: new Date().toISOString(),
    };
  }

  static updateGestante(id: string, data: Partial<Gestante>): Gestante | null {
    // Simulación - en producción actualizar en BD
    return this.getGestantelById(id) || null;
  }

  static deleteGestante(id: string): boolean {
    // Simulación - en producción eliminar de BD
    return true;
  }

  static getControles(gestanteId: string): Control[] {
    return [
      {
        id: '1',
        fecha: '28 Junio, 2024',
        tipo: 'Control 3er Trimestre',
        trimestre: '3er',
        estado: 'Programado',
        descripcion: 'Ecografía y análisis de sangre.',
        resultados: 'Pendiente',
      },
      {
        id: '2',
        fecha: '15 Mayo, 2024',
        tipo: 'Control 2do Trimestre',
        trimestre: '2do',
        estado: 'Completado',
        descripcion: 'Revisión general, presión arterial normal.',
        resultados: 'Normal',
      },
      {
        id: '3',
        fecha: '02 Marzo, 2024',
        tipo: 'Control 1er Trimestre',
        trimestre: '1er',
        estado: 'Completado',
        descripcion: 'Confirmación de embarazo y análisis iniciales.',
        resultados: 'Normal',
      },
    ];
  }

  static getFactoresRiesgo(gestanteId: string): FactorRiesgo[] {
    return [
      { id: '1', nombre: 'Antecedente de Preeclampsia', tipo: 'error' },
      { id: '2', nombre: 'Anemia Leve (Detectada 15/05)', tipo: 'info' },
      { id: '3', nombre: 'Presión arterial límite', tipo: 'warning' },
    ];
  }

  static getObservaciones(gestanteId: string): Observacion[] {
    return [
      {
        id: '1',
        fecha: '05 Marzo, 2024',
        contenido: 'Gestante refiere mareos leves en las mañanas. Se recomendó aumentar ingesta de líquidos.',
        autor: 'Dr. Alejandro Vargas',
      },
      {
        id: '2',
        fecha: '20 Febrero, 2024',
        contenido: 'Presión arterial elevada en control. Se derivó para seguimiento con especialista.',
        autor: 'Dr. Alejandro Vargas',
      },
    ];
  }

  static addObservacion(gestanteId: string, contenido: string): { success: boolean; message: string } {
    if (!contenido.trim()) {
      return { success: false, message: 'La observación no puede estar vacía' };
    }
    return { success: true, message: 'Observación agregada correctamente' };
  }

  static registrarAtencion(gestanteId: string, data: Partial<Control>): { success: boolean; message: string } {
    if (!data.tipo || !data.fecha || !data.descripcion) {
      return { success: false, message: 'Complete todos los campos requeridos' };
    }
    return { success: true, message: 'Atención registrada correctamente' };
  }
}
