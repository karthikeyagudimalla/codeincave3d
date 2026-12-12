import * as T from 'three'

// The emblem is made of three independent, bevelled stone pieces. Its light
// follows the cuts in each face as the pieces separate in world space.
function glyph(slash, stone, metal, light) {
  const piece = new T.Group()
  function cut(width, depth, z, bevel, material) {
    const points = slash
      ? [
          [-width, -1.54],
          [width, -1.54],
          [width, 1.54],
          [-width, 1.54],
        ]
      : [
          [-0.71 - width * 1.4, 0],
          [0.53 - width, 0.99],
          [0.53 + width, 0.99 - width * 1.5],
          [-0.71 + width * 1.7, 0],
          [0.53 + width, -0.99 + width * 1.5],
          [0.53 - width, -0.99],
        ]
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    const geometry = new T.ExtrudeGeometry(shape, {
      depth,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
    })
    const mesh = new T.Mesh(geometry, material)
    mesh.position.z = z
    piece.add(mesh)
  }
  cut(0.24, 0.52, -0.33, 0.065, stone)
  cut(0.195, 0.042, 0.245, 0.026, metal)
  cut(0.159, 0.024, 0.294, 0.012, stone)
  cut(0.066, 0.018, 0.32, 0.012, light)

  const glow = new T.Mesh(
    new T.PlaneGeometry(4, 5),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 p;
    void main(){
      p=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `varying vec2 p;
    void main(){
      vec2 a = ${slash ? 'vec2(0.)' : 'vec2(-.71,0.)'};
      vec2 b = ${slash ? 'vec2(0.,1.54)' : 'vec2(.53,.99)'};
      vec2 q=vec2(p.x,abs(p.y))-a;
      vec2 v=b-a;
      float d=length(q-v*clamp(dot(q,v)/dot(v,v),0.,1.));
      vec3 glow=vec3(1.,.46,.055)*(.85*exp(-10.*d)+.24*exp(-2.9*d));
      gl_FragColor=vec4(glow,1.);
    }`,
    }),
  )
  glow.position.z = 0.36
  piece.add(glow)
  return piece
}

export function createPassage(group, m, metal, air, aura) {
  const emblem = new T.Group()
  group.add(emblem, air, aura)
  air.position.set(0, 4, -1.6)
  aura.position.set(0, 4, 0.11)
  const left = glyph(false, m.stone, metal, m.gold)
  const right = left.clone()
  const slash = glyph(true, m.stone, metal, m.gold)
  emblem.add(left, slash, right)

  // A soft shadow masks the distant triangle until the emblem unlocks.
  const veil = new T.Mesh(
    new T.PlaneGeometry(6.8, 6.8),
    new T.ShaderMaterial({
      uniforms: { opacity: { value: 1 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;
        void main(){
          p = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `varying vec2 p;
        uniform float opacity;
        void main(){
          float mask = 1. - smoothstep(1.35, 3.32, length(p));
          gl_FragColor = vec4(.046, .028, .018, opacity * mask);
        }`,
    }),
  )
  veil.position.set(0, 4, 0.5)
  group.add(veil)

  const dial = new T.Group()
  dial.position.y = 4
  group.add(dial)
  const band = new T.Mesh(new T.TorusGeometry(3.38, 0.11, 12, 144), m.block)
  dial.add(band)
  for (let i = 0; i < 3; i++) {
    const rim = new T.Mesh(new T.TorusGeometry(3.28 + i * 0.16, 0.019, 6, 150), i === 0 ? m.gold : metal)
    dial.add(rim)
  }
  const ticks = new T.InstancedMesh(m.box, m.gold, 120)
  const part = new T.Object3D()
  for (let i = 0; i < ticks.count; i++) {
    const a = (2 * Math.PI * i) / ticks.count
    part.position.set(3.45 * Math.cos(a), 3.45 * Math.sin(a), 0.125)
    part.rotation.z = a
    part.scale.set(i % 10 === 0 ? 0.23 : i % 5 === 0 ? 0.12 : 0.05, 0.021, 0.014)
    part.updateMatrix()
    ticks.setMatrixAt(i, part.matrix)
  }
  dial.add(ticks)

  // A winding field of fragments leaves a clear flight path through the centre.
  const fragments = new T.Group()
  fragments.position.y = 4
  group.add(fragments)
  let seed = 735
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (const finish of [m.stone, metal, m.gold]) {
    const sparks = finish === m.gold
    const rocks = new T.InstancedMesh(m.rock, finish, sparks ? 300 : finish === metal ? 60 : 170)
    for (let i = 0; i < rocks.count; i++) {
      const z = 6 - random() * 17
      const a = random() * Math.PI * 2
      const r = (z > 0 ? 3.15 : 2.2) + random() * 2.7
      const size = sparks
        ? 0.008 + random() * 0.016
        : 0.04 + random() ** 3 * (finish === metal ? 0.18 : 0.54)
      part.position.set(Math.cos(a) * r, Math.sin(a) * r, z)
      part.rotation.set(random() * 6, random() * 6, a)
      part.scale.set(0.6, 1, sparks ? 3 : 1.4).multiplyScalar(size)
      part.updateMatrix()
      rocks.setMatrixAt(i, part.matrix)
    }
    fragments.add(rocks)
  }
  // The arch recedes in broken trails of light towards the triangular gate.
  const trails = new T.Group()
  trails.position.y = 4
  group.add(trails)
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    const points = Array.from({ length: 32 }, (_, j) => {
      const u = j / 31
      const angle = a + u * 1.1
      const radius = 3.24 - u * 0.94 + 0.32 * Math.sin(u * 6 + a * 4)
      return new T.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, -u * 11.5)
    })
    const curve = new T.CatmullRomCurve3(points)
    trails.add(new T.Mesh(new T.TubeGeometry(curve, 40, i % 4 === 0 ? 0.014 : 0.006, 5), m.echo))
  }

  return (p, t, mobile) => {
    group.visible = p < 1
    if (!group.visible) return
    veil.visible = p < 0.23
    veil.material.uniforms.opacity.value = 0.98 * (1 - T.MathUtils.smoothstep(p, 0.035, 0.23))
    const open = T.MathUtils.smoothstep(p, 0.035, 0.41)
    const scale = mobile ? 0.81 : 1
    emblem.position.set(0, 4.15 + 0.075 * Math.sin(t * 1.4), 2.3)
    emblem.scale.setScalar(scale)
    emblem.rotation.set(
      0.08 * Math.cos(t * 0.7),
      -0.16 + 0.33 * open + 0.055 * Math.sin(t * 0.8),
      -0.055 + 0.2 * open,
    )
    for (const [side, part] of [
      [-1, left],
      [1, right],
    ]) {
      part.position.set(side * (1.76 + 4.9 * open), side * 0.54 * open, -open * 1.4)
      part.rotation.set(0.12 * open, side * (0.08 + open * 1.48), side === 1 ? Math.PI : 0)
    }
    slash.position.set(0.9 * open, 5.8 * open, 0.18 + open)
    slash.rotation.set(-open * 1.4, 0.28 * open, -0.32 + open * 1.5)
    emblem.visible = p < 0.52
    dial.rotation.z = t * 0.04 + open * 1.85
    fragments.rotation.z = t * 0.025 + p * 1.3
    trails.rotation.z = -p * 1.4
    trails.scale.setScalar(0.96 + 0.04 * open)
  }
}
