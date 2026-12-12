import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { demos } from './content'
import { buildModels, debris } from './models'
import { faqModels } from './faqModels'
import { processor } from './processor'

function display(material) {
  const terminal = new T.Group()
  const bezel = new T.Mesh(new RoundedBoxGeometry(5.45, 3.84, 0.25, 4, 0.12), material(5))
  const canvas = document.createElement('canvas')
  canvas.width = 1152
  canvas.height = 792
  const pen = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const screen = new T.Mesh(new T.PlaneGeometry(5.24, 3.6), new T.MeshBasicMaterial({ map }))
  screen.position.z = 0.134
  terminal.add(bezel, screen)
  let view
  const update = (name) => {
    if (view === name) return
    view = name
    const demo = demos[view]
    const text = (value, x, y, size, color = 'white') => {
      pen.fillStyle = color
      pen.font = '600 ' + size + 'px Arial'
      pen.fillText(value, x, y)
    }
    pen.fillStyle = '#111214'
    pen.fillRect(0, 0, 1152, 792)
    pen.fillStyle = '#222224'
    pen.fillRect(0, 0, 1152, 80)
    for (let i = 0; i < 3; i++) {
      pen.beginPath()
      pen.arc(48 + i * 28, 40, 7, 0, Math.PI * 2)
      pen.fillStyle = i ? '#878383' : '#ffbe50'
      pen.fill()
    }
    text(demo.eyebrow, 164, 49, 24, '#ddd8d2')
    text('CodeInCave', 947, 49, 24, '#ffbe50')
    demo.title.split('\n').forEach((line, i) => text(line, 60, 174 + i * 68, 64))
    ;['In progress', 'Completed', 'In review'].forEach((label, i) => {
      pen.fillStyle = '#222224'
      pen.fillRect(60 + 348 * i, 287, 330, 120)
      text(label, 86 + 348 * i, 329, 24, '#d1c9bc')
      text(['08', '24', '03'][i], 86 + 348 * i, 383, 42)
    })
    demo.bars.forEach((v, i) => {
      pen.fillStyle = v === Math.max(...demo.bars) ? '#ffd485' : '#bb8233'
      pen.fillRect(90 + 148 * i, 702 - v * 2.3, 84, v * 2.3)
      text('MTWTFSS'[i], 121 + 148 * i, 751, 24)
    })
    map.needsUpdate = true
  }
  return { terminal, update }
}

function helix(material) {
  const sculpture = new T.Group()
  const point = (t, side) =>
    new T.Vector3(Math.sin(t * 6.8) * side, (t - 0.5) * 4.6, Math.cos(t * 6.8) * side)
  const light = material(4)
  const strands = []
  for (const side of [-1, 1]) {
    const line = new T.CatmullRomCurve3(Array.from({ length: 81 }, (_, i) => point(i / 80, side)))
    const strand = new T.Mesh(new T.TubeGeometry(line, 100, 0.065, 10), light)
    strands.push(strand)
    sculpture.add(strand)
  }
  const rods = new T.InstancedMesh(new T.CylinderGeometry(0.046, 0.046, 2, 10), material(3), 29)
  const spheres = new T.InstancedMesh(new T.IcosahedronGeometry(0.128, 1), material(5), 58)
  const obj = new T.Object3D()
  for (let i = 0; i < 29; i++) {
    const f = i / 28
    obj.position.set(0, (f - 0.5) * 4.6, 0)
    obj.rotation.set(Math.PI / 2, f * 6.8, 0, 'YXZ')
    obj.updateMatrix()
    rods.setMatrixAt(i, obj.matrix)
    for (let j = 0; j < 2; j++)
      spheres.setMatrixAt(i * 2 + j, new T.Matrix4().setPosition(point(f, j ? 1 : -1)))
  }
  sculpture.add(rods, spheres)
  sculpture.userData.action = 'connect'
  return {
    sculpture,
    join(amount) {
      strands[0].position.x = -0.48 * (1 - amount)
      strands[1].position.x = 0.48 * (1 - amount)
      rods.scale.setScalar(0.82 + 0.18 * amount)
      spheres.scale.setScalar(0.82 + 0.18 * amount)
    },
  }
}

export function exhibits(rooms, material) {
  const models = buildModels(material)
  const rubble = debris(material)
  const { sculpture: dna, join } = helix(material)
  const { terminal, update } = display(material)
  const questions = faqModels(material)
  const chip = processor(material)
  terminal.userData.action = 'demo'
  const stage = new T.Group()
  const layers = Array.from({ length: 4 }, (_, i) => {
    const layer = new T.Group()
    const slab = new T.Mesh(new RoundedBoxGeometry(2.95, 0.2, 2.95, 3, 0.08), material(5))
    const edge = new T.Mesh(new RoundedBoxGeometry(2.91, 0.12, 2.91, 3, 0.05), material(4))
    edge.position.y = -0.099
    layer.add(slab, edge)
    layer.userData.action = i
    layer.position.y = i - 0.5
    stage.add(layer)
    return layer
  })
  const service = new T.Group()
  service.userData.action = 'service'
  service.add(...models, rubble)
  const objects = [service, dna, stage, terminal, questions.group, chip.group]
  objects.forEach((obj, i) => rooms[i + 1].add(obj))
  let selected = -1,
    start = 0,
    phase = 0,
    connection = 0
  return (progress, t, s, tiltX, tiltY, dt, still) => {
    if (s.service !== selected) {
      selected = s.service
      start = t
    }
    const change = still ? 0 : Math.max(0, 1 - (t - start) * 1.9) ** 3
    models.forEach((obj, i) => (obj.visible = i === selected))
    const item = models[selected]
    item.rotation.set(
      selected === 2 ? -1 : 0.38,
      selected === 2 ? 0.15 : -0.59,
      selected === 2 ? 0.55 : -0.14,
      'ZXY',
    )
    item.rotation.y += change * 1.5
    item.scale.setScalar(1.55 - change * 0.6)
    rubble.scale.setScalar(1.45)
    rubble.rotation.z = t * 0.055
    if (selected === 1)
      item.children.slice(-3).forEach((ring, i) => (ring.rotation.y = i * 0.95 + t * (0.21 + i * 0.07)))
    phase += (s.phase - phase) * (still ? 1 : 1 - Math.exp(-dt * 6))
    connection += (Number(s.connected) - connection) * (still ? 1 : 1 - Math.exp(-dt * 6))
    join(connection)
    layers.forEach((o, i) => {
      o.position.y = (i - 1.5) * 0.92 + Math.tanh((i - phase) * 3) * 0.29
      o.rotation.y = phase * 0.53 + i * 0.1
      o.children[1].visible = s.phase === i
      o.scale.setScalar(1 + 0.14 * Math.exp(-Math.abs(phase - i) * 4))
    })
    update(s.demo)
    const poses = [
      [0, Math.sin(t * 0.5) * 0.15, 0],
      [0, t * 0.37 + connection * Math.PI, -0.42],
      [0.34, -0.69, 0],
      [-0.05, -0.23, -0.05],
      questions.select(s.question, t, still),
      chip.update(s.layer, t, still),
    ]
    objects.forEach((obj, i) => {
      const d = progress - i - 1
      const exit = T.MathUtils.smoothstep(d, 0.06, 0.48)
      const enter = 1 - T.MathUtils.smoothstep(d, -0.87, -0.48)
      obj.visible = Math.abs(d) < 0.87 && exit < 1
      obj.position.set(0, 4 + 0.09 * Math.sin(t * 1.5) + exit * 5, 1)
      obj.scale.setScalar(Math.max(0.001, 1 - exit - enter))
      const [x, y, z] = poses[i]
      obj.rotation.set(x + tiltY, y + tiltX + exit * 2.4 + enter * 1.3, z, 'ZXY')
    })
  }
}
