import { useRef, useState } from 'react'
import { Dialog, Glyph, Range } from './components.jsx'
import { clip, graphic, n, newMotion } from './svg.js'
import { usePlayback } from './usePlayback.js'

const TOOLS = [
  ['pen', 'Freehand', 'pencil'], ['line', 'Line', 'slash'],
  ['rect', 'Rectangle', 'square'], ['circle', 'Circle', 'circle'],
]
const EFFECTS = [
  ['none', 'None'], ['keyframes', 'Keyframes'], ['rotate', 'Rotate'],
  ['pulse', 'Pulse'], ['slide', 'Slide'],
]
const TRANSFORMS = [
  ['x', 'Horizontal', 'move-horizontal', -14, 14, ''],
  ['y', 'Vertical', 'move-vertical', -14, 14, ''],
  ['angle', 'Rotation', 'rotate-cw', -360, 360, '°'],
  ['scale', 'Scale', 'maximize', 20, 160, '%'],
  ['opacity', 'Opacity', 'droplet', 0, 100, '%'],
]

function pointInCanvas(event) {
  const canvas = event.currentTarget
  const point = canvas.createSVGPoint()
  point.x = event.clientX
  point.y = event.clientY
  const local = point.matrixTransform(canvas.getScreenCTM().inverse())
  return [n(clip(local.x, 2, 46)), n(clip(local.y, 2, 46))]
}

function distance(first, last) {
  return Math.hypot(first[0] - last[0], first[1] - last[1])
}

export function Editor({ initial, style, duration, onClose, onSave }) {
  const [name, setName] = useState(initial?.name ?? 'My Icon')
  const [history, setHistory] = useState([{ art: initial?.art ?? '', shapes: initial?.shapes ?? [] }])
  const [motion, setMotion] = useState(initial?.motion ?? newMotion('keyframes'))
  const [keyframe, setKeyframe] = useState('end')
  const [tool, setTool] = useState('pen')
  const [ink, setInk] = useState('primary')
  const [gesture, setGesture] = useState(null)
  const [preview, setPreview] = useState(false)
  const [error, setError] = useState('')
  const liveGesture = useRef(null)
  const playback = usePlayback(0)
  const artwork = history.at(-1)

  function addState(value) {
    setHistory((previous) => [...previous, value])
    setError('')
  }

  function stopPreview() {
    setPreview(false)
    playback.seek(0)
  }

  function begin(event) {
    if (event.button !== 0 || liveGesture.current) return
    event.preventDefault()
    stopPreview()
    const start = pointInCanvas(event)
    const shape = { kind: tool, role: ink, start, end: start, points: [start] }
    event.currentTarget.setPointerCapture(event.pointerId)
    liveGesture.current = { pointer: event.pointerId, shape }
    setGesture(shape)
  }

  function move(event) {
    const active = liveGesture.current
    if (active?.pointer !== event.pointerId) return
    const end = pointInCanvas(event)
    const { shape } = active
    const points = shape.points
    if (shape.kind === 'pen' && (points.length >= 512 || distance(points.at(-1), end) < 0.28)) return
    const next = { ...shape, end, points: shape.kind === 'pen' ? [...points, end] : points }
    liveGesture.current = { ...active, shape: next }
    setGesture(next)
  }

  function end(event, discard = false) {
    const active = liveGesture.current
    if (active?.pointer !== event.pointerId) return
    const { shape } = active
    const endPoint = pointInCanvas(event)
    const points = shape.points.length < 512 && distance(shape.points.at(-1), endPoint) >= 0.28
      ? [...shape.points, endPoint] : shape.points
    const recorded = shape.kind === 'pen' ? points.length > 1 : distance(shape.start, endPoint) >= 0.25
    if (!discard && recorded) addState({ ...artwork, shapes: [...artwork.shapes, { ...shape, end: endPoint, points }] })
    liveGesture.current = null
    setGesture(null)
  }

  function changeKeyframe(frame) {
    setKeyframe(frame)
    setPreview(true)
    playback.seek(frame === 'start' ? 0 : 1)
  }

  function adjust(property, value) {
    setMotion({ ...motion, [keyframe]: { ...motion[keyframe], [property]: value } })
    setPreview(true)
    playback.seek(keyframe === 'start' ? 0 : 1)
  }

  function play() {
    if (playback.running) return stopPreview()
    setPreview(true)
    const repeat = ['rotate', 'pulse'].includes(motion.type)
    if (repeat) playback.cycle(duration, false, 0)
    else playback.until(1, duration, 0)
  }

  function save(event) {
    event.preventDefault()
    if (!name.trim() || !(artwork.art || artwork.shapes.length)) {
      setError('Give the icon a name and draw or import at least one shape.')
      return
    }
    const mode = motion.type === 'none' ? 'static' : ['rotate', 'pulse'].includes(motion.type) ? 'loop' : 'position'
    onSave({
      ...artwork, name: name.trim(), motion, mode, phase: 0, source: 'custom',
      id: initial?.id ?? `custom:${crypto.randomUUID()}`,
      derivedFromLucide: Boolean(initial?.derivedFromLucide),
    })
  }

  const shapes = gesture ? [...artwork.shapes, gesture] : artwork.shapes
  const hasArt = artwork.art || shapes.length > 0
  const drawing = graphic({ art: artwork.art, shapes }, playback.phase, style, preview ? motion : newMotion())
  return <Dialog title={initial?.id ? 'Edit Icon' : 'New Icon'} onClose={onClose}>
    <form className="editor-form" onSubmit={save}>
      <label className="name-field">Icon name
        <input type="text" value={name} maxLength={48} autoFocus onChange={(event) => setName(event.target.value)} />
      </label>
      <div className="editor-columns">
        <section className="editor-panel">
          <h3>Drawing</h3>
          <div className="drawing-tools" aria-label="Drawing tools">
            {TOOLS.map(([id, label, icon]) => (
              <button type="button" key={id} className="button icon-button" aria-label={label} title={label}
                aria-pressed={tool === id} onClick={() => { setTool(id); stopPreview() }}>
                <Glyph name={icon} />
              </button>
            ))}
            <span className="tool-divider" />
            {['primary', 'accent'].map((role) => (
              <button type="button" key={role} className="ink-dot" style={{ '--ink': style[role] }}
                aria-label={role === 'primary' ? 'Draw in primary color' : 'Draw in accent color'}
                title={role === 'primary' ? 'Draw in primary color' : 'Draw in accent color'}
                aria-pressed={ink === role} onClick={() => setInk(role)} />
            ))}
          </div>
          <div className="drawing-canvas dark-stage">
            {!hasArt && <span className="canvas-hint">Draw here</span>}
            <svg viewBox="0 0 48 48" aria-label="Drawing canvas" fill="none" stroke={style.primary}
              strokeWidth={style.stroke} strokeLinecap="round" strokeLinejoin="round"
              onPointerDown={begin} onPointerMove={move}
              onPointerUp={end} onPointerCancel={(event) => end(event, true)}
              dangerouslySetInnerHTML={{ __html: drawing }} />
          </div>
          <div className="editor-actions">
            <button type="button" className="button" disabled={history.length < 2} onClick={() => {
              setHistory(history.slice(0, -1))
              stopPreview()
            }}><Glyph name="undo-2" size={17} /> Undo</button>
            <button type="button" className="button" disabled={!hasArt} onClick={() => {
              addState({ art: '', shapes: [] })
              stopPreview()
            }}><Glyph name="trash-2" size={17} /> Clear</button>
          </div>
        </section>
        <section className="editor-panel movement-panel">
          <h3>Motion</h3>
          <select aria-label="Motion effect" value={motion.type} onChange={(event) => {
            setMotion({ ...motion, type: event.target.value })
            stopPreview()
          }}>
            {EFFECTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          {motion.type === 'keyframes' && <>
            <div className="segmented keyframe-segments" aria-label="Keyframe">
              <button type="button" aria-pressed={keyframe === 'start'} onClick={() => changeKeyframe('start')}>Start</button>
              <button type="button" aria-pressed={keyframe === 'end'} onClick={() => changeKeyframe('end')}>End</button>
            </div>
            <div className="transform-fields">
              {TRANSFORMS.map(([id, label, icon, min, max, suffix]) => (
                <div className="transform-row" key={id}>
                  <label htmlFor={`transform-${id}`}><Glyph name={icon} size={19} /> {label}</label>
                  <Range id={`transform-${id}`} min={min} max={max} value={motion[keyframe][id]}
                    onChange={(event) => adjust(id, Number(event.target.value))} />
                  <output htmlFor={`transform-${id}`}>{motion[keyframe][id]}{suffix}</output>
                </div>
              ))}
            </div>
          </>}
          <div className="motion-preview">
            <button type="button" className="button" disabled={!hasArt || motion.type === 'none'} onClick={play}>
              <Glyph name={playback.running ? 'square' : 'play'} size={19} /> {playback.running ? 'Stop Preview' : 'Preview Motion'}
            </button>
            <output className="motion-percent">{Math.round(playback.phase * 100)}%</output>
            <progress value={playback.phase} aria-label="Motion preview position" />
          </div>
        </section>
      </div>
      <footer className="dialog-footer">
        {error && <p role="alert">{error}</p>}
        <button type="button" className="button" onClick={onClose}>Cancel</button>
        <button type="submit" className="button primary">Save Icon</button>
      </footer>
    </form>
  </Dialog>
}
