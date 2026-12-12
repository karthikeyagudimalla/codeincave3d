import * as T from 'three'
import { surface, makeGrain } from './material'
import { createCave } from './cave'
import { exhibits } from './exhibits'

function embers(grain, clock) {
  const points = Array.from(
    { length: 1550 },
    () => new T.Vector3(Math.random() * 18 - 9, Math.random() * 10, Math.random() * 42 - 28),
  )
  return new T.Points(
    new T.BufferGeometry().setFromPoints(points),
    new T.ShaderMaterial({
      uniforms: { grain, clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying float power;
      uniform float clock;
      void main(){
        vec3 p=position;
        p.y=mod(p.y+clock*.125,10.);
        p.x+=sin(clock*.34+position.y)*.35;
        p.z=mod(p.z-cameraPosition.z,42.)-39.+cameraPosition.z;
        vec4 v=viewMatrix*vec4(p,1.);
        power=(.6+.4*sin(p.x*8.+clock*1.7))*smoothstep(.5,4.,-v.z)*(1.-smoothstep(12.,24.,-v.z));
        gl_PointSize=clamp(26./max(.5,-v.z),1.,8.);
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader: `
      varying float power;
      void main(){gl_FragColor=vec4(1.,.65,.24,power*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}
    `,
    }),
  )
}

export function mountScene(canvas, state, onReady, onPick) {
  const options = { alpha: false, antialias: true, powerPreference: 'high-performance' }
  const context = canvas.getContext('webgl2', options)
  if (!context) return null
  const renderer = new T.WebGLRenderer({ canvas, context, ...options })
  renderer.setClearColor(0x080809)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(54, 1, 0.08, 48)
  const clock = { value: 0 }
  const grain = { value: makeGrain() }
  const tint = { value: new T.Vector3() }
  const cursorLight = { value: new T.Vector3() }
  const palette = [
    [1, 0.5, 0.108],
    [0.98, 0.48, 0.14],
    [0.38, 0.65, 1],
    [1, 0.49, 0.09],
    [0.38, 0.7, 0.94],
    [0.56, 0.45, 1],
    [0.13, 0.88, 0.82],
    [1, 0.56, 0.18],
  ].map((c) => new T.Vector3(...c))
  let painted = false,
    disposed = false,
    loaded = false
  const rock = new T.TextureLoader().load(
    '/slate.webp',
    () => {
      loaded = true
      invalidate()
    },
    undefined,
    () => {
      loaded = true
      invalidate()
    },
  )
  rock.wrapS = rock.wrapT = T.MirroredRepeatWrapping
  const material = (mode, depth) => surface(grain.value, clock, cursorLight, mode, depth)
  const { rooms, passage } = createCave(
    scene,
    { grain, clock, tint, cursorLight, slate: { value: rock } },
    state.entrance < 1 ? material(3) : null,
    palette.length,
  )
  const dust = embers(grain, clock)
  dust.frustumCulled = false
  scene.add(dust)
  const update = exhibits(rooms, material)
  const ray = new T.Raycaster()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const portrait = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)')
  let frame,
    canvasTop = 0,
    pixelScale = 1,
    now = 0,
    px = 0,
    py = 0,
    mx = 0,
    my = 0,
    pointer,
    x = 0,
    y = 0,
    rx = 0,
    ry = 0,
    previous = -1,
    lastQuestion = state.question,
    progress = state.position
  const controller = new AbortController()
  const listen = (el, type, handler) => el.addEventListener(type, handler, { signal: controller.signal })
  function invalidate() {
    if (!disposed && !frame && !document.hidden && loaded) frame = requestAnimationFrame(render)
  }
  function render(ms) {
    frame = null
    if (disposed || document.hidden || context.isContextLost()) return
    const still = reduced.matches || state.paused
    const light = state.light
    if (light && !still) {
      // WebGL measures from the bottom left in drawing-buffer pixels.
      cursorLight.value.set(
        light.x * pixelScale,
        canvas.height - (light.y - canvasTop) * pixelScale,
        1 / (180 * pixelScale),
      )
    } else {
      cursorLight.value.set(-1, -1, 1)
    }
    const dt = Math.min(0.07, (ms - now) / 1000)
    now = ms
    const ease = still ? 1 : 1 - Math.exp(-dt * 9)
    if (!still) clock.value += dt
    progress = still ? Math.round(state.position) : state.position
    const active = Math.round(progress)
    if (active !== previous || state.question !== lastQuestion) {
      x = y = rx = ry = 0
      previous = active
      lastQuestion = state.question
    }
    mx += ((still ? 0 : px) - mx) * ease
    my += ((still ? 0 : py) - my) * ease
    rx += (x - rx) * ease
    ry += (y - ry) * ease
    const t = clock.value
    const mobile = portrait.matches
    const segment = Math.floor(progress)
    const u = progress - segment
    const travel = Math.sin(u * Math.PI) ** 2
    const dir = segment % 2 === 0 ? 1 : -1
    const next = Math.min(rooms.length - 1, segment + 1)
    tint.value.lerpVectors(palette[segment], palette[next], u)
    rooms.forEach((room, i) => (room.visible = progress - i > -0.84 && progress - i < 1.08))
    // The optical center shifts into the gateway during each passage. Set
    // the lens shift directly to avoid toe-in distortion at the landing.
    const slots = [0.715, 0.725, 0.27, 0.72, 0.723, 0.256, 0.72, 0.715]
    const center = T.MathUtils.lerp(slots[segment], slots[next], u)
    const p = still ? 1 : state.entrance
    const landing = T.MathUtils.smoothstep(p, 0.67, 1)
    const cx = mobile ? 0.5 : T.MathUtils.lerp(0.5, center, (1 - travel) * landing)
    const cy = mobile ? T.MathUtils.lerp(0.5, 0.708, (1 - travel) * landing) : 0.495
    const height = mobile ? Math.max(20, 9.7 / camera.aspect) : Math.max(12, 17.5 / camera.aspect)
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(height / 24)) - 7 * travel
    camera.position.set(
      mx * 0.48 + Math.sin(u * 2 * Math.PI) * 0.48 * dir,
      4 - my * 0.25 - 0.7 * travel,
      -24 * progress,
    )
    camera.rotation.set(-my * 0.014, -mx * 0.027, travel * 0.026 * dir, 'YXZ')
    if (passage) passage(p, t, mobile)
    if (p < 1) {
      const arc = Math.sin(p * Math.PI) ** 2
      camera.position.z = 22.5 * (1 - T.MathUtils.smootherstep(p, 0, 1))
      camera.position.x += 0.78 * arc * Math.sin(2 * Math.PI * p)
      camera.position.y += arc * 0.62 * Math.cos(2 * Math.PI * p)
      camera.rotation.z = 0.14 * arc * Math.sin(2 * Math.PI * p)
      camera.fov += (mobile ? 0 : 4) * (1 - landing) + arc * 12
    }
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8] = 1 - 2 * cx
    camera.projectionMatrix.elements[9] = 2 * cy - 1
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    update(progress, t, state, rx + mx * 0.11, ry + my * 0.09, dt, still)
    renderer.render(scene, camera)
    if (!painted) {
      painted = true
      onReady()
    }
    if (!still) invalidate()
  }
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    camera.aspect = w / h
    pixelScale = Math.min(devicePixelRatio, 1.6, Math.sqrt(2050000 / (w * h)))
    renderer.setSize(Math.round(w * pixelScale), Math.round(h * pixelScale), false)
    invalidate()
  }
  const observer = new ResizeObserver(size)
  observer.observe(canvas)
  size()
  if (getComputedStyle(canvas).position !== 'fixed') {
    const measureTop = () => {
      canvasTop = canvas.getBoundingClientRect().top
    }
    measureTop()
    listen(window, 'scroll', measureTop)
  }
  listen(document, 'visibilitychange', invalidate)
  listen(reduced, 'change', invalidate)
  listen(canvas, 'webglcontextrestored', invalidate)
  listen(window, 'pointermove', (e) => {
    if (pointer?.id === e.pointerId) {
      x = pointer.x + (e.clientX - pointer.cx) * 0.011
      y = pointer.y + (e.clientY - pointer.cy) * 0.011
      invalidate()
    } else if (e.pointerType === 'mouse') {
      px = (2 * e.clientX) / innerWidth - 1
      py = (2 * e.clientY) / innerHeight - 1
    }
  })
  listen(document, 'pointerdown', (e) => {
    const zone = e.target.closest('[data-rotate]')
    if (!zone || !e.isPrimary || e.button !== 0) return
    pointer = { id: e.pointerId, cx: e.clientX, cy: e.clientY, x, y }
    zone.setPointerCapture(e.pointerId)
  })
  listen(document, 'pointerup', (e) => {
    if (pointer?.id !== e.pointerId || Math.hypot(pointer.cx - e.clientX, pointer.cy - e.clientY) > 5)
      return
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / canvas.clientWidth) * 2 - 1,
        1 - ((e.clientY - canvasTop) / canvas.clientHeight) * 2,
      ),
      camera,
    )
    const targets = []
    rooms[previous]?.traverseVisible((object) => {
      if (object.isMesh) targets.push(object)
    })
    let hit = ray.intersectObjects(targets, false)[0]?.object
    while (hit && hit.userData.action === undefined) hit = hit.parent
    if (hit) onPick(hit.userData.action)
  })
  listen(document, 'lostpointercapture', () => {
    pointer = null
  })
  listen(document, 'keydown', (e) => {
    if (!e.target.closest('[data-rotate]')) return
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) return
    e.preventDefault()
    if (e.key === 'Home') x = y = 0
    if (e.key === 'ArrowDown') y += 0.25
    if (e.key === 'ArrowUp') y -= 0.25
    if (e.key === 'ArrowLeft') x -= 0.25
    if (e.key === 'ArrowRight') x += 0.25
    invalidate()
  })
  return {
    invalidate,
    dispose() {
      disposed = true
      controller.abort()
      observer.disconnect()
      cancelAnimationFrame(frame)
      scene.traverse((obj) => {
        obj.geometry?.dispose()
        obj.material?.map?.dispose()
        obj.material?.dispose()
        if (obj.isInstancedMesh) obj.dispose()
      })
      rock.dispose()
      grain.value.dispose()
      renderer.dispose()
    },
  }
}
