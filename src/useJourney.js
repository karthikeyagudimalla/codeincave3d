import { useLayoutEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import listenForSwipe from './swipe'

const clamp = (value) => Math.max(0, Math.min(1, value))
const ease = (t) => t * t * (3 - 2 * t)

export default function useJourney(settings, engine, enabled) {
  const [active, setActive] = useState(0)

  useLayoutEffect(() => {
    if (!enabled) return
    const root = document.documentElement
    const sections = Array.from(document.querySelectorAll('.journey .chapter'))
    const world = document.querySelector('.world')
    const track = document.querySelector('.track i')
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const still = () => motion.matches || settings.current.paused
    let offsets, frame, flight, transition
    let current = -1

    function draw() {
      frame = null
      const y = window.scrollY
      const i = Math.max(
        0,
        offsets.findLastIndex((stop) => y >= stop.start),
      )
      const next = offsets[i + 1]
      // Extra room for text or forms is scrollable without moving the camera.
      const fraction = next ? clamp((y - offsets[i].end) / (next.start - offsets[i].end)) : 0
      const position = i + fraction
      const nearest = Math.round(position)
      if (nearest !== current) {
        sections[current]?.removeAttribute('data-current')
        sections[nearest].setAttribute('data-current', '')
        current = nearest
        setActive(nearest)
      }
      const reduced = still()
      world.style.setProperty('--crossing', reduced ? 0 : Math.sin(Math.PI * fraction) ** 2)
      track.style.transform = `scaleX(${(position + 1) / sections.length})`
      settings.current.position = position
      engine.current?.invalidate()
      sections.forEach((section, index) => {
        const d = position - index
        const layer = section.firstElementChild
        if (reduced || Math.abs(d) >= 1 || d === 0) {
          if (layer.style.transform) {
            layer.style.transform = ''
            layer.style.opacity = ''
          }
          return
        }
        const opacity = 1 - ease(clamp((Math.abs(d) - 0.04) / 0.42))
        layer.style.opacity = opacity
        if (!opacity) {
          layer.style.transform = 'none'
          return
        }
        const side = section.classList.contains('reverse') ? 1 : -1
        layer.style.transform = `translateY(${d * 76}svh) perspective(1100px) translate3d(${side * d * 5}vw,0,${d * 145}px) rotateY(${d * 8}deg)`
      })
    }

    function schedule() {
      if (!frame && !flight) frame = requestAnimationFrame(draw)
    }

    function measure() {
      const aligned = !flight && Math.abs(scrollY - offsets?.[current]?.start) < 2
      offsets = sections.map((section) => ({
        start: section.offsetTop,
        end: section.offsetTop + Math.max(0, section.offsetHeight - window.innerHeight),
      }))
      if (aligned) window.scrollTo({ top: offsets[current].start, behavior: 'instant' })
      draw()
    }

    function stop() {
      transition?.skipTransition()
      transition = null
      cancelAnimationFrame(flight?.frame)
      flight = null
      root.classList.remove('traveling')
    }

    function travel(index, focus = false, edge = 'start') {
      stop()
      const from = window.scrollY
      const distance = offsets[index][edge] - from
      const jump = Math.abs(index - current) > 1
      const duration = 1150 * Math.sqrt(clamp(Math.abs(distance) / innerHeight))
      const start = performance.now()
      root.classList.add('traveling')
      const trip = { index, direction: Math.sign(distance) }
      flight = trip
      function move(now) {
        if (flight !== trip) return
        const t = still() || jump || !duration ? 1 : clamp((now - start) / duration)
        const top = from + (offsets[index][edge] - from) * ease(t)
        window.scrollTo({ top, behavior: 'instant' })
        draw()
        if (t < 1) {
          trip.frame = requestAnimationFrame(move)
        } else {
          flight = null
          root.classList.remove('traveling')
          if (focus) sections[index].focus({ preventScroll: true })
          if (trip.queued) travel(index + trip.direction, focus, edge)
        }
      }
      // Commit the destination before capture. The browser can suspend animation
      // frames while it waits for this callback to finish.
      if (jump && !still() && document.startViewTransition) {
        const view = document.startViewTransition(() => flushSync(() => move(performance.now())))
        transition = view
        // An interruption before capture rejects ready even though the update runs.
        view.ready.catch(() => {})
        view.finished.then(() => {
          if (transition === view) transition = null
        })
      } else {
        move(start)
      }
    }

    function navigate(event) {
      const link = event.target.closest('a[href^="#"]')
      if (
        !link ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        event.button !== 0
      )
        return
      const index = sections.findIndex((s) => s.id === link.hash.slice(1))
      if (index < 0) {
        stop()
        return
      }
      event.preventDefault()
      if (location.hash !== link.hash) history.pushState(null, '', link.hash)
      travel(index, event.detail === 0)
    }

    function canStep(dir) {
      if (flight) return true
      const here = offsets[current]
      if (!offsets[current + dir]) return false
      return dir > 0 ? scrollY >= here.end - 2 : scrollY <= here.start + 2
    }

    function step(dir, focus) {
      // A reversal always heads back to the room we left, even before halfway.
      if (flight && dir === flight.direction) {
        if (current === flight.index && offsets[current + dir]) flight.queued = true
        return
      }
      const index = (flight?.index ?? current) + dir
      if (offsets[index]) travel(index, focus, dir < 0 ? 'end' : 'start')
    }

    // Group trackpad pulses (including momentum from the entrance) into one gesture.
    let lastWheel = settings.current.lastWheel ?? -Infinity
    let amount = 0
    let direction = 1
    let consumed = true
    function wheel(event) {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.shiftKey ||
        motion.matches ||
        event.target.closest('textarea, select, nav.open') ||
        !event.deltaY ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
      )
        return
      const now = performance.now()
      const dir = Math.sign(event.deltaY)
      if (dir !== direction || now - lastWheel > 150) {
        amount = 0
        consumed = false
      }
      lastWheel = now
      direction = dir
      if (!consumed && !canStep(dir)) return
      event.preventDefault()
      if (consumed) return
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1
      amount += Math.abs(event.deltaY) * unit
      if (amount < 28) return
      consumed = true
      step(dir, false)
    }

    function key(event) {
      if (
        event.defaultPrevented ||
        motion.matches ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.target.closest('input, textarea, select, [contenteditable], nav.open, [data-rotate]')
      )
        return
      const space = event.key === ' '
      if ((space && event.target.closest('button, summary')) || (!space && event.shiftKey)) return
      const dir = space
        ? event.shiftKey
          ? -1
          : 1
        : { PageDown: 1, ArrowDown: 1, PageUp: -1, ArrowUp: -1 }[event.key]
      if (dir && canStep(dir)) {
        event.preventDefault()
        if (!event.repeat) step(dir, true)
      } else if (event.key === 'Home') {
        event.preventDefault()
        travel(0, true)
      } else if (event.key === 'End') {
        stop()
      }
    }

    const observer = new ResizeObserver(measure)
    sections.forEach((s) => observer.observe(s))
    const controller = new AbortController()
    const { signal } = controller
    window.addEventListener('scroll', schedule, { passive: true, signal })
    window.addEventListener('wheel', wheel, { passive: false, signal })
    window.addEventListener('keydown', key, { signal })
    document.addEventListener('click', navigate, { signal })
    listenForSwipe(
      signal,
      (dir) => !still() && canStep(dir),
      (dir) => step(dir, false),
    )
    window.addEventListener('popstate', stop, { signal })
    window.addEventListener('resize', measure, { signal })
    motion.addEventListener('change', schedule, { signal })
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
    measure()
    return () => {
      controller.abort()
      observer.disconnect()
      stop()
      cancelAnimationFrame(frame)
    }
  }, [engine, settings, enabled])
  return active
}
