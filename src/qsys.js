import { fullSvg, PRIMARY, ACCENT, clip } from './svg.js'

export const MODES = [
  ['static', 'Static'],
  ['position', 'Follow position'],
  ['transition', 'Transition to value'],
  ['loop', 'Loop while active'],
]

export function loopAlternates(icon, motion) {
  return !icon.cycle && !['rotate', 'pulse'].includes(motion.type)
}

export function buildQsysLua({ icon, style, motion, mode, duration, phase, license = '' }) {
  const count = mode === 'static' ? 1 : mode === 'position' ? 21 : clip(Math.ceil(duration / 75) + 1, 9, 33)
  const frames = Array.from({ length: count }, (_, index) => {
    const progress = count === 1 ? phase : index / (count - 1)
    const svg = fullSvg(icon, progress, { ...style, primary: PRIMARY, accent: ACCENT }, motion)
    return `  [=[${svg}]=],`
  }).join('\n')
  const name = icon.name.replace(/[\r\n]+/g, ' ')
  const colors = `-- Optional Text Boxes: PrimaryColor and AccentColor, #RRGGBB. Blank values use the editor palette.`
  const detail = ({
    static: 'The button shows the frame exported from the editor.',
    position: 'Add a Level Knob with Position units and an Input pin. Connect 0–1 feedback.',
    transition: 'Add a Level Knob with Position units and an Input pin. The incoming value is the target for the visual transition.',
    loop: 'Add an Active Toggle button with an Input pin. Connect the signal that starts and stops the loop.',
  })[mode]
  let implementation = 'showFrame(0)'
  if (mode === 'position') implementation = POSITION
  if (mode === 'transition') implementation = transitionProgram(duration)
  if (mode === 'loop') {
    implementation = loopProgram(duration, loopAlternates(icon, motion), icon.hideWhenStopped)
  }
  const notice = license ? `--[==[\n${license.trim()}\n]==]\n\n` : ''
  return `-- ${name} | Q-SYS Icons
-- Add a Text Controller with a Toggle button named Icon. Drag that button onto the UCI.
-- ${detail}
${colors}
-- Integration: https://help.qsys.com/Content/Control_Scripting/Using_Lua_in_Q-Sys/EzSVG.htm

${notice}local json = require("rapidjson")
local iconButton = assert(Controls.Icon, "Add an Icon Toggle button to the Text Controller.")
local primaryColor = Controls.PrimaryColor
local accentColor = Controls.AccentColor
local frames = {
${frames}
}

local function clamp(value)
  return math.max(0, math.min(1, value))
end

local function readColor(control, fallback)
  local text = control and control.String or ""
  local color = text:match("^%s*#?(%x%x%x%x%x%x)%s*$")
  return color and ("#" .. color:upper()) or fallback
end

local position = 0
local lastFrame, lastPrimary, lastAccent
local function showFrame(value)
  position = clamp(value)
  local frame = 1 + math.floor(position * (#frames - 1) + 0.5)
  local primary = readColor(primaryColor, "${style.primary}")
  local accent = readColor(accentColor, "${style.accent}")
  if frame == lastFrame and primary == lastPrimary and accent == lastAccent then return end
  local svg = frames[frame]:gsub("${PRIMARY}", primary):gsub("${ACCENT}", accent)
  iconButton.Legend = json.encode({ DrawChrome = false, IconData = Crypto.Base64Encode(svg) })
  lastFrame, lastPrimary, lastAccent = frame, primary, accent
end

local function refreshPalette()
  showFrame(position)
end

if primaryColor then primaryColor.EventHandler = refreshPalette end
if accentColor then accentColor.EventHandler = refreshPalette end

${implementation}
`
}

const POSITION = `local level = assert(Controls.Level, "Add a Level Knob to the Text Controller.")
level.EventHandler = function(control)
  showFrame(control.Position)
end
showFrame(level.Position)`

function transitionProgram(duration) {
  return `local level = assert(Controls.Level, "Add a Level Knob to the Text Controller.")
local fullDuration = ${duration / 1000}
local origin, target, startTime, duration = level.Position, level.Position, 0, 0

IconTimer = Timer.New()
local function step()
  local progress = clamp((Timer.Now() - startTime) / duration)
  showFrame(origin + (target - origin) * progress)
  if progress >= 1 then IconTimer:Stop() end
end
IconTimer.EventHandler = step

level.EventHandler = function(control)
  if IconTimer:IsRunning() then step() end
  origin, target = position, clamp(control.Position)
  duration = math.abs(target - origin) * fullDuration
  if duration <= 0.1 then
    IconTimer:Stop()
    showFrame(target)
    return
  end
  startTime = Timer.Now()
  if not IconTimer:IsRunning() then IconTimer:Start(0.1) end
end

showFrame(level.Position)`
}

function loopProgram(duration, alternate, hideWhenStopped) {
  const phase = alternate
    ? `local segment = cycles % 2
  showFrame(segment <= 1 and segment or 2 - segment)`
    : 'showFrame(cycles % 1)'
  const changeVisibility = hideWhenStopped ? '  iconButton.IsInvisible = not active.Boolean\n' : ''
  return `local active = assert(Controls.Active, "Add an Active Toggle button to the Text Controller.")
local startTime = 0
local duration = ${duration / 1000}

IconTimer = Timer.New()
IconTimer.EventHandler = function()
  local cycles = math.max(0, Timer.Now() - startTime) / duration
  ${phase}
end

local function update()
${changeVisibility}  showFrame(0)
  if active.Boolean then
    startTime = Timer.Now()
    IconTimer:Start(0.1)
  else
    IconTimer:Stop()
  end
end

active.EventHandler = update
update()`
}
