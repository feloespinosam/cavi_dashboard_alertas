const ORANGE = [242, 101, 34]
const PETROL = [35, 55, 66]
const WHITE = [255, 255, 255]
const GRAY = [217, 217, 217]

function mixRgb(from, to, amount) {
  const t = Math.min(1, Math.max(0, amount))
  return from.map((channel, index) =>
    Math.round(channel + (to[index] - channel) * t),
  )
}

function toHex(rgb) {
  return `#${rgb
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`
}

/**
 * Genera tonos únicos derivados exclusivamente de la paleta.
 * El primer segmento (mayor participación) usa el naranja corporativo;
 * el resto alterna petróleo oscuro/claro y grises para maximizar contraste
 * entre segmentos adyacentes.
 */
export function buildDonutPalette(count) {
  if (count <= 0) return []

  const colors = [toHex(ORANGE)]
  const remaining = count - 1
  if (remaining === 0) return colors

  const pairs = Math.ceil(remaining / 2)

  for (let index = 0; index < remaining; index += 1) {
    const pairIndex = Math.floor(index / 2)
    const t = pairs <= 1 ? 0.5 : pairIndex / (pairs - 1)

    if (index % 2 === 0) {
      colors.push(toHex(mixRgb(PETROL, WHITE, 0.05 + t * 0.42)))
    } else {
      colors.push(toHex(mixRgb(GRAY, PETROL, 0.05 + t * 0.3)))
    }
  }

  return colors
}
