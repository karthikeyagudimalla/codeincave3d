import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const turn = Math.PI * 2

function add(parent, shape, finish, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(shape, finish)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

function box(parent, finish, w, h, d, x, y, z, radius = 0.05) {
  return add(parent, new RoundedBoxGeometry(w, h, d, 2, radius), finish, x, y, z)
}

function ring(parent, finish, radius, width, y, z = 0) {
  return add(parent, new T.TorusGeometry(radius, width, 10, 80), finish, 0, y, z)
}

function prism(parent, finish, points, depth, bevel, z) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  return add(
    parent,
    new T.ExtrudeGeometry(shape, {
      depth,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 3,
    }),
    finish,
    0,
    0,
    z,
  )
}

function repeat(parent, geometry, finish, count, place) {
  const instances = new T.InstancedMesh(geometry, finish, count)
  const part = new T.Object3D()
  for (let i = 0; i < count; i++) {
    place(part, i)
    part.updateMatrix()
    instances.setMatrixAt(i, part.matrix)
  }
  parent.add(instances)
}

function laptop({ ink, alloy, gold, light, lilac }) {
  const object = new T.Group()
  const lid = new T.Group()
  lid.position.set(0, 0.26, -0.72)
  lid.rotation.x = -0.12
  object.add(lid)
  box(lid, alloy, 3.92, 2.56, 0.16, 0, 0, 0, 0.1)
  box(lid, gold, 3.9, 2.54, 0.036, 0, 0, 0.07)
  box(lid, ink, 3.84, 2.48, 0.045, 0, 0, 0.1)
  box(lid, alloy, 3.62, 2.18, 0.025, 0, -0.02, 0.125)
  // Browser chrome and a dimensional code mark on the display.
  box(lid, lilac, 3.6, 0.012, 0.012, 0, 0.81, 0.146)
  for (let i = 0; i < 3; i++)
    add(lid, new T.SphereGeometry(0.046, 12, 8), i ? lilac : light, -1.59 + i * 0.17, 0.94, 0.15)
  for (const side of [-1, 1]) {
    const shape = [
      [-0.56, 0.42],
      [-1.12, 0],
      [-0.56, -0.42],
      [-0.48, -0.3],
      [-0.88, 0],
      [-0.48, 0.3],
    ]
    const mark = prism(lid, light, shape, 0.05, 0.018, 0.15)
    mark.rotation.z = side > 0 ? Math.PI : 0
    mark.position.y = -0.12
  }
  box(lid, light, 0.16, 1.26, 0.09, 0, -0.12, 0.18).rotation.z = -0.34
  box(object, alloy, 3.96, 0.18, 2.26, 0, -1.09, 0.31, 0.09)
  box(object, gold, 3.91, 0.045, 2.21, 0, -1.025, 0.31)
  box(object, ink, 3.87, 0.05, 2.17, 0, -0.987, 0.31)
  repeat(object, new RoundedBoxGeometry(0.24, 0.055, 0.17, 1, 0.025), alloy, 52, (part, i) => {
    part.position.set(((i % 13) - 6) * 0.27, -0.94, -0.46 + Math.floor(i / 13) * 0.205)
  })
  box(object, lilac, 1.1, 0.012, 0.43, 0, -0.952, 1)
  box(object, ink, 1.06, 0.013, 0.39, 0, -0.946, 1)
  object.rotation.set(0.38, -0.38, -0.09, 'ZXY')
  return object
}

function bulb({ ink, gold, light, lilac }) {
  const object = new T.Group()
  const outline = new T.SplineCurve(
    [
      [0.52, -0.99],
      [0.62, -0.62],
      [1.12, 0.05],
      [1.22, 0.62],
      [1.05, 1.22],
      [0.58, 1.65],
      [0, 1.8],
    ].map(([r, y]) => new T.Vector2(r, y)),
  )
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 n,v,core;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;
        v=-p.xyz;
        core=(modelViewMatrix*vec4(0.,.52,0.,1.)).xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `varying vec3 n,v,core;
      void main(){
        vec3 N=normalize(n), V=normalize(v);
        float rim=pow(1.-abs(dot(N,V)),2.);
        float shine=pow(max(0.,dot(reflect(-V,N),normalize(vec3(-.85,.5,.24)))),22.);
        float glow=exp(-3.5*pow(length(cross(core,V)),2.));
        vec3 color=mix(vec3(.33,.18,.55),vec3(1.,.77,.34),rim)+shine;
        color+=vec3(2.95,1.32,.09)*glow;
        gl_FragColor=vec4(color,.21+rim*1.5+shine*.8);
      }`,
  })
  add(object, new T.LatheGeometry(outline.getPoints(42), 64), glass)
  const wire = new T.CatmullRomCurve3(
    Array.from({ length: 105 }, (_, i) => {
      const f = i / 104
      return new T.Vector3(
        (f - 0.5) * 1.07,
        0.52 + 0.16 * Math.sin(f * turn * 6),
        0.14 * Math.cos(f * turn * 6),
      )
    }),
  )
  add(object, new T.TubeGeometry(wire, 125, 0.038, 8), new T.MeshBasicMaterial({ color: 0xfff6d5 }))
  for (const side of [-1, 1]) {
    box(object, gold, 0.052, 1.61, 0.052, side * 0.36, -0.25, 0.14).rotation.z = -side * 0.22
  }
  add(object, new T.CylinderGeometry(0.55, 0.4, 0.87, 48), ink, 0, -1.36)
  for (let i = 0; i < 5; i++)
    ring(object, i === 0 ? light : gold, 0.56 - i * 0.033, 0.084, -0.96 - i * 0.19).rotation.x =
      Math.PI / 2
  add(object, new T.SphereGeometry(0.3, 24, 16), gold, 0, -1.76).scale.y = 0.68
  repeat(object, new RoundedBoxGeometry(0.066, 0.38, 0.066, 2, 0.033), lilac, 9, (part, i) => {
    const a = (i - 4) * 0.48
    part.position.set(1.73 * Math.sin(a), 0.56 + 1.73 * Math.cos(a), 0)
    part.rotation.z = -a
    part.scale.y = i % 2 ? 0.57 : 1
  })
  object.rotation.z = -0.19
  object.position.y = -0.12
  return object
}

function chain({ gold, alloy, lilac }) {
  const object = new T.Group()
  // Two closed stadium curves, turned through 90 degrees so they interlock.
  const points = []
  for (const side of [1, -1]) {
    for (let i = 0; i <= 24; i++) {
      const a = (Math.PI * i) / 24
      points.push(new T.Vector3(side * 0.75 * Math.cos(a), side * (0.61 + 0.75 * Math.sin(a)), 0))
    }
  }
  const curve = new T.CatmullRomCurve3(points, true)
  const tube = new T.TubeGeometry(curve, 120, 0.235, 20, true)
  const thread = new T.TubeGeometry(curve, 120, 0.031, 8, true)
  for (const side of [-1, 1]) {
    const link = new T.Group()
    link.position.y = side * 0.92
    link.rotation.y = (side * Math.PI) / 4
    object.add(link)
    add(link, tube, side === 1 ? gold : alloy)
    for (const z of [-0.231, 0.231]) add(link, thread, side === 1 ? alloy : lilac, 0, 0, z)
  }
  object.rotation.z = -0.76
  return object
}

function compass({ ink, gold, alloy, lilac, light }) {
  const object = new T.Group()
  ring(object, gold, 0.31, 0.067, 2.02)
  box(object, gold, 0.35, 0.24, 0.28, 0, 1.81, 0)
  add(object, new T.CylinderGeometry(1.78, 1.78, 0.42, 80), alloy).rotation.x = Math.PI / 2
  add(object, new T.CylinderGeometry(1.67, 1.67, 0.43, 80), ink).rotation.x = Math.PI / 2
  for (const z of [-0.19, 0.19]) ring(object, gold, 1.76, 0.09, 0, z)
  ring(object, light, 1.62, 0.018, 0, 0.228)
  ring(object, gold, 1.28, 0.018, 0, 0.23)
  repeat(object, new T.BoxGeometry(), lilac, 60, (part, i) => {
    const a = (turn * i) / 60
    part.rotation.z = -a
    part.position.set(1.46 * Math.sin(a), 1.46 * Math.cos(a), 0.228)
    part.scale.set(i % 5 ? 0.022 : 0.052, i % 5 ? 0.11 : 0.23, 0.02)
  })
  for (let i = 0; i < 8; i++) {
    const tip = i % 2 ? 0.86 : 1.24
    prism(
      object,
      alloy,
      [
        [0, tip],
        [0.13, 0],
        [-0.13, 0],
      ],
      0.022,
      0.008,
      0.236,
    ).rotation.z = (i * Math.PI) / 4
  }
  const needle = new T.Group()
  object.add(needle)
  for (const side of [-1, 1]) {
    const blade = prism(
      needle,
      side === 1 ? light : lilac,
      [
        [0, 1.36],
        [-0.32, 0],
        [0.32, 0],
      ],
      0.055,
      0.025,
      0.32,
    )
    const facet = prism(
      needle,
      side === 1 ? gold : alloy,
      [
        [0, 1.36],
        [0, 0],
        [0.32, 0],
      ],
      0.04,
      0.012,
      0.36,
    )
    blade.rotation.z = facet.rotation.z = side === 1 ? 0 : Math.PI
  }
  add(object, new T.SphereGeometry(0.205, 32, 16), gold, 0, 0, 0.426)
  object.position.y = -0.15
  object.rotation.set(0.15, -0.31, 0.11)
  object.userData.animate = (t) => {
    needle.rotation.z = -0.64 + 0.18 * Math.sin(t * 1.8)
  }
  return object
}

function growth({ alloy, gold, light, lilac }) {
  const object = new T.Group()
  box(object, gold, 3.8, 0.14, 1.12, 0, -1.46, 0)
  box(object, alloy, 3.9, 0.16, 1.2, 0, -1.58, 0)
  const bars = [0.51, 1.04, 1.46, 2.07].map((height, i) => {
    const column = new T.Group()
    column.position.set((i - 1.5) * 0.88, -1.39, 0)
    object.add(column)
    box(column, alloy, 0.68, height, 0.76, 0, height * 0.5, 0)
    box(column, i === 3 ? light : lilac, 0.68, 0.08, 0.76, 0, height, 0)
    box(column, gold, 0.68, 0.065, 0.76, 0, 0.06, 0)
    return column
  })
  const arrow = [
    [-1.9, -0.08],
    [-0.64, 0.99],
    [-0.08, 0.76],
    [1.14, 1.72],
    [0.85, 1.97],
    [1.78, 2.09],
    [1.57, 1.16],
    [1.33, 1.49],
    [-0.04, 0.39],
    [-0.6, 0.63],
    [-1.74, -0.3],
  ]
  prism(object, gold, arrow, 0.19, 0.035, 0)
  prism(object, light, arrow, 0.025, 0.007, 0.22)
  object.position.y = -0.15
  object.rotation.set(0.17, -0.35, 0)
  object.userData.animate = (t) =>
    bars.forEach((bar, i) => {
      bar.scale.y = 1 + 0.045 * Math.sin(t * 1.5 - i)
    })
  return object
}

export function faqModels(material) {
  const finishes = {
    ink: material(5),
    alloy: material(6),
    gold: material(3),
    light: new T.MeshBasicMaterial({ color: 0xffc458 }),
    lilac: new T.MeshBasicMaterial({ color: 0xd8caff }),
  }
  const group = new T.Group()
  const models = [laptop, bulb, chain, compass, growth].map((build) => build(finishes))
  group.add(...models)
  // Keep a continuous tap target through the glass, chain links and gaps between bars.
  group.add(new T.Mesh(new T.SphereGeometry(1.96, 16, 12), new T.MeshBasicMaterial({ visible: false })))
  group.userData.action = 'faq'
  let current = -1,
    start = 0
  return {
    group,
    select(index, t, still) {
      if (current !== index) {
        current = index
        start = t
        models.forEach((model, i) => {
          model.visible = i === index
        })
      }
      const reveal = still ? 0 : Math.max(0, 1 - (t - start) / 0.55) ** 3
      const model = models[index]
      model.userData.animate?.(t)
      model.scale.setScalar(1 - 0.39 * reveal)
      return [0.04 * Math.sin(t * 0.64), 0.19 * Math.sin(t * 0.58) + reveal * 1.4, 0]
    },
  }
}
