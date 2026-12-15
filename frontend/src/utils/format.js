const numberFormatter = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 0,
})

const percentFormatter = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const dateOnlyFormatter = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

function dateTimeFormatter(timeZone) {
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone,
  })
}

// Para fecha_alerta se conservan los dígitos tal cual (hora local Colombia)
// y se formatean en UTC únicamente para evitar desplazamientos de zona.
const alertaLocalFormatter = dateTimeFormatter('UTC')
const bogotaFormatter = dateTimeFormatter('America/Bogota')

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

function daysInMonth(year, month) {
  if (month === 2) return isLeapYear(year) ? 29 : 28
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

function isValidDateParts(year, month, day) {
  if (!Number.isInteger(year) || year < 1 || year > 9999) return false
  if (!Number.isInteger(month) || month < 1 || month > 12) return false
  if (!Number.isInteger(day) || day < 1 || day > daysInMonth(year, month)) {
    return false
  }
  return true
}

function isValidTimeParts(hour, minute, second) {
  return (
    Number.isInteger(hour) &&
    hour >= 0 &&
    hour <= 23 &&
    Number.isInteger(minute) &&
    minute >= 0 &&
    minute <= 59 &&
    Number.isInteger(second) &&
    second >= 0 &&
    second <= 59
  )
}

function buildUtcDate({ year, month, day, hour = 0, minute = 0, second = 0, ms = 0 }) {
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  date.setUTCHours(hour, minute, second, ms)
  return date
}

export function toNumber(value, fallback = 0) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : fallback
}

export function formatNumber(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return '—'
  return numberFormatter.format(numeric)
}

export function formatPercent(value, decimals = 2) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return '—'

  if (decimals === 2) return `${percentFormatter.format(numeric)}\u00A0%`

  const formatter = new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return `${formatter.format(numeric)}\u00A0%`
}

export function formatFechaCorta(value) {
  if (typeof value !== 'string') return '—'
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})(?=$|[T\s])/)
  if (!match) return '—'

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (!isValidDateParts(year, month, day)) return '—'

  // Si viene con hora, se valida también para no aceptar fechas basura.
  const timeMatch = value.match(
    /^\d{4}-\d{2}-\d{2}[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?$/,
  )
  if (match[0].length < value.length && !timeMatch) return '—'
  if (timeMatch) {
    const hour = Number(timeMatch[1])
    const minute = Number(timeMatch[2])
    const second = Number(timeMatch[3] ?? '0')
    if (!isValidTimeParts(hour, minute, second)) return '—'
  }

  const date = buildUtcDate({ year, month, day })
  return dateOnlyFormatter.format(date)
}

export function formatRangoFechas(rango) {
  const desde = formatFechaCorta(rango?.desde)
  const hasta = formatFechaCorta(rango?.hasta)

  if (desde === '—' && hasta === '—') return 'Sin rango disponible'
  if (desde === '—') return hasta
  if (hasta === '—' || desde === hasta) return desde
  return `${desde} – ${hasta}`
}

/**
 * fecha_alerta llega como timestamp local sin zona (hora Colombia).
 * Se parsea manualmente para no restarle horas al mostrarla.
 */
export function formatFechaAlerta(value) {
  if (typeof value !== 'string') return '—'
  const match = value.match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?$/,
  )
  if (!match) return '—'

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const second = Number(match[6] ?? '0')
  if (!isValidDateParts(year, month, day)) return '—'
  if (!isValidTimeParts(hour, minute, second)) return '—'

  const date = buildUtcDate({ year, month, day, hour, minute, second })
  return alertaLocalFormatter.format(date)
}

/** Timestamps UTC ISO (generado_en, fecha_atencion) en hora Colombia. */
export function formatFechaHoraColombia(value) {
  if (typeof value !== 'string' || value.trim() === '') return '—'
  const match = value
    .trim()
    .match(
      /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:?\d{2})?$/,
    )
  if (!match) return '—'

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const second = Number(match[6] ?? '0')
  const fraction = match[7] ?? ''
  const ms = Number(`${fraction}000`.slice(0, 3))
  if (!isValidDateParts(year, month, day)) return '—'
  if (!isValidTimeParts(hour, minute, second)) return '—'

  let offsetMinutes = 0
  const zone = match[8]
  if (zone && zone !== 'Z') {
    const sign = zone.startsWith('-') ? -1 : 1
    const digits = zone.slice(1).replace(':', '')
    const offsetHours = Number(digits.slice(0, 2))
    const offsetMins = Number(digits.slice(2, 4))
    if (offsetHours > 23 || offsetMins > 59) return '—'
    offsetMinutes = sign * (offsetHours * 60 + offsetMins)
  }

  const date = buildUtcDate({
    year,
    month,
    day,
    hour,
    minute,
    second,
    ms,
  })
  if (offsetMinutes !== 0) {
    date.setTime(date.getTime() - offsetMinutes * 60_000)
  }
  return bogotaFormatter.format(date)
}
