export interface OfficeStatus {
  isOpen: boolean;
  label: string;
  detail: string;
}

/**
 * Calcula en vivo el horario institucional de SEDES Santa Cruz (America/La_Paz):
 * Lunes a viernes, 08:00 a 14:00 (hora oficial de Bolivia, UTC-4 sin horario de verano).
 */
export function getBoliviaOfficeStatus(now = new Date()): OfficeStatus {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/La_Paz',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');

  const isWeekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(weekday);
  const mins = hour * 60 + minute;
  const openMins = 8 * 60;
  const closeMins = 14 * 60;

  if (isWeekday && mins >= openMins && mins < closeMins) {
    return {
      isOpen: true,
      label: 'Abierto ahora',
      detail: 'Ventanilla disponible hasta las 14:00 (hora de Bolivia)',
    };
  }

  if (isWeekday && mins < openMins) {
    return {
      isOpen: false,
      label: 'Cerrado ahora',
      detail: 'Abre hoy a las 08:00 (hora de Bolivia)',
    };
  }

  return {
    isOpen: false,
    label: 'Cerrado ahora',
    detail: 'Atención lunes a viernes, 08:00 a 14:00 (hora de Bolivia)',
  };
}
