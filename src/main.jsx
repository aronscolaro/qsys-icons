import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Editor } from './Editor.jsx'
import { Library } from './Library.jsx'
import { IntegrationGuide, Properties } from './Properties.jsx'
import { Glyph, IconVector, Range } from './components.jsx'
import { exportIcon } from './downloads.js'
import { importSvg } from './import-svg.js'
import { PRESETS } from './presets.js'
import { loopAlternates } from './qsys.js'
import { DEFAULT_STYLE, newMotion } from './svg.js'
import { usePlayback } from './usePlayback.js'
import './style.css'

const EMPTY_MOTION = newMotion()
const STARTER = PRESETS[0]
const STORAGE_KEY = 'qsys-icon-studio.custom.v1'

function readIcons() {
  try {
    const icons = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(icons) ? icons : []
  } catch {
    return []
  }
}

function Preview({ icon, motion, style, playback, duration, dark, setDark, onEdit, setDemoState, demoState }) {
  const { phase, running } = playback
  const percent = Math.round(phase * 100)
  const canAnimate = icon.source === 'av' || motion.type !== 'none'
  const isCycle = Boolean(icon.cycle) || ['rotate', 'pulse'].includes(motion.type)
  const feedback = running && demoState ? demoState
    : isCycle && running ? (icon.id === 'loading' ? 'Loading…' : 'Running')
      : icon.feedback?.(phase) ?? (canAnimate ? `${percent}%` : 'Static')

  function togglePlayback() {
    setDemoState('')
    if (running) playback.stop()
    else playback.cycle(duration, loopAlternates(icon, motion))
  }

  function trigger(label, action) {
    if (typeof action === 'number') {
      playback.seek(action)
      setDemoState('')
      return
    }
    const target = action === 'up' ? 1 : 0
    setDemoState(label)
    playback.until(target, duration, phase === target ? 1 - target : phase)
  }

  return <section className="panel preview-panel" aria-labelledby="preview-title">
    <div className="preview-heading">
      <div>
        <h2 id="preview-title">{icon.name}</h2>
        <span className="muted preview-subtitle">Icon Preview</span>
      </div>
      <div className="preview-view-tools">
        <div className="segmented" aria-label="Preview background">
          <button type="button" aria-pressed={dark} onClick={() => setDark(true)}>Dark</button>
          <button type="button" aria-pressed={!dark} onClick={() => setDark(false)}>Light</button>
        </div>
        {icon.source !== 'av' && <button type="button" className="guide-link edit-link" onClick={onEdit}>
          <Glyph name="pencil" size={15} /> {icon.source === 'custom' ? 'Edit Icon' : 'Animate a Copy'}
        </button>}
      </div>
    </div>
    <div className={`preview-stage ${dark ? 'dark-stage' : 'light-stage'}`}>
      <IconVector icon={icon} phase={phase} style={style} motion={motion} className="stage-icon" />
      <div className="stage-feedback">
        <span>Simulated feedback</span>
        <strong>{feedback}</strong>
      </div>
    </div>
    <div className="transport">
      <button className="button preview-play" type="button" disabled={!canAnimate}
        onClick={togglePlayback} aria-label={running ? 'Pause Preview' : 'Play Preview'}>
        <Glyph name={running ? 'pause' : 'play'} size={24} />
      </button>
      <div className="position-field">
        <label htmlFor="position">{isCycle ? 'Phase' : 'Position'}</label>
        <Range id="position" value={percent} disabled={!canAnimate}
          onChange={(event) => { setDemoState(''); playback.seek(Number(event.target.value) / 100) }} />
      </div>
      <output htmlFor="position">{percent}%</output>
    </div>
    {icon.actions && <div className="state-actions" aria-label="Preview states"
      style={{ '--action-count': icon.actions.length }}>
      {icon.actions.map(([label, action, glyph]) => (
        <button type="button" className="button state-button" key={label} onClick={() => trigger(label, action)}>
          <Glyph name={glyph} size={20} /> <span>{label}</span>
        </button>
      ))}
    </div>}
  </section>
}

function App() {
  const [source, setSource] = useState('av')
  const [chosen, setChosen] = useState(STARTER)
  const [style, setStyle] = useState(DEFAULT_STYLE)
  const [duration, setDuration] = useState(1200)
  const [mode, setMode] = useState(STARTER.mode)
  const [dark, setDark] = useState(true)
  const [demoState, setDemoState] = useState('')
  const [custom, setCustom] = useState(readIcons)
  const [editor, setEditor] = useState(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const [notification, setNotification] = useState('')
  const upload = useRef(null)
  const playback = usePlayback(STARTER.phase)
  const motion = chosen.motion ?? EMPTY_MOTION
  const ms = Math.min(6000, Math.max(300, Number(duration) || 1200))

  useEffect(() => {
    if (!notification) return
    const timeout = setTimeout(() => setNotification(''), 5200)
    return () => clearTimeout(timeout)
  }, [notification])

  function openIcon(icon) {
    setChosen(icon)
    setMode(icon.mode)
    setDemoState('')
    playback.seek(icon.phase)
    if (icon.auto && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      playback.cycle(ms, false, icon.phase)
    }
  }

  function editIcon(icon) {
    if (icon.source === 'custom') setEditor(icon)
    else setEditor({ name: icon.name.slice(0, 48), art: icon.art, derivedFromLucide: true })
  }

  function saveIcon(icon) {
    const next = custom.some(({ id }) => id === icon.id)
      ? custom.map((item) => item.id === icon.id ? icon : item)
      : [icon, ...custom]
    setCustom(next)
    setSource('custom')
    setEditor(null)
    openIcon(icon)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setNotification('Icon saved to My Icons.')
    } catch {
      setNotification('Icon saved for this session. Download a copy before closing.')
    }
  }

  async function loadSvg(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    try {
      if (file.size > 240_000) throw new Error('Choose an SVG up to 240 KB.')
      const art = importSvg(await file.text())
      const name = file.name.replace(/\.svg$/i, '').slice(0, 48)
      setEditor({ art, name })
    } catch (error) {
      setNotification(error.message)
    }
  }

  async function download(format) {
    try {
      await exportIcon(format, { icon: chosen, style, motion, phase: playback.phase, mode, duration: ms })
      setNotification(`${format.toUpperCase()} export is ready.`)
    } catch (error) {
      setNotification(error.message || 'The download could not be created.')
    }
  }

  return <>
    <header className="app-bar">
      <div className="app-id">
        <span className="product-mark"><Glyph name="sliders-horizontal" size={30} /></span>
        <div>
          <h1>Q-SYS Icons</h1>
          <p>Icon Studio for UCI</p>
        </div>
      </div>
      <div className="header-actions">
        <input type="file" ref={upload} accept=".svg,image/svg+xml" hidden onChange={loadSvg} />
        <button type="button" className="button" onClick={() => upload.current.click()}>
          <Glyph name="upload" /> Import SVG
        </button>
        <button type="button" className="button" onClick={() => setEditor({})}>
          <Glyph name="plus" /> New Icon
        </button>
      </div>
    </header>
    <main className="workbench">
      <Library key={source} source={source} setSource={setSource} current={chosen} onPick={openIcon} custom={custom} />
      <Preview icon={chosen} motion={motion} style={style} playback={playback} duration={ms}
        dark={dark} setDark={setDark} onEdit={() => editIcon(chosen)} demoState={demoState} setDemoState={setDemoState} />
      <Properties style={style} setStyle={setStyle} mode={mode} setMode={setMode} duration={duration}
        setDuration={setDuration} onExport={download} onHelp={() => setGuideOpen(true)} />
    </main>
    {editor && <Editor initial={editor} style={style} duration={ms} onClose={() => setEditor(null)} onSave={saveIcon} />}
    {guideOpen && <IntegrationGuide mode={mode} onClose={() => setGuideOpen(false)} />}
    {notification && <div className="toast" role="status">
      {notification}<button className="icon-button close-button" type="button" aria-label="Dismiss notification"
        onClick={() => setNotification('')}><Glyph name="x" size={16} /></button>
    </div>}
  </>
}

createRoot(document.getElementById('root')).render(<App />)
