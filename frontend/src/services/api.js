const DEFAULT_API_URL = 'http://127.0.0.1:8000'
const REQUEST_TIMEOUT_MS = 15000
const HEALTH_TIMEOUT_MS = 8000

const configuredUrl =
  typeof import.meta.env.VITE_API_URL === 'string'
    ? import.meta.env.VITE_API_URL.trim()
    : ''

export function resolveApiBaseUrl(rawUrl, isProd = import.meta.env.PROD) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : ''
  const isLocalOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/i.test(
    trimmed,
  )
  // En producción (Vercel) frontend y API comparten dominio, así que se usan
  // rutas relativas (/api/v1/...) aunque exista VITE_API_URL local en el .env raíz.
  const effectiveUrl = isProd && isLocalOrigin ? '' : trimmed
  const fallbackUrl = isProd ? '' : DEFAULT_API_URL
  return (effectiveUrl || fallbackUrl).replace(/\/+$/, '')
}

export const API_BASE_URL = resolveApiBaseUrl(configuredUrl)

export class ApiError extends Error {
  constructor(message, status = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request(path, { signal, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const controller = new AbortController()
  let timedOut = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const forwardAbort = () => controller.abort()

  if (signal) {
    if (signal.aborted) {
      controller.abort()
    } else {
      signal.addEventListener('abort', forwardAbort, { once: true })
    }
  }

  try {
    let response

    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      })
    } catch (error) {
      if (error?.name === 'AbortError') {
        if (timedOut) {
          throw new ApiError(
            'El servicio tardó demasiado en responder. Intenta nuevamente.',
          )
        }
        throw error
      }
      throw new ApiError(
        'No se pudo conectar con el servicio. Verifica que el backend esté disponible.',
      )
    }

    if (!response.ok) {
      let detail = ''
      try {
        const payload = await response.json()
        if (payload && typeof payload.detail === 'string') {
          detail = payload.detail
        }
      } catch {
        // La respuesta de error no incluye un cuerpo JSON utilizable.
      }

      throw new ApiError(
        detail || `El servicio respondió con un error (HTTP ${response.status}).`,
        response.status,
      )
    }

    try {
      return await response.json()
    } catch (error) {
      if (timedOut) {
        throw new ApiError(
          'El servicio tardó demasiado en responder. Intenta nuevamente.',
        )
      }
      if (error?.name === 'AbortError') throw error
      throw new ApiError(
        'El servicio devolvió una respuesta que no es JSON válido.',
      )
    }
  } finally {
    clearTimeout(timeoutId)
    if (signal) signal.removeEventListener('abort', forwardAbort)
  }
}

export async function fetchAlertasPorEmpleado(signal) {
  const data = await request('/api/v1/alertas-por-empleado', { signal })

  if (!data || typeof data !== 'object') {
    throw new ApiError(
      'La respuesta de alertas por empleado tiene un formato inesperado.',
    )
  }

  return {
    ...data,
    resumen:
      data.resumen && typeof data.resumen === 'object' ? data.resumen : {},
    rango_fechas:
      data.rango_fechas && typeof data.rango_fechas === 'object'
        ? data.rango_fechas
        : {},
    empleados: Array.isArray(data.empleados) ? data.empleados : [],
  }
}

export async function fetchAlertasFueraDeTurno(signal) {
  const data = await request('/api/v1/alertas-fuera-de-turno', { signal })

  if (!data || typeof data !== 'object') {
    throw new ApiError(
      'La respuesta de alertas fuera de turno tiene un formato inesperado.',
    )
  }

  return {
    ...data,
    total: Number.isFinite(Number(data.total)) ? Number(data.total) : 0,
    por_empleado: Array.isArray(data.por_empleado) ? data.por_empleado : [],
    por_asignado: Array.isArray(data.por_asignado) ? data.por_asignado : [],
    detalle: Array.isArray(data.detalle) ? data.detalle : [],
  }
}

export async function fetchHealth(signal) {
  const data = await request('/api/v1/health', {
    signal,
    timeoutMs: HEALTH_TIMEOUT_MS,
  })

  if (!data || typeof data !== 'object') {
    throw new ApiError('Respuesta inesperada del servicio de salud.')
  }

  return data
}
