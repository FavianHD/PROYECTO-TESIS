/**
 * Protocolo clínico de suplementos prenatales.
 * Fuente única de verdad compartida entre web y API móvil.
 *
 * Trimestres:  primer  → meses 1–3  (semanas  1–13)
 *              segundo → meses 4–6  (semanas 14–27)
 *              tercer  → meses 7–9  (semanas 28–40)
 *
 * IDs WEB → IDs MÓVIL:
 *   acido-folico     ↔ acido-folico
 *   hierro           ↔ sulfato-ferroso
 *   calcio-semana-20 ↔ calcio  (segundo trimestre)
 *   calcio           ↔ calcio  (tercer trimestre)
 *   (nuevo móvil)    ↔ vitamina-c
 */

export type TrimesterKey = 'primer' | 'segundo' | 'tercer';

export type Toma = {
  tomaNum: number;
  horario: string;    // e.g. "Después del desayuno"
  hora: string;       // e.g. "7:00 am"
  intervalo: string;  // e.g. "cada 8h"
  nota?: string;      // e.g. "Junto al Ácido Fólico"
};

export type Suplemento = {
  id: string;           // mobile ID
  webId: string;        // web supplementsChecked key
  nombre: string;
  dosis: string;        // "300mg"
  presentacion: string; // "1 tableta por toma"
  frecuenciaDia: number;
  intervaloHoras: number;
  tomas: Toma[];
};

export type TrimestreProtocolo = {
  key: TrimesterKey;
  meses: number[];   // months covered [1,2,3] / [4,5,6] / [7,8,9]
  suplementos: Suplemento[];
  advertencias: string[];
};

/** Protocolo clínico estándar (MINSA prenatal) */
export const PROTOCOLO: TrimestreProtocolo[] = [
  {
    key: 'primer',
    meses: [1, 2, 3],
    suplementos: [
      {
        id: 'acido-folico',
        webId: 'acido-folico',
        nombre: 'Ácido Fólico',
        dosis: '0.5mg',
        presentacion: '1 tableta por toma',
        frecuenciaDia: 1,
        intervaloHoras: 24,
        tomas: [
          { tomaNum: 1, horario: 'Después del desayuno', hora: '7:00 am', intervalo: '1 vez/día' },
        ],
      },
    ],
    advertencias: [],
  },
  {
    key: 'segundo',
    meses: [4, 5, 6],
    suplementos: [
      {
        id: 'sulfato-ferroso',
        webId: 'hierro',
        nombre: 'Sulfato Ferroso',
        dosis: '300mg',
        presentacion: '1 tableta por toma',
        frecuenciaDia: 3,
        intervaloHoras: 8,
        tomas: [
          { tomaNum: 1, horario: 'Después del desayuno',  hora: '7:00 am',  intervalo: 'cada 8h' },
          { tomaNum: 2, horario: 'Después del almuerzo',  hora: '3:30 pm',  intervalo: 'cada 8h' },
          { tomaNum: 3, horario: 'Después de la cena',    hora: '11:00 pm', intervalo: 'cada 8h' },
        ],
      },
      {
        id: 'calcio',
        webId: 'calcio-semana-20',
        nombre: 'Calcio',
        dosis: '500mg',
        presentacion: '1 tableta por toma',
        frecuenciaDia: 2,
        intervaloHoras: 12,
        tomas: [
          { tomaNum: 1, horario: 'Después del almuerzo', hora: '1:00 pm',  intervalo: 'cada 12h' },
          { tomaNum: 2, horario: 'Después de la cena',   hora: '1:00 am',  intervalo: 'cada 12h' },
        ],
      },
      {
        id: 'acido-folico',
        webId: 'acido-folico',
        nombre: 'Ácido Fólico',
        dosis: '0.5mg',
        presentacion: '1 tableta por toma',
        frecuenciaDia: 1,
        intervaloHoras: 24,
        tomas: [
          { tomaNum: 1, horario: 'Después del desayuno', hora: '7:00 am', intervalo: '1 vez/día' },
        ],
      },
      {
        id: 'vitamina-c',
        webId: 'vitamina-c',
        nombre: 'Vitamina C',
        dosis: '500mg',
        presentacion: '1 tableta por toma',
        frecuenciaDia: 1,
        intervaloHoras: 24,
        tomas: [
          { tomaNum: 1, horario: 'Después del desayuno', hora: '7:00 am', intervalo: '1 vez/día', nota: 'Junto al Ácido Fólico' },
        ],
      },
    ],
    advertencias: [
      'No tomes Sulfato Ferroso y Calcio en la misma toma. Deja al menos 2 horas de diferencia entre ambos. Tómalos siempre con alimentos para evitar molestias gástricas.',
    ],
  },
  {
    key: 'tercer',
    meses: [7, 8, 9],
    suplementos: [
      {
        id: 'sulfato-ferroso',
        webId: 'hierro',
        nombre: 'Sulfato Ferroso',
        dosis: '300mg',
        presentacion: '1 tableta por toma',
        frecuenciaDia: 3,
        intervaloHoras: 8,
        tomas: [
          { tomaNum: 1, horario: 'Después del desayuno',  hora: '7:00 am',  intervalo: 'cada 8h' },
          { tomaNum: 2, horario: 'Después del almuerzo',  hora: '3:30 pm',  intervalo: 'cada 8h' },
          { tomaNum: 3, horario: 'Después de la cena',    hora: '11:00 pm', intervalo: 'cada 8h' },
        ],
      },
      {
        id: 'calcio',
        webId: 'calcio',
        nombre: 'Calcio',
        dosis: '500mg',
        presentacion: '1 tableta por toma',
        frecuenciaDia: 2,
        intervaloHoras: 12,
        tomas: [
          { tomaNum: 1, horario: 'Después del almuerzo', hora: '1:00 pm',  intervalo: 'cada 12h' },
          { tomaNum: 2, horario: 'Después de la cena',   hora: '1:00 am',  intervalo: 'cada 12h' },
        ],
      },
      {
        id: 'acido-folico',
        webId: 'acido-folico',
        nombre: 'Ácido Fólico',
        dosis: '0.5mg',
        presentacion: '1 tableta por toma',
        frecuenciaDia: 1,
        intervaloHoras: 24,
        tomas: [
          { tomaNum: 1, horario: 'Después del desayuno', hora: '7:00 am', intervalo: '1 vez/día' },
        ],
      },
      {
        id: 'vitamina-c',
        webId: 'vitamina-c',
        nombre: 'Vitamina C',
        dosis: '500mg',
        presentacion: '1 tableta por toma',
        frecuenciaDia: 1,
        intervaloHoras: 24,
        tomas: [
          { tomaNum: 1, horario: 'Después del desayuno', hora: '7:00 am', intervalo: '1 vez/día', nota: 'Junto al Ácido Fólico' },
        ],
      },
    ],
    advertencias: [
      'No tomes Sulfato Ferroso y Calcio en la misma toma. Deja al menos 2 horas de diferencia entre ambos. Tómalos siempre con alimentos para evitar molestias gástricas.',
    ],
  },
];

/** Devuelve el trimestre al que pertenece un mes (1-9) */
export function trimestrePorMes(mes: number): TrimestreProtocolo | undefined {
  return PROTOCOLO.find((t) => t.meses.includes(mes));
}

/** Devuelve el trimestre al que pertenece una semana de gestación */
export function trimestrePorSemana(semanas: number): TrimestreProtocolo {
  if (semanas <= 13) return PROTOCOLO[0];
  if (semanas <= 27) return PROTOCOLO[1];
  return PROTOCOLO[2];
}

// ── Tipos del JSON almacenado en suplemento_seguimiento.data ─────────────────

export type MesAdherencia = {
  /** { "sulfato-ferroso": true, "calcio": false, ... } */
  adherencia: Record<string, boolean>;
  /** Fecha de última actualización desde el móvil */
  actualizadoEn?: string;
};

export type SeguimientoData = {
  // Datos del panel web (trimestrales)
  primer:  TrimestreWebData;
  segundo: TrimestreWebData;
  tercer:  TrimestreWebData;
  // Datos del panel móvil (mensuales) — clave = "1".."9"
  meses?: Record<string, MesAdherencia>;
};

export type TrimestreWebData = {
  cumplimiento: boolean;
  weeks: number[];
  supplementsChecked: Record<string, boolean>;
  extras: string[];
};

// ── Helpers de sincronización ─────────────────────────────────────────────────

/**
 * Sincroniza los datos MENSUALES (móvil) hacia los datos TRIMESTRALES (web).
 * Regla: si AL MENOS UN mes del trimestre tiene el suplemento marcado → checked = true.
 * Si TODOS los suplementos del trimestre tienen al menos un mes marcado → cumplimiento = true.
 */
export function sincronizarMesesHaciaTrimestrales(data: SeguimientoData): SeguimientoData {
  const meses = data.meses ?? {};

  for (const trimestre of PROTOCOLO) {
    const webData = data[trimestre.key];

    for (const sup of trimestre.suplementos) {
      const marcadoEnAlgunMes = trimestre.meses.some((mes) => {
        const mesData = meses[String(mes)];
        return mesData?.adherencia?.[sup.id] === true;
      });
      webData.supplementsChecked[sup.webId] = marcadoEnAlgunMes;
    }

    // cumplimiento = todos los suplementos del trimestre marcados en al menos un mes
    webData.cumplimiento = trimestre.suplementos.every(
      (sup) => webData.supplementsChecked[sup.webId] === true,
    );
  }

  return data;
}

/**
 * Sincroniza los datos TRIMESTRALES (web) hacia los datos MENSUALES (móvil).
 * Regla: si el suplemento está checked en el trimestre → marcar TODOS sus meses.
 * Solo rellena meses que no existen aún (no sobreescribe el móvil).
 */
export function sincronizarTrimestralesHaciaMeses(data: SeguimientoData): SeguimientoData {
  const meses: Record<string, MesAdherencia> = data.meses ?? {};

  for (const trimestre of PROTOCOLO) {
    const webData = data[trimestre.key];

    for (const mes of trimestre.meses) {
      const key = String(mes);
      if (!meses[key]) {
        meses[key] = { adherencia: {} };
      }
      for (const sup of trimestre.suplementos) {
        // Solo setear si el móvil aún no tiene dato para ese suplemento en ese mes
        if (meses[key].adherencia[sup.id] === undefined) {
          meses[key].adherencia[sup.id] = webData.supplementsChecked[sup.webId] ?? false;
        }
      }
    }
  }

  data.meses = meses;
  return data;
}
