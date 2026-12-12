// Claim one vertical swipe only where the camera can move. Let the browser
// handle long sections, form controls, pinch zoom and the footer.
export default function listenForSwipe(signal, canMove, move) {
  let start
  let claimed = false
  function begin(event) {
    claimed = false
    start =
      event.touches.length === 1 && !event.target.closest('textarea, input, select, nav.open')
        ? event.touches[0]
        : null
  }
  function drag(event) {
    if (!start || !event.cancelable || event.touches.length !== 1) return
    // Keep the remainder of a long swipe from also scrolling the document.
    if (claimed) {
      event.preventDefault()
      return
    }
    const touch = event.touches[0]
    const dy = start.clientY - touch.clientY
    const dir = Math.sign(dy)
    if (!dir || Math.abs(touch.clientX - start.clientX) > Math.abs(dy) || !canMove(dir)) {
      start = null
      return
    }
    event.preventDefault()
    if (Math.abs(dy) >= 24) {
      claimed = true
      move(dir)
    }
  }
  window.addEventListener('touchstart', begin, { passive: true, signal })
  window.addEventListener('touchmove', drag, { passive: false, signal })
}
