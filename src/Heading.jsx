import { useEffect, useRef } from 'react'
import './Heading.css'

function Lettering({ text }) {
  return text.split(/(\s+)/).map((word, i) => {
    if (!word.trim()) return word
    return (
      <span className="word" key={i} style={{ '--word': i / 2 }}>
        {Array.from(word, (letter, j) => (
          <span className="letter" key={j}>
            {letter}
          </span>
        ))}
      </span>
    )
  })
}

export default function Heading({ lead, accent, hero = false }) {
  const Tag = hero ? 'h1' : 'h2'
  const ref = useRef(null)

  useEffect(() => {
    const node = ref.current
    const letters = Array.from(node.querySelectorAll('.letter'))
    const enabled = matchMedia('(any-hover: hover) and (prefers-reduced-motion: no-preference)')
    let frame, x, y

    function light() {
      frame = null
      const box = node.getBoundingClientRect()
      // Untransformed offsets keep a lifted letter from chasing the cursor.
      const strengths = letters.map((letter) => {
        const dx = box.left + letter.offsetLeft + letter.offsetWidth / 2 - x
        const dy = box.top + letter.offsetTop + letter.offsetHeight / 2 - y
        const radius = letter.offsetHeight * 1.25
        return Math.max(0, 1 - (dx * dx + dy * dy) / (radius * radius)) ** 2
      })
      letters.forEach((letter, i) => {
        if (strengths[i]) letter.style.setProperty('--heat', strengths[i].toFixed(3))
        else letter.style.removeProperty('--heat')
      })
    }

    function move(event) {
      if (event.pointerType !== 'mouse' || !enabled.matches || node.closest('[data-paused="true"]'))
        return
      x = event.clientX
      y = event.clientY
      if (!frame) frame = requestAnimationFrame(light)
    }

    function reset() {
      cancelAnimationFrame(frame)
      frame = null
      letters.forEach((letter) => letter.style.removeProperty('--heat'))
    }

    node.addEventListener('pointermove', move)
    node.addEventListener('pointerleave', reset)
    node.addEventListener('pointercancel', reset)
    enabled.addEventListener('change', reset)
    window.addEventListener('blur', reset)
    return () => {
      reset()
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerleave', reset)
      node.removeEventListener('pointercancel', reset)
      enabled.removeEventListener('change', reset)
      window.removeEventListener('blur', reset)
    }
  }, [lead, accent])

  return (
    <Tag ref={ref} className="lit-heading" aria-label={lead.replaceAll('\n', ' ') + ' ' + accent}>
      <span aria-hidden="true" key={lead + accent}>
        <Lettering text={lead} />
        {hero ? '\n' : ' '}
        <em>
          <Lettering text={accent} />
          {hero && (
            <svg className="ink" viewBox="0 0 360 22" preserveAspectRatio="none" aria-hidden="true">
              <path
                pathLength="1"
                d="M3 19 Q128 -3 355 6 Q293 5 236 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>
          )}
        </em>
      </span>
    </Tag>
  )
}
