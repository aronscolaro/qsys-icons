import { useMemo, useState } from 'react'
import { CATALOG, INITIAL_ICON_COUNT, normalized } from './catalog.js'
import { PRESETS } from './presets.js'
import { DEFAULT_STYLE } from './svg.js'
import { Glyph, IconVector } from './components.jsx'

const TABS = { av: 'Animated AV', lucide: 'Lucide', custom: 'My Icons' }
const PAGE_SIZE = 12
const formatNumber = new Intl.NumberFormat('en-US')

export function Library({ source, setSource, current, custom, onPick }) {
  const [term, setTerm] = useState('')
  const [page, setPage] = useState(0)
  const collection = source === 'av' ? PRESETS : source === 'lucide' ? CATALOG : custom
  const matches = useMemo(() => {
    const terms = normalized(term).split(/\s+/).filter(Boolean)
    return collection.filter((icon) => {
      const haystack = normalized(`${icon.name} ${icon.query ?? ''}`)
      return terms.every((word) => haystack.includes(word))
    })
  }, [collection, term])
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE))
  const visiblePage = Math.min(page, pages - 1)
  const visible = matches.slice(visiblePage * PAGE_SIZE, (visiblePage + 1) * PAGE_SIZE)
  const total = INITIAL_ICON_COUNT + PRESETS.length + custom.length
  return <aside className="panel library-panel" aria-label="Icon Library">
    <div className="panel-heading">
      <h2>Library</h2>
      <span className="muted library-count">{formatNumber.format(total)} icons</span>
    </div>
    <label className="search-field">
      <Glyph name="search" size={20} />
      <input type="search" placeholder="Search icons" aria-label="Search the current collection" value={term}
        onChange={(event) => { setTerm(event.target.value); setPage(0) }} />
    </label>
    <div className="library-tabs" aria-label="Available collections">
      {Object.entries(TABS).map(([key, label]) => (
        <button key={key} type="button" className={source === key ? 'button active-tab' : 'button'}
          aria-pressed={source === key}
          onClick={() => { setSource(key); setPage(0) }}>{label}</button>
      ))}
    </div>
    {term && <p className="library-results muted">{matches.length} {matches.length === 1 ? 'result' : 'results'}</p>}
    {visible.length > 0 ? <div className="icon-grid">
      {visible.map((icon) => (
        <button type="button" key={icon.id} className="icon-tile" aria-pressed={current.id === icon.id}
          title={icon.name} onClick={() => onPick(icon)}>
          {icon.glyph ? <Glyph name={icon.glyph} size={39} /> : <IconVector icon={icon} phase={icon.phase}
            style={{ ...DEFAULT_STYLE, primary: 'currentColor', accent: 'currentColor' }} />}
          <span>{icon.name}</span>
        </button>
      ))}
    </div> : <p className="empty-state">{source === 'custom' && !term
      ? 'Icons you draw or import appear here.'
      : 'No icons found in this collection.'}</p>}
    {pages > 1 && <nav className="pagination" aria-label="Library pages">
      <button className="button icon-button" type="button" aria-label="Previous page" disabled={visiblePage <= 0}
        onClick={() => setPage(visiblePage - 1)}><Glyph name="chevron-left" /></button>
      <span className="muted">{visiblePage + 1} of {pages}</span>
      <button className="button icon-button" type="button" aria-label="Next page" disabled={visiblePage >= pages - 1}
        onClick={() => setPage(visiblePage + 1)}><Glyph name="chevron-right" /></button>
    </nav>}
  </aside>
}
