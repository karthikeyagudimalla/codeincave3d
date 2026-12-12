import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Etched traces fan out from the die to the gold leads on all four sides.
function circuitBoard(ctx) {
  ctx.fillStyle = '#07191e'
  ctx.fillRect(0, 0, 512, 512)
  ctx.translate(256, 256)
  for (let side = 0; side < 4; side++) {
    ctx.rotate(Math.PI / 2)
    for (let i = -7; i <= 7; i++) {
      const x = i * 30
      const y = 165 + (i % 3) * 7
      ctx.beginPath()
      ctx.moveTo(i * 20, 135)
      ctx.lineTo(i * 20, y)
      ctx.lineTo(x, y + Math.abs(i) * 10)
      ctx.lineTo(x, 254)
      ctx.strokeStyle = i % 3 ? '#d69743' : '#58ffec'
      ctx.lineWidth = i % 3 ? 2 : 4
      ctx.stroke()
      ctx.fillStyle = '#ffd381'
      ctx.fillRect(x - 6, 242, 12, 14)
      ctx.beginPath()
      ctx.arc(x, y + Math.abs(i) * 10, 4, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.strokeStyle = '#fcbe65'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(234, 234, 10, 0, Math.PI * 2)
    ctx.stroke()
  }
}

// Window, pointer, wireframe cube and terminal, in the order shown in the list.
const symbols = [
  'M-134 -100 H134 V100 H-134 Z M-134 -46 H134 M-48 -46 V100 M-96 -73 h2 M-62 -73 h2',
  'M-112 -142 L126 5 L38 24 L97 117 L36 150 L-20 52 L-87 120 Z',
  'M0 -145 L126 -73 V73 L0 145 L-126 73 V-73 Z M-126 -73 L0 0 L126 -73 M0 0 V145',
  'M-136 -94 L-40 0 L-136 94 M-6 94 H142',
]

function drawSymbol(ctx, index) {
  const light = ctx.createRadialGradient(256, 256, 12, 256, 256, 340)
  light.addColorStop(0, '#136464')
  light.addColorStop(1, '#050b13')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, 512, 512)
  ctx.save()
  ctx.translate(256, 256)
  ctx.strokeStyle = '#7affeb'
  ctx.lineWidth = 5
  ctx.strokeRect(-246, -246, 492, 492)
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i === index ? '#fff1af' : '#337578'
    ctx.fillRect(48 * i - 88, 197, 32, 10)
  }
  ctx.lineWidth = 18
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.shadowColor = '#21ffdb'
  ctx.shadowBlur = 34
  ctx.strokeStyle = '#eafff8'
  ctx.stroke(new Path2D(symbols[index]))
  ctx.restore()
}

export function processor(material) {
  const group = new T.Group()
  group.userData.action = 'technology'
  const gold = material(3)
  const ceramic = material(5)
  const neon = new T.MeshBasicMaterial({ color: 0x70ffe0 })
  function plate(width, depth, z, finish) {
    const body = new T.Mesh(new RoundedBoxGeometry(width, width, depth, 3, 0.09), finish)
    body.position.z = z
    group.add(body)
    return body
  }
  function face(parent, width, z) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 512
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const panel = new T.Mesh(new T.PlaneGeometry(width, width), new T.MeshBasicMaterial({ map }))
    panel.position.z = z
    parent.add(panel)
    return { ctx: canvas.getContext('2d'), map }
  }
  plate(3.14, 0.36, 0, ceramic)
  plate(3.16, 0.045, -0.06, neon)
  plate(3.05, 0.08, 0.17, gold)
  circuitBoard(face(group, 2.94, 0.215).ctx)
  plate(1.86, 0.13, 0.27, ceramic)
  plate(1.79, 0.05, 0.35, neon)
  const die = plate(1.71, 0.2, 0.45, gold)
  const screen = face(die, 1.56, 0.105)

  // Folded leads wrap around the ceramic housing. Batch them into one draw.
  const leads = new T.InstancedMesh(new T.BoxGeometry(), gold, 4 * 15 * 3)
  const pin = new T.Object3D()
  let count = 0
  for (let side = 0; side < 4; side++) {
    const angle = (side * Math.PI) / 2
    for (let i = -7; i <= 7; i++) {
      for (const [y, z, height, depth] of [
        [1.64, 0.045, 0.21, 0.08],
        [1.74, -0.14, 0.08, 0.44],
        [1.84, -0.35, 0.28, 0.08],
      ]) {
        pin.position.set(i * 0.172, y, z).applyAxisAngle(new T.Vector3(0, 0, 1), angle)
        pin.rotation.z = angle
        pin.scale.set(0.098, height, depth)
        pin.updateMatrix()
        leads.setMatrixAt(count++, pin.matrix)
      }
    }
  }
  group.add(leads)
  const back = plate(2, 0.12, -0.2, material(1, 0.12))
  back.rotation.y = Math.PI
  let selected, changed
  function update(layer, t, still) {
    if (selected !== layer) {
      changed = selected === undefined ? -Infinity : t
      selected = layer
      drawSymbol(screen.ctx, layer)
      screen.map.needsUpdate = true
    }
    const pulse = still ? 0 : Math.sin(Math.PI * Math.min(1, (t - changed) / 0.55))
    die.position.z = 0.45 + pulse * 0.24
    return [0.25 + 0.09 * Math.cos(t * 0.63), -0.36 + 0.23 * Math.sin(t * 0.52), -0.21 + pulse * 0.13]
  }
  return { group, update }
}
