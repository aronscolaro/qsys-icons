import { useEffect, useRef, useState } from 'react'
import { clip, interpolate } from './svg.js'

export function usePlayback(initial) {
  const [phase, setPhase] = useState(initial)
  const [running, setRunning] = useState(false)
  const frame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function stop() {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    setRunning(false)
  }

  function play(update) {
    stop()
    const start = performance.now()
    setRunning(true)
    const tick = (now) => {
      if (update(now - start)) frame.current = requestAnimationFrame(tick)
      else stop()
    }
    frame.current = requestAnimationFrame(tick)
  }

  function seek(next) {
    stop()
    setPhase(clip(next))
  }

  function until(target, duration, origin = phase) {
    setPhase(origin)
    const ms = Math.max(1, Math.abs(target - origin) * duration)
    play((elapsed) => {
      const t = clip(elapsed / ms)
      setPhase(interpolate(origin, target, t))
      return t < 1
    })
  }

  function cycle(duration, alternate, origin = phase) {
    play((elapsed) => {
      const position = origin + elapsed / Math.max(1, duration)
      const segment = position % (alternate ? 2 : 1)
      setPhase(segment > 1 ? 2 - segment : segment)
      return true
    })
  }

  return { phase, running, stop, seek, until, cycle }
}
