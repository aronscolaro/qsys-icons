import { useState } from 'react'
import { MODES } from './qsys.js'
import { Dialog, Glyph, Range } from './components.jsx'

function ColorField({ label, value, onChange }) {
  const [draft, setDraft] = useState(value)
  function apply(next) {
    setDraft(next.toUpperCase())
    if (/^#?[0-9a-f]{6}$/i.test(next)) onChange(`#${next.replace('#', '').toUpperCase()}`)
  }
  return <div className="property-row color-row">
    <label htmlFor={`color-${label}`}>{label}</label>
    <div className="color-field">
      <input type="color" value={value} aria-label={`Pick color • ${label}`} onChange={(event) => apply(event.target.value)} />
      <input type="text" id={`color-${label}`} value={draft} maxLength={7} spellCheck="false"
        onChange={(event) => apply(event.target.value)} onBlur={() => setDraft(value)} />
    </div>
  </div>
}

export function Properties({ style, setStyle, mode, setMode, duration, setDuration, onExport, onHelp }) {
  const update = (property, value) => setStyle({ ...style, [property]: value })
  return <aside className="panel properties-panel" aria-label="Properties and export">
    <h2>Properties</h2>
    <section className="property-section">
      <h3>Appearance</h3>
      <ColorField label="Primary" value={style.primary} onChange={(value) => update('primary', value)} />
      <ColorField label="Accent" value={style.accent} onChange={(value) => update('accent', value)} />
      <div className="property-row">
        <label htmlFor="stroke">Stroke</label>
        <div className="field-with-output">
          <Range id="stroke" min={0.6} max={4} step={0.1} value={style.stroke}
            onChange={(event) => update('stroke', Number(event.target.value))} />
          <output htmlFor="stroke">{style.stroke.toFixed(1)}</output>
        </div>
      </div>
      <div className="property-row">
        <label htmlFor="size">Size</label>
        <select id="size" value={style.size} onChange={(event) => update('size', Number(event.target.value))}>
          {[32, 48, 64, 96, 128, 256, 512].map((size) => <option key={size} value={size}>{size} px</option>)}
        </select>
      </div>
    </section>
    <section className="property-section">
      <h3>Animation</h3>
      <div className="property-row">
        <label htmlFor="duration">Duration</label>
        <div className="unit-input">
          <input id="duration" type="number" min="300" max="6000" step="50" value={duration}
            onChange={(event) => setDuration(event.target.value)}
            onBlur={() => setDuration(Math.min(6000, Math.max(300, Number(duration) || 1200)))} />
          <span>ms</span>
        </div>
      </div>
      <div className="property-row">
        <label htmlFor="mode">Mode</label>
        <select id="mode" value={mode} onChange={(event) => setMode(event.target.value)}>
          {MODES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </div>
    </section>
    <section className="property-section export-section">
      <h3>Export</h3>
      <div className="file-buttons">
        <button type="button" className="button" onClick={() => onExport('svg')} title="Download the current frame as SVG">
          <Glyph name="code-xml" /> SVG
        </button>
        <button type="button" className="button" onClick={() => onExport('png')} title="Download the current frame as transparent PNG">
          <Glyph name="image" /> PNG
        </button>
      </div>
      <button type="button" className="button primary lua-button" onClick={() => onExport('lua')}>
        <Glyph name="download" /> Download Q-SYS Lua
      </button>
      <button type="button" className="guide-link" onClick={onHelp}>Set up in Designer</button>
    </section>
  </aside>
}

export function IntegrationGuide({ mode, onClose }) {
  return <Dialog title="Set up in Designer" onClose={onClose} compact>
    <div className="integration">
      <p>Drag an SVG or PNG onto the UCI for a still image. On a button you can also use <strong>Icon → Custom</strong>.</p>
      <p>To use the Lua file, add a <strong>Text Controller</strong> and create the controls below using the names shown.</p>
      <ul>
        <li><code>Icon</code> is a Toggle button. Drag that button onto the UCI.</li>
        {mode === 'position' && <li><code>Level</code> is a Knob with Position units and an Input pin. Connect state or position feedback on a 0–1 scale.</li>}
        {mode === 'transition' && <li><code>Level</code> is a Knob with Position units and an Input pin. The incoming value sets the visual transition target.</li>}
        {mode === 'loop' && <li><code>Active</code> is a Toggle button with an Input pin. Connect the signal that starts and stops the loop.</li>}
        <li><code>PrimaryColor</code> and <code>AccentColor</code> are optional Text Boxes that accept <code>#RRGGBB</code>.</li>
      </ul>
      <p>Paste the Lua into the component’s script editor and check it in <strong>Emulate</strong> and on the target panel.</p>
      <p><a href="https://help.qsys.com/Content/Control_Scripting/Using_Lua_in_Q-Sys/EzSVG.htm"
        target="_blank" rel="noreferrer">Q-SYS documentation for dynamic SVG</a></p>
    </div>
  </Dialog>
}
