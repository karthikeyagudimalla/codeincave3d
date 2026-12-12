import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import listenForSwipe from './swipe'

const flightDuration = 2100

export default function Passage({ moveCamera, setPassing, ready, opening }) {
  const track = useRef(null)
  const progress = useRef(0)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (ready) return
    // Continue to the poster-backed homepage if the 3D engine stalls.
    const timer = setTimeout(() => setPassing(false), 4800)
    return () => clearTimeout(timer)
  }, [ready, setPassing])

  useLayoutEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const controller = new AbortController()
    const { signal } = controller
    let lastWheel
    moveCamera(0)
    function finish() {
      setPassing(false)
    }
    function wheel(event) {
      if (
        event.ctrlKey ||
        event.shiftKey ||
        !event.deltaY ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
      )
        return
      event.preventDefault()
      if (event.deltaY > 0) {
        lastWheel = performance.now()
        setPlaying(true)
      } else if (event.deltaMode || event.deltaY <= -12) {
        // Ignore small trackpad bounces at the end of a downward gesture.
        setPlaying(false)
      }
    }
    function key(event) {
      if (event.key === 'Escape') return finish()
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (event.key === ' ' && event.target.closest('button'))
      )
        return
      const forward = ['ArrowDown', 'PageDown', 'End'].includes(event.key)
      const back = ['ArrowUp', 'PageUp', 'Home'].includes(event.key)
      if (!forward && !back && event.key !== ' ') return
      event.preventDefault()
      setPlaying(forward || (event.key === ' ' && !event.shiftKey))
    }
    if (motion.matches) finish()
    window.addEventListener('wheel', wheel, { passive: false, signal })
    window.addEventListener('keydown', key, { signal })
    listenForSwipe(
      signal,
      () => true,
      (dir) => setPlaying(dir > 0),
    )
    motion.addEventListener('change', finish, { signal })
    return () => {
      controller.abort()
      moveCamera(1, lastWheel)
    }
  }, [moveCamera, setPassing])

  useLayoutEffect(() => {
    // Remember early gestures until the logo has docked and WebGL is ready.
    if (!ready || opening || (!playing && !progress.current)) return
    const node = track.current
    const main = node.parentElement
    const start = performance.now()
    const from = progress.current
    const direction = playing ? 1 : -1
    let frame
    function advance(now) {
      // The scene already eases the camera along its path.
      const elapsed = Math.max(0, now - start)
      const p = Math.max(0, Math.min(1, from + (direction * elapsed) / flightDuration))
      progress.current = p
      moveCamera(p)
      node.style.setProperty('--flight', p)
      const settle = Math.max(0, (p - 0.68) / 0.32)
      main.style.setProperty('--landing', settle * settle * (3 - 2 * settle))
      if (p === 1 && playing) setPassing(false)
      else if (playing || p > 0) frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
    return () => {
      cancelAnimationFrame(frame)
      main.style.removeProperty('--landing')
    }
  }, [moveCamera, setPassing, playing, ready, opening])

  return (
    <div ref={track} className="passage">
      <button
        className="flight-cue"
        onClick={() => setPlaying(true)}
        aria-label="Play the flight to the homepage"
      >
        <svg
          width="21"
          height="24"
          viewBox="0 0 21 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <path d="M3 6 10.5 13 18 6M3 13 10.5 20 18 13" />
        </svg>
        <span className="wheel-cue">Scroll to enter</span>
        <span className="touch-cue">Swipe up to enter</span>
        <span className="flight-meter" aria-hidden="true" />
      </button>
    </div>
  )
}
