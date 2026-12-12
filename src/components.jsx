import { useEffect, useRef } from 'react'
import { glyph } from './catalog.js'
import { graphic } from './svg.js'

export function Glyph({ name, size = 20 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"
    focusable="false" dangerouslySetInnerHTML={{ __html: glyph(name).replaceAll('stroke-width="2"', 'stroke-width="1.65"') }} />
}

export function IconVector({ icon, phase, style, motion, className }) {
  return <svg className={className} viewBox="0 0 48 48" fill="none" stroke={style.primary}
    strokeWidth={style.stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    focusable="false" dangerouslySetInnerHTML={{ __html: graphic(icon, phase, style, motion) }} />
}

export function Range({ value, min = 0, max = 100, step = 1, ...props }) {
  const percent = 100 * (value - min) / (max - min)
  return <input type="range" min={min} max={max} step={step} value={value}
    style={{ '--range-fill': `${percent}%` }} {...props} />
}

export function Dialog({ title, children, onClose, compact = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className={compact ? 'dialog compact-dialog' : 'dialog'} aria-labelledby="dialog-title"
    onCancel={(event) => { event.preventDefault(); onClose() }}>
    <header className="dialog-top">
      <h2 id="dialog-title">{title}</h2>
      <button type="button" className="icon-button close-button" aria-label="Close" onClick={onClose}>
        <Glyph name="x" size={24} />
      </button>
    </header>
    {children}
  </dialog>
}
