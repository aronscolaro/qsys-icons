import lucide from '@iconify-json/lucide/icons.json'
import { PRIMARY } from './svg.js'

const PT = {
  'arrow-down': 'Seta para baixo', 'arrow-up': 'Seta para cima', 'audio-lines': 'Sinal de áudio',
  'blinds': 'Persiana', 'camera': 'Câmera', 'camera-off': 'Câmera desligada', 'cast': 'Transmitir',
  'circle-alert': 'Atenção', 'circle-help': 'Ajuda', 'door-closed': 'Porta fechada', 'door-open': 'Porta aberta',
  'fan': 'Ventilador', 'headphones': 'Fones de ouvido', 'house': 'Início', 'lamp': 'Luminária',
  'lightbulb': 'Lâmpada', 'lightbulb-off': 'Luz apagada', 'loader-circle': 'Carregamento',
  'lock': 'Trancado', 'lock-open': 'Destrancado', 'mic': 'Microfone', 'mic-off': 'Microfone mudo',
  'monitor': 'Monitor', 'monitor-off': 'Monitor desligado', 'music': 'Música', 'network': 'Rede Ethernet',
  'pause': 'Pausar', 'play': 'Reproduzir', 'plug': 'Tomada', 'power': 'Energia', 'presentation': 'Apresentação',
  'projector': 'Projetor', 'radio': 'Rádio', 'settings': 'Configurações', 'snowflake': 'Ar condicionado',
  'speaker': 'Caixa de som', 'sun': 'Sol', 'thermometer': 'Temperatura', 'tv': 'Televisão',
  'video': 'Vídeo', 'video-off': 'Vídeo desligado', 'volume-1': 'Volume baixo',
  'volume-2': 'Volume alto', 'volume-x': 'Volume mudo', 'wifi': 'Wi-Fi', 'wifi-off': 'Sem Wi-Fi', 'zap': 'Eletricidade',
}
const FEATURED = ['mic', 'mic-off', 'lightbulb', 'blinds', 'projector', 'presentation', 'volume-2',
  'monitor', 'camera', 'network', 'fan', 'power']
const aliases = {}
for (const [name, alias] of Object.entries(lucide.aliases ?? {})) {
  if (!alias.rotate && !alias.hFlip && !alias.vFlip) (aliases[alias.parent] ??= []).push(name)
}

export function glyph(name) {
  return lucide.icons[name]?.body ?? lucide.icons[lucide.aliases?.[name]?.parent]?.body ?? ''
}

function catalogEntry(id) {
  const icon = lucide.icons[id]
  const width = icon.width ?? lucide.width ?? 24
  const height = icon.height ?? lucide.height ?? 24
  const scale = 36 / Math.max(width, height)
  const x = (48 - width * scale) / 2
  const y = (48 - height * scale) / 2
  const body = icon.body.replaceAll('currentColor', PRIMARY).replaceAll('stroke-width="2"', `stroke-width="__UCI_WIDTH_${(1 / scale).toFixed(3)}__"`)
  const name = id.replaceAll('-', ' ').replace(/^./, (letter) => letter.toUpperCase())
  return {
    id: `lucide:${id}`, name, source: 'lucide', phase: 0, mode: 'static',
    query: [id, PT[id], ...(aliases[id] ?? [])].filter(Boolean).join(' '),
    art: `<g transform="translate(${x} ${y})"><g transform="scale(${scale})">${body}</g></g>`,
  }
}

export const CATALOG = [...new Set([...FEATURED, ...Object.keys(lucide.icons)])].filter((id) => lucide.icons[id]).map(catalogEntry)
export const INITIAL_ICON_COUNT = CATALOG.length

export function normalized(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[-_]+/g, ' ').trim()
}
