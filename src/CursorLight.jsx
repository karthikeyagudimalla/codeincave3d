import { useEffect, useRef } from 'react'
import './CursorLight.css'

export default function CursorLight({ settings, paused }) {
  const ref = useRef(null)
  useEffect(() => {
    if (paused) return
    const node = ref.current
    const state = settings.current
    const enabled = matchMedia(
      '(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)',
    )
    function hide() {
      node.hidden = true
      state.light = null
    }
    function move(event) {
      if (event.pointerType !== 'mouse' || !enabled.matches) return hide()
      const { clientX: x, clientY: y } = event
      state.light = { x, y }
      node.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`
      node.hidden = false
    }
    const controller = new AbortController()
    const options = { signal: controller.signal }
    window.addEventListener('pointermove', move, options)
    window.addEventListener('pointerdown', move, options)
    window.addEventListener('pointercancel', hide, options)
    window.addEventListener('blur', hide, options)
    document.documentElement.addEventListener('pointerleave', hide, options)
    enabled.addEventListener(
      'change',
      () => {
        if (!enabled.matches) hide()
      },
      options,
    )
    return () => {
      controller.abort()
      hide()
    }
  }, [settings, paused])
  return <div ref={ref} className="cursor-light" aria-hidden="true" hidden />
}
