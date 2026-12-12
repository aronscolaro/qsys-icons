import license from '../LUCIDE-LICENSE.txt?raw'
import { normalized } from './catalog.js'
import { buildQsysLua } from './qsys.js'
import { fullSvg } from './svg.js'

function save(file, data, mime) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = file
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 15_000)
}

async function png(svg, size) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    canvas.getContext('2d').drawImage(image, 0, 0, size, size)
    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('The browser could not save the PNG.')), 'image/png')
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function exportIcon(format, options) {
  const { icon, phase, style, motion } = options
  const file = normalized(icon.name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'icon'
  const notice = icon.source === 'lucide' || icon.derivedFromLucide ? license : ''
  if (format === 'lua') {
    save(`${file}-qs.lua`, buildQsysLua({ ...options, license: notice }), 'text/plain;charset=utf-8')
    return
  }
  const svg = fullSvg(icon, phase, style, motion, notice)
  if (format === 'svg') save(`${file}.svg`, svg, 'image/svg+xml')
  if (format === 'png') save(`${file}.png`, await png(svg, style.size))
}
