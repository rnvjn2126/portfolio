import { useEffect, useRef } from 'react'

/**
 * A short, fading neutral graphite brush stroke following mouse/pen movement.
 * The transparent canvas never intercepts clicks, dragging, or hover,
 * including the interactive Formula 1 model.
 */
export default function CursorBrushTrail() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const context = canvas.getContext('2d', { alpha: true })
    if (!context) return

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const lifetime = 320
    const bubbleLifetime = 380
    const maxBubbles = 9
    const maximumLength = 90
    const maximumPoints = 36
    let points = []
    let bubbles = []
    let frame = 0
    let previous = null
    let active = false
    let touchEnabled = false
    let pixelRatio = 1


    // A local, organic reveal layer; no duplicate DOM content or hit targets.
    const reveal = document.createElement('div')
    reveal.setAttribute('aria-hidden', 'true')
    Object.assign(reveal.style, {
      position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '40',
      background: 'rgba(120, 116, 110, .13)', mixBlendMode: 'normal',
      clipPath: 'circle(0px at 0px 0px)', visibility: 'hidden',
    })
    document.body.appendChild(reveal)
    const selector = '.home-project-visual, .project-image-wrap, .home-wip-thumb'
    const alternateImages = new Map()
    const alternateLayer = document.createElement('div')
    Object.assign(alternateLayer.style, { position: 'absolute', backgroundSize: 'cover', backgroundPosition: 'center', display: 'none', pointerEvents: 'none' })
    reveal.appendChild(alternateLayer)
    const getAlternate = (element) => {
      const image = element?.querySelector('img')
      if (!image) return null
      const source = image.currentSrc || image.src
      const file = source.split('/').pop()
      const alternatives = { 'aj-overseas.png': 'aj-overseas-showcase.svg', 'career-ai-pro.png': 'career-ai-showcase.svg', 'erp-management.jpg': 'screenshots/erp-inventory.jpg', 'steel-quotes-quotation.png': 'screenshots/steel-quotes-workspace.png' }
      if (!alternatives[file]) return null
      const url = new URL(import.meta.env.BASE_URL + 'images/' + alternatives[file], location.origin).href
      if (!alternateImages.has(url)) { const preload = new Image(); preload.src = url; alternateImages.set(url, preload) }
      const preload = alternateImages.get(url)
      return preload.complete && preload.naturalWidth ? url : null
    }
    let target = null, tx = 0, ty = 0, cx = 0, cy = 0, radius = 0
    let liquidFrame = 0, last = 0, angle = 0, stretch = 0
    let touchId = null, touchStart = 0, releaseAt = 0, touchMode = false
    const clearLiquid = () => {
      target = null
      touchId = null
      touchMode = false
      releaseAt = 0
      radius = 0
      reveal.style.visibility = 'hidden'
      if (liquidFrame) cancelAnimationFrame(liquidFrame)
      liquidFrame = 0
    }
    const paintLiquid = (now) => {
      liquidFrame = 0
      if (reducedMotion.matches || (!touchMode && !active) || !target?.isConnected) { clearLiquid(); return }
      const bounds = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
      const preview = document.elementFromPoint(tx, ty)?.closest(selector)
      const alternate = getAlternate(preview)
      if (alternate) {
        const rect = preview.getBoundingClientRect()
        Object.assign(alternateLayer.style, { display: 'block', left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px', backgroundImage: 'url("' + alternate + '")', borderRadius: getComputedStyle(preview).borderRadius })
      } else alternateLayer.style.display = 'none'
      const inside = tx >= bounds.left && tx <= bounds.right && ty >= bounds.top && ty <= bounds.bottom
      const dx = tx - cx, dy = ty - cy
      cx += dx * .23
      cy += dy * .23
      const speed = Math.hypot(dx, dy)
      if (speed > 1) angle = Math.atan2(dy, dx)
      stretch += (Math.min(37, speed * .45) - stretch) * .2
      const desired = inside ? (touchMode ? (touchId !== null ? 36 + Math.min(18, (now - touchStart) / 45) : now < releaseAt ? 48 : 0) : now - last < 650 ? 68 : 0) : 0
      radius += (desired - radius) * .17
      if (!desired && radius < .5) { clearLiquid(); return }
      const vertices = []
      const count = touchMode ? 32 : 64
      for (let i = 0; i < count; i++) {
        const a = i * Math.PI * 2 / count
        const wobble = 1 + .065 * Math.sin(a * 3 + now * .005)
        const u = Math.cos(a) * (radius + stretch * radius / 68) * wobble
        const v = Math.sin(a) * radius * (1 - stretch / 150) * wobble
        const x = Math.max(bounds.left, Math.min(bounds.right, cx + u * Math.cos(angle) - v * Math.sin(angle)))
        const y = Math.max(bounds.top, Math.min(bounds.bottom, cy + u * Math.sin(angle) + v * Math.cos(angle)))
        vertices.push(x.toFixed(1) + 'px ' + y.toFixed(1) + 'px')
      }
      reveal.style.clipPath = 'polygon(' + vertices.join(',') + ')'
      reveal.style.visibility = 'visible'
      liquidFrame = requestAnimationFrame(paintLiquid)
    }
    const moveLiquid = (event) => {
      if (touchMode) clearLiquid()
      const next = event.target instanceof Element && !event.target.closest('.hero-visual, canvas, input, textarea, select, [role="dialog"]') ? document.body : null
      if (!next || event.buttons) { clearLiquid(); return }
      tx = event.clientX
      ty = event.clientY
      if (next !== target) { cx = tx; cy = ty; radius = 0; stretch = 0 }
      target = next
      last = performance.now()
      if (!liquidFrame) liquidFrame = requestAnimationFrame(paintLiquid)
    }

    // Touch is decorative only: never capture pointers or cancel native gestures.
    const onTouchDown = (event) => {
      if (event.pointerType !== 'touch' || reducedMotion.matches) return
      if (!event.isPrimary) { clearLiquid(); return }
      const next = event.target instanceof Element && !event.target.closest('.hero-visual, canvas, input, textarea, select, [role="dialog"]') ? document.body : null
      clearLiquid()
      if (!next) return
      target = next
      touchMode = true
      touchId = event.pointerId
      touchStart = performance.now()
      tx = cx = event.clientX
      ty = cy = event.clientY
      stretch = 0
      radius = 8
      liquidFrame = requestAnimationFrame(paintLiquid)
    }
    const onTouchMove = (event) => {
      if (event.pointerType !== 'touch' || event.pointerId !== touchId) return
      tx = event.clientX
      ty = event.clientY
    }
    const onTouchUp = (event) => {
      if (event.pointerType !== 'touch' || event.pointerId !== touchId) return
      touchId = null
      releaseAt = performance.now() + 110
    }
    const onTouchCancel = (event) => {
      if (event.pointerType === 'touch') { if (event.pointerId === touchId) clearLiquid(); previous = null }
    }

    const resize = () => {
      clearLiquid()
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(window.innerWidth * pixelRatio)
      canvas.height = Math.round(window.innerHeight * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      context.clearRect(0, 0, window.innerWidth, window.innerHeight)
      points = []
      bubbles = []
      previous = null
    }

    const stop = () => {
      clearLiquid()
      points = []
      bubbles = []
      previous = null
      if (frame) window.cancelAnimationFrame(frame)
      frame = 0
      context.clearRect(0, 0, window.innerWidth, window.innerHeight)
    }

    const render = (now) => {
      frame = 0
      const width = window.innerWidth
      const height = window.innerHeight
      context.clearRect(0, 0, width, height)
      points = points.filter(point => now - point.time < lifetime)
      bubbles = bubbles.filter(bubble => now - bubble.time < bubbleLifetime)

      if (points.length > 1) {
        context.lineCap = 'round'
        context.lineJoin = 'round'
        // Each small segment fades independently, creating a tapered,
        // hand-painted line instead of a persistent line or large glow.
        for (let index = 1; index < points.length; index += 1) {
          const from = points[index - 1]
          const to = points[index]
          const freshness = Math.max(0, 1 - (now - to.time) / lifetime)
          if (freshness <= 0) continue
          context.beginPath()
          context.moveTo(from.x, from.y)
          context.lineTo(to.x, to.y)
          context.lineWidth = 1 + 2.4 * freshness
          context.strokeStyle = `rgba(91, 88, 84, ${(0.43 * freshness * freshness).toFixed(3)})`
          context.stroke()
        }
      }

      // Tiny translucent bubble at click location, slightly expanding
      // and fading naturally, without covering the clicked control.
      for (const bubble of bubbles) {
        const life = Math.max(0, 1 - (now - bubble.time) / bubbleLifetime)
        const radius = 2.5 + 5 * (1 - life)
        context.beginPath()
        context.arc(bubble.x, bubble.y, radius, 0, Math.PI * 2)
        context.fillStyle = `rgba(208, 203, 196, ${(0.28 * life).toFixed(3)})`
        context.fill()
        context.strokeStyle = `rgba(91, 88, 84, ${(0.68 * life).toFixed(3)})`
        context.lineWidth = 1.1
        context.stroke()
      }

      if (points.length > 0 || bubbles.length > 0) frame = window.requestAnimationFrame(render)
    }

    const onMove = (event) => {
      const touch = event.pointerType === 'touch'
      if (touch ? (!touchEnabled || !event.isPrimary || !event.buttons) : (!active || (event.pointerType !== 'mouse' && event.pointerType !== 'pen'))) return
      if (!touch) moveLiquid(event)
      const x = event.clientX
      const y = event.clientY
      const time = performance.now()

      if (previous) {
        const distance = Math.hypot(x - previous.x, y - previous.y)
        if (distance < 2) return
        // Never draw a distracting line across the whole screen when
        // the pointer suddenly jumps or re-enters the browser.
        if (distance > 130 || time - previous.time > 140) points = []
      }

      const point = { x, y, time }
      points.push(point)
      previous = point

      // Only the last few centimeters of mouse movement remain visible.
      let distance = 0
      for (let index = points.length - 1; index > 0; index -= 1) {
        distance += Math.hypot(
          points[index].x - points[index - 1].x,
          points[index].y - points[index - 1].y,
        )
        if (distance > maximumLength) {
          points.splice(0, index)
          break
        }
      }
      if (points.length > maximumPoints) points.splice(0, points.length - maximumPoints)
      if (!frame) frame = window.requestAnimationFrame(render)
    }

    const onClick = (event) => {
      const touch = event.pointerType === 'touch'
      if (touch ? (!touchEnabled || !event.isPrimary) : (!active || (event.pointerType !== 'mouse' && event.pointerType !== 'pen'))) return
      if (event.button !== 0) return
      if (touch) { points = [{ x: event.clientX, y: event.clientY, time: performance.now() }]; previous = points[0] }
      bubbles.push({ x: event.clientX, y: event.clientY, time: performance.now() })
      if (bubbles.length > maxBubbles) bubbles.splice(0, bubbles.length - maxBubbles)
      if (!frame) frame = window.requestAnimationFrame(render)
    }

    const updatePreference = () => {
      active = finePointer.matches && !reducedMotion.matches
      touchEnabled = !reducedMotion.matches && navigator.maxTouchPoints > 0
      canvas.hidden = !active && !touchEnabled
      if (!active && !touchEnabled) stop()
      else resize()
    }

    const onVisibility = () => {
      if (document.hidden) stop()
    }

    window.addEventListener('resize', resize, { passive: true })
    document.addEventListener('pointermove', onMove, { capture: true, passive: true })
    document.addEventListener('pointerdown', onClick, { capture: true, passive: true })
    document.addEventListener('pointerdown', onTouchDown, { capture: true, passive: true })
    document.addEventListener('pointermove', onTouchMove, { capture: true, passive: true })
    document.addEventListener('pointerup', onTouchUp, { capture: true, passive: true })
    document.addEventListener('pointercancel', onTouchCancel, { capture: true, passive: true })
    document.addEventListener('pointerleave', clearLiquid)
    window.addEventListener('scroll', clearLiquid, { passive: true, capture: true })
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', onVisibility)
    finePointer.addEventListener('change', updatePreference)
    reducedMotion.addEventListener('change', updatePreference)
    updatePreference()

    return () => {
      window.removeEventListener('resize', resize)
      document.removeEventListener('pointermove', onMove, true)
      document.removeEventListener('pointerdown', onClick, true)
      document.removeEventListener('pointerdown', onTouchDown, true)
      document.removeEventListener('pointermove', onTouchMove, true)
      document.removeEventListener('pointerup', onTouchUp, true)
      document.removeEventListener('pointercancel', onTouchCancel, true)
      document.removeEventListener('pointerleave', clearLiquid)
      window.removeEventListener('scroll', clearLiquid, true)
      reveal.remove()
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', onVisibility)
      finePointer.removeEventListener('change', updatePreference)
      reducedMotion.removeEventListener('change', updatePreference)
      stop()
    }
  }, [])

  return <canvas ref={canvasRef} className="cursor-brush-trail" aria-hidden="true" />
}
