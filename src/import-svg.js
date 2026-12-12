import { ACCENT, PRIMARY, n } from './svg.js'

const TAGS = new Set(['g', 'path', 'line', 'polyline', 'polygon', 'rect', 'circle', 'ellipse'])
const DESCRIPTIVE = new Set(['title', 'desc', 'metadata'])
const NUMERIC = new Set(['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height',
  'opacity', 'fill-opacity', 'stroke-opacity', 'stroke-miterlimit', 'stroke-dashoffset', 'stroke-dasharray'])
const VALUES = {
  'stroke-linecap': ['butt', 'round', 'square'],
  'stroke-linejoin': ['miter', 'round', 'bevel'],
  'fill-rule': ['nonzero', 'evenodd'],
}
const ALLOWED = new Set([...NUMERIC, ...Object.keys(VALUES), 'style', 'fill', 'stroke', 'stroke-width',
  'points', 'd', 'transform'])
const NUMBER = '[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?'
const NUMBER_ONLY = new RegExp(`^${NUMBER}$`)
const PAINT = /^(#[\da-f]{3,8}|[a-z]+|rgba?\([\d. %,]+\))$/i
const PATH = /^[mlhvcsqtaz0-9e+.,\s-]+$/i

function numberList(value) {
  const values = value.trim().split(/[\s,]+/)
  return values.length > 0 && values.every((token) => NUMBER_ONLY.test(token) && Number.isFinite(Number(token)))
}

function simpleTransforms(value) {
  let count = 0
  const rest = value.replace(/(?:matrix|translate|scale|rotate|skewX|skewY)\s*\(([^()]+)\)/g, (operation, args) => {
    if (!numberList(args)) return operation
    count += 1
    return ''
  })
  return count > 0 && /^[\s,]*$/.test(rest)
}

function dimensions(node) {
  const viewBox = node.getAttribute('viewBox')?.trim()
  if (viewBox && numberList(viewBox)) {
    const values = viewBox.split(/[\s,]+/).map(Number)
    if (values.length === 4 && values.every(Number.isFinite) && values[2] > 0 && values[3] > 0) return values
  }
  const width = Number(node.getAttribute('width')?.replace(/px$/i, ''))
  const height = Number(node.getAttribute('height')?.replace(/px$/i, ''))
  if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) return [0, 0, width, height]
  throw new Error('The SVG needs a valid viewBox or width and height.')
}

function paintRoles() {
  let firstColor = ''
  return (value) => {
    const normalized = value.toLowerCase().replaceAll(' ', '')
    if (normalized === 'none' || normalized === 'transparent') return 'none'
    if (normalized === 'currentcolor') return PRIMARY
    if (normalized === 'inherit') return ''
    if (!PAINT.test(value)) throw new Error('Use solid colors for SVG fills and strokes.')
    firstColor ||= normalized
    return firstColor === normalized ? PRIMARY : ACCENT
  }
}

function importedAttribute(name, value, paint) {
  if (name === 'fill' || name === 'stroke') return paint(value)
  if (name === 'stroke-width') {
    const width = value.replace(/px$/i, '')
    if (NUMBER_ONLY.test(width) && Number.isFinite(Number(width)) && Number(width) >= 0) {
      return `__UCI_WIDTH_${n(Number(width) / 1.8)}__`
    }
  } else if (name === 'd' && PATH.test(value)) return value
  else if (name === 'transform' && simpleTransforms(value)) return value
  else if ((name === 'points' || NUMERIC.has(name)) && numberList(value)) return value
  else if (VALUES[name]?.includes(value)) return value
  throw new Error(`The ${name} attribute uses an unsupported format.`)
}

function attributes(node, paint, root = false) {
  const supported = new Map()
  for (const { name, value } of node.attributes) {
    if (ALLOWED.has(name) && name !== 'style' && !(root && ['width', 'height'].includes(name))) {
      supported.set(name, value.trim())
    }
  }
  for (const rule of (node.getAttribute('style') ?? '').split(';')) {
    const [key, value] = rule.split(':', 2).map((text) => text.trim())
    if (ALLOWED.has(key) && key !== 'style' && value) supported.set(key, value)
  }
  const output = []
  for (const [name, value] of supported) {
    const safe = importedAttribute(name, value, paint)
    if (safe) output.push(` ${name}="${safe}"`)
  }
  return output.join('')
}

export function importSvg(fileText) {
  if (fileText.length > 240_000) throw new Error('Choose an SVG up to 240 KB.')
  const doc = new DOMParser().parseFromString(fileText, 'image/svg+xml')
  const root = doc.documentElement
  if (root.localName !== 'svg' || doc.doctype || doc.querySelector('parsererror')) {
    throw new Error('The file does not contain a valid SVG.')
  }
  const paint = paintRoles()
  let shapeCount = 0
  function serialize(node, depth) {
    const tag = node.localName
    if (DESCRIPTIVE.has(tag)) return ''
    if (depth > 24 || !TAGS.has(tag) || node.namespaceURI !== root.namespaceURI) {
      throw new Error(`The SVG contains an unsupported element (${tag}). Convert the artwork to shapes and paths.`)
    }
    const attrs = attributes(node, paint)
    if (tag === 'g') return `<g${attrs}>${Array.from(node.children, (child) => serialize(child, depth + 1)).join('')}</g>`
    shapeCount += 1
    return `<${tag}${attrs}/>`
  }
  const [x, y, width, height] = dimensions(root)
  const scale = 38 / Math.max(width, height)
  if (scale < 0.0001 || scale > 10_000 || Math.abs(x) > 10_000_000 || Math.abs(y) > 10_000_000) {
    throw new Error('Use an SVG with dimensions suitable for an icon.')
  }
  const rootStyle = attributes(root, paint, true)
  const content = Array.from(root.children, (child) => serialize(child, 0)).join('')
  if (!shapeCount) throw new Error('The SVG needs at least one shape or path.')
  return `<g transform="translate(${n(24 - width * scale / 2)} ${n(24 - height * scale / 2)})"><g transform="scale(${Number(scale.toPrecision(6))})"><g transform="translate(${-x} ${-y})" fill="${PRIMARY}" stroke="none" stroke-width="__UCI_WIDTH_0.556__"><g${rootStyle}>${content}</g></g></g></g>`
}
