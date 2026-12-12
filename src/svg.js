export const PRIMARY = '__UCI_PRIMARY__'
export const ACCENT = '__UCI_ACCENT__'
export const DEFAULT_STYLE = { primary: '#B7A6FF', accent: '#FFCE75', stroke: 1.8, size: 128 }
export const IDENTITY = { x: 0, y: 0, angle: 0, scale: 100, opacity: 100 }

export const clip = (number, low = 0, high = 1) => Math.max(low, Math.min(high, number))
export const n = (number) => Number(number.toFixed(3))
export const interpolate = (start, end, time) => start + (end - start) * time

export function newMotion(type = 'none') {
  return { type, start: { ...IDENTITY }, end: { ...IDENTITY, x: 6, angle: 20, scale: 90 } }
}

export function movingArtwork(content, motion, phase) {
  const pose = { ...IDENTITY }
  switch (motion.type) {
    case 'rotate':
      pose.angle = 360 * phase
      break
    case 'pulse': {
      const wave = (1 - Math.cos(phase * 2 * Math.PI)) / 2
      pose.scale = 75 + 25 * wave
      pose.opacity = 62 + 38 * wave
      break
    }
    case 'slide':
      pose.y = -6 + 12 * phase
      break
    case 'keyframes':
      for (const property of Object.keys(IDENTITY)) {
        pose[property] = interpolate(motion.start[property], motion.end[property], phase)
      }
      break
    default:
      return content
  }
  // Keep transform operations separate for renderers with limited SVG support.
  return `<g opacity="${n(pose.opacity / 100)}"><g transform="translate(${n(24 + pose.x)} ${n(24 + pose.y)})"><g transform="rotate(${n(pose.angle)})"><g transform="scale(${n(pose.scale / 100)})"><g transform="translate(-24 -24)">${content}</g></g></g></g></g>`
}

export function drawShape(shape) {
  const { kind, role, start, end, points } = shape
  const paint = role === 'accent' ? ACCENT : PRIMARY
  const stroke = `fill="none" stroke="${paint}"`
  if (kind === 'pen') {
    const path = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x} ${y}`).join(' ')
    return `<path d="${path}" ${stroke}/>`
  }
  if (kind === 'line') {
    return `<line x1="${start[0]}" y1="${start[1]}" x2="${end[0]}" y2="${end[1]}" ${stroke}/>`
  }
  if (kind === 'rect') {
    return `<rect x="${Math.min(start[0], end[0])}" y="${Math.min(start[1], end[1])}" width="${n(Math.abs(end[0] - start[0]))}" height="${n(Math.abs(end[1] - start[1]))}" rx="0.7" ${stroke}/>`
  }
  return `<circle cx="${start[0]}" cy="${start[1]}" r="${n(Math.hypot(end[0] - start[0], end[1] - start[1]))}" ${stroke}/>`
}

export function graphic(icon, phase, style, motion = newMotion()) {
  const base = icon.draw ? icon.draw(clip(phase)) : icon.art + (icon.shapes ?? []).map(drawShape).join('')
  const content = movingArtwork(base, motion, clip(phase))
  return content
    .replaceAll(PRIMARY, style.primary)
    .replaceAll(ACCENT, style.accent)
    .replace(/__UCI_WIDTH_([.\d]+)__/g, (_, factor) => String(n(style.stroke * Number(factor))))
}

export function fullSvg(icon, phase, style, motion, license = '') {
  const comment = license ? `<!--\n${license.trim().replaceAll('--', '—')}\n-->\n` : ''
  return `${comment}<svg xmlns="http://www.w3.org/2000/svg" width="${style.size}" height="${style.size}" viewBox="0 0 48 48" fill="none" stroke="${style.primary}" stroke-width="${style.stroke}" stroke-linecap="round" stroke-linejoin="round">${graphic(icon, phase, style, motion)}</svg>`
}
