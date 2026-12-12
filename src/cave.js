import * as T from 'three'
import { cursorLighting } from './material'
import { createPassage } from './entrance'

// World-space texture projection keeps strata aligned across adjacent boulders.
const vertex = `
varying vec3 world;
varying vec3 local;
void main(){
  local = position;
  vec4 p = vec4(position,1.);
  #ifdef USE_INSTANCING
    p = instanceMatrix*p;
  #endif
  world=(modelMatrix*p).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

const stone = `
${cursorLighting}
varying vec3 world;
uniform sampler2D slate;
uniform float polished;
uniform vec3 tint;
void main(){
  vec3 p=world;
  vec3 V = normalize(cameraPosition-p);
  vec3 dx = dFdx(p), dy=dFdy(p);
  vec3 N = normalize(cross(dx,dy));
  vec3 w = pow(abs(N),vec3(5.));
  w/=dot(w,vec3(1.));
  vec3 uv=p*(.23+polished*.26);
  float h = dot(w,vec3(texture2D(slate,uv.zy).r,texture2D(slate,uv.xz).r,texture2D(slate,uv.xy).r));
  vec3 a = cross(dy,N), b = cross(N,dx);
  float det = dot(dx,a);
  vec3 n = normalize(abs(det)*N - sign(det)*(.038-polished*.032)*(a*dFdx(h)+b*dFdy(h)));
  float depth=mod(p.z,24.)-12.;
  vec3 source=vec3(-p.x,3.2-p.y,-depth);
  vec3 L=normalize(source);
  float d=length(source);
  float ao=.18+2.8*h*h;
  float attenuation=12./(5.+d*d);
  vec3 H=normalize(V+L);
  float hot=pow(max(0.,dot(n,H)),12.);
  float cold=pow(max(0.,dot(n,normalize(vec3(-.5,.74,-.4)+V))),16.);
  float side=max(0.,dot(n,L));
  vec3 result=vec3(.022,.024,.029)*ao;
  result+=vec3(.44,.56,.7)*(.045*(n.y+1.)+cold*.34)*ao;
  result+=tint*(.07+side*.56+hot*1.85)*attenuation*ao;
  result+=illuminate(n,V)*ao;
  float haze=smoothstep(3.,21.,length(p-cameraPosition));
  float air=exp(-.043*dot(p.xy-vec2(0.,3.),p.xy-vec2(0.,3.)));
  result+=haze*tint*(.07+air*.45);
  result=mix(result,vec3(.026,.023,.02),smoothstep(18.,28.,cameraPosition.z-p.z));
  gl_FragColor=vec4(result,1.);
}`

// Ripples scatter the reflection of the nearest gateway across the channel.
const pool = `
varying vec3 world;
uniform float clock;
uniform sampler2D slate;
uniform vec3 tint;
void main(){
  vec2 p=world.xz;
  float wave = texture2D(slate,p*vec2(.33,1.7)+clock*.016).r;
  wave+=texture2D(slate,p*vec2(.07,.4)-clock*.023).r*.66;
  float e=abs(abs(p.x)-3.6+1.1*(wave-.54));
  float light=exp(-e*1.5)*smoothstep(.36,.93,wave)+.34*exp(-abs(p.x)*.53)*wave;
  vec3 c=vec3(.055,.059,.066)*wave+tint*light*1.6;
  gl_FragColor=vec4(c*(1.-smoothstep(7.,21.,cameraPosition.z-p.y)),1.);
}`

const mist = `
varying vec3 local,world;
uniform sampler2D smoke;
uniform float clock, gateway;
uniform vec3 tint;
void main(){
  vec2 p=local.xy;
  float dist = cameraPosition.z-world.z;
  vec2 uv = p*.016 + vec2(.001,-.001)*clock;
  float cloud = texture2D(smoke,uv*.11).r*.45+texture2D(smoke,uv*.24).r*.25+
    texture2D(smoke,uv*.56).r*.18+texture2D(smoke,uv*1.22).r*.12;
  float rays=texture2D(smoke,vec2((p.x-p.y*.43)*.014,.5)).r;
  float light = exp(-.042*dot(p,p));
  float portal=exp(-.19*dot(p+vec2(0.,2.62),p+vec2(0.,2.62)));
  float strength=light*(.045+cloud*.42+rays*.18)+gateway*portal*(.19+cloud*.85);
  vec3 color=tint*strength + vec3(1.,.88,.56)*gateway*portal*.23;
  gl_FragColor=vec4(color,smoothstep(3.,12.,dist)*(1.-smoothstep(19.,29.,dist)));
}`

const halo = `
varying vec3 local,world;
uniform vec3 tint;
uniform float gateway,clock;
void main(){
  vec2 p=local.xy;
  float tri=max(.866025*abs(p.x)+.5*p.y-1.8,-p.y-2.6);
  float circle=length(p)-3.28;
  float d=abs(mix(circle,tri,gateway));
  float intensity=.87*exp(-d*18.)+.51*exp(-d*4.)+.13*exp(-d*.88);
  vec3 c=tint*intensity*(1.+.055*sin(clock*2.));
  gl_FragColor=vec4(c,smoothstep(.1,3.,cameraPosition.z-world.z));
}`

function batch(group, geometry, material, items) {
  const mesh = new T.InstancedMesh(geometry, material, items.length)
  const obj = new T.Object3D()
  items.forEach(([x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0], i) => {
    obj.position.set(x, y, z)
    obj.scale.set(sx, sy, sz)
    obj.rotation.set(rx, ry, rz)
    obj.updateMatrix()
    mesh.setMatrixAt(i, obj.matrix)
  })
  group.add(mesh)
  return mesh
}

function cliffShape() {
  const geo = new T.DodecahedronGeometry(1, 1)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const r = 1 + 0.21 * Math.sin(x * 17 + y * 9 + z * 6) + 0.08 * Math.cos(z * 19 - y * 28)
    pos.setXYZ(i, x * r + y * 0.25, y * r, z * r)
  }
  return geo
}

function cliffs(group, geo, material, seed) {
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const parts = []
  for (let side of [-1, 1]) {
    for (let j = 0; j < 29; j++) {
      const z = j * 0.92 - 13
      const s = 1 + random()
      parts.push([
        side * (8 + random() * 2),
        2 + random() * 3,
        z,
        2.7,
        4 * s,
        2.7,
        random(),
        random(),
        side * random() * 0.4,
      ])
      parts.push([
        side * (4 + random() * 3),
        -0.6,
        z,
        1.8,
        1 + random() * 2.6,
        1.75,
        random(),
        random(),
        random(),
      ])
      parts.push([
        side * (1 + random() * 5),
        10.7 + random() * 1.8,
        z,
        3.5,
        1.9,
        2.7,
        random() * 0.45,
        random(),
        random() * 0.7,
      ])
      for (let k = 0; k < 5; k++) {
        const size = 0.12 + random() ** 3 * 1.4
        parts.push([
          side * (1.83 + random() * 4.3),
          -0.04,
          z + random(),
          size,
          size * 0.75,
          size,
          random(),
          random(),
          random(),
        ])
      }
    }
  }
  batch(group, geo, material, parts)
}

function stairs(group, materials) {
  const steps = [],
    trim = []
  for (let i = 0; i < 21; i++) {
    const y = 0.02 + i * 0.064,
      z = 8.8 - i * 0.41
    steps.push([0, y - 0.17, z, 3.04, 0.34, 0.435])
    for (let side of [-1, 1]) {
      steps.push([side * 1.63, y - 0.095, z, 0.26, 0.46, 0.432])
      trim.push([side * 1.59, y + 0.14, z, 0.035, 0.013, 0.395])
    }
  }
  steps.push([0, 0.64, -1.6, 8.2, 1.36, 4.05])
  batch(group, materials.box, materials.block, steps)
  batch(group, materials.box, materials.gold, trim)
}

function gate(group, m) {
  // Triangular rails meet at the same angle as the emissive field.
  const rails = [],
    lights = []
  for (const side of [-1, 1]) {
    rails.push([side * 1.96, 4.57, 0, 0.39, 7.65, 0.76, 0, 0, (side * Math.PI) / 6])
    lights.push([side * 1.79, 4.5, 0.4, 0.082, 7.26, 0.04, 0, 0, (side * Math.PI) / 6])
    lights.push([side * 1.96, 4.73, 0.4, 0.017, 7.84, 0.04, 0, 0, (side * Math.PI) / 6])
    lights.push([side * 1.79, 4.5, -0.36, 0.052, 7.24, 0.04, 0, 0, (side * Math.PI) / 6])
    for (let j = 0; j < 54; j++) {
      if (j % 7 === 2) continue
      lights.push([
        side * (1.955 + (27 - j) * 0.067),
        4.59 + (j - 27) * 0.116,
        0.4,
        0.082,
        0.012,
        0.02,
        0,
        0,
        (side * Math.PI) / 6,
      ])
    }
  }
  lights.push([0, 1.4, 0.4, 7.19, 0.059, 0.05])
  batch(group, m.box, m.block, rails)
  batch(group, m.box, m.gold, lights)
  const echoes = []
  for (let step = 1; step <= 3; step++) {
    for (const side of [-1, 1]) {
      echoes.push([side * 1.79, 4.5, -3.35 * step, 0.044, 7.24, 0.045, 0, 0, (side * Math.PI) / 6])
    }
  }
  batch(group, m.box, m.echo, echoes)
}

function explorer(group, m) {
  const body = new T.Group()
  body.position.set(0, 1.33, 1.1)
  const fabric = new T.MeshBasicMaterial({ color: 0x100e0c })
  const part = (geo, x, y, angle = 0, mat = fabric) => {
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(x, y, 0)
    mesh.rotation.z = angle
    body.add(mesh)
    return mesh
  }
  part(new T.SphereGeometry(0.083, 14, 12), 0, 0.89).scale.y = 1.19
  part(new T.CylinderGeometry(0.16, 0.104, 0.36, 12), 0, 0.635)
  part(new T.CylinderGeometry(0.109, 0.16, 0.22, 12), 0, 0.4)
  for (const side of [-1, 1]) {
    part(new T.CapsuleGeometry(0.04, 0.32, 6, 10), side * 0.165, 0.608, side * 0.19)
    part(new T.CylinderGeometry(0.062, 0.036, 0.44, 9), side * 0.081, 0.22, side * 0.105)
    part(m.box, side * 0.104, 0.026).scale.set(0.09, 0.052, 0.15)
  }
  part(m.box, 0, 0.725, 0, m.gold).scale.set(0.038, 0.012, 0.03)
  body.children.at(-1).position.z = 0.154
  group.add(body)
}

export function createCave(scene, uniforms, entranceMetal, roomCount) {
  const { clock, grain, tint, slate, cursorLight } = uniforms
  const basic = { clock, tint, slate, smoke: grain, cursorLight }
  const shader = (fragmentShader, extra = {}, glow = false) =>
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader,
      uniforms: { ...basic, ...extra },
      ...(glow ? { transparent: true, depthWrite: false, blending: T.AdditiveBlending } : {}),
    })
  const m = {
    stone: shader(stone, { polished: { value: 0 } }),
    block: shader(stone, { polished: { value: 1 } }),
    gold: new T.MeshBasicMaterial({ color: 0xffe4a3 }),
    echo: new T.MeshBasicMaterial({ color: 0xffb856, transparent: true, opacity: 0.58 }),
    pool: shader(pool),
    box: new T.BoxGeometry(),
    rock: cliffShape(),
  }
  const chambers = []
  for (let i = 0; i < roomCount; i++) {
    const group = new T.Group()
    group.position.z = -12 - 24 * i
    scene.add(group)
    const gateway = { value: i === 0 || i === roomCount - 1 ? 1 : 0 }
    cliffs(group, m.rock, m.stone, 724 + i * 173)
    const water = new T.Mesh(new T.PlaneGeometry(28, 24), m.pool)
    water.rotation.x = -Math.PI / 2
    group.add(water)
    const air = new T.Mesh(new T.PlaneGeometry(30, 20), shader(mist, { gateway }, true))
    air.position.set(0, 4, -2.4)
    group.add(air)
    const aura = new T.Mesh(new T.PlaneGeometry(16, 16), shader(halo, { gateway }, true))
    aura.position.set(0, 4, 0.46)
    group.add(aura)
    if (gateway.value) {
      stairs(group, m)
      gate(group, m)
      if (!i) explorer(group, m)
    } else {
      for (const [radius, width, z, mat] of [
        [3.39, 0.128, -0.15, m.block],
        [3.28, 0.026, 0, m.gold],
        [3.53, 0.008, 0.01, m.gold],
      ]) {
        const ring = new T.Mesh(new T.TorusGeometry(radius, width, 10, 128), mat)
        ring.position.set(0, 4, z)
        group.add(ring)
      }
      batch(group, m.box, m.block, [
        [0, 0.24, 0, 5, 0.6, 3.6],
        [0, 0.59, 0, 4, 0.14, 3.05],
      ])
      batch(group, m.box, m.gold, [[0, 0.55, 0, 4.05, 0.03, 3.08]])
    }
    chambers.push(group)
  }
  let passage
  if (entranceMetal) {
    const entry = new T.Group()
    entry.position.z = 12
    scene.add(entry)
    cliffs(entry, m.rock, m.stone, 2135)
    const water = new T.Mesh(new T.PlaneGeometry(28, 24), m.pool)
    water.rotation.x = -Math.PI / 2
    entry.add(water)
    const ring = { gateway: { value: 0 } }
    passage = createPassage(
      entry,
      m,
      entranceMetal,
      new T.Mesh(new T.PlaneGeometry(30, 20), shader(mist, ring, true)),
      new T.Mesh(new T.PlaneGeometry(16, 16), shader(halo, ring, true)),
    )
  }
  return { rooms: chambers, passage }
}
