import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export function buildModels(material) {
  const models = Array.from({ length: 3 }, () => new THREE.Group())
  const [cube, orbit, stack] = models
  const add = (group, geometry, finish) => {
    const mesh = new THREE.Mesh(geometry, finish)
    group.add(mesh)
    return mesh
  }
  const plate = (group, depth, z, style) => {
    const part = add(group, new RoundedBoxGeometry(2, 2, depth, 4, 0.046), material(style, depth))
    part.position.z = z
    return part
  }
  const hot = material(4)
  const metal = material(3)
  const stone = material(5)
  plate(cube, 0.4, 0.8, 1)
  plate(cube, 1.08, 0, 0)
  plate(cube, 0.4, -0.8, 1)
  for (const z of [-0.57, 0.57]) {
    const core = add(cube, new RoundedBoxGeometry(1.94, 1.94, 0.088, 2, 0.02), hot)
    core.position.z = z
  }

  add(orbit, new THREE.IcosahedronGeometry(0.73, 1), stone)
  orbit.add(
    new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.735, 1)),
      new THREE.LineBasicMaterial({ color: 0xffbc42 }),
    ),
  )
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Group()
    orbit.add(ring)
    const radius = 0.94 + i * 0.23
    add(ring, new THREE.TorusGeometry(radius, 0.076, 16, 100), metal)
    add(ring, new THREE.TorusGeometry(radius - 0.07, 0.018, 8, 100), hot)
    add(ring, new THREE.SphereGeometry(0.12, 20, 20), hot).position.x = radius
    ring.rotation.set(i * 0.74, i * 0.95, 0.42)
  }
  for (let i = -1; i <= 1; i++) {
    const layer = plate(stack, 0.3, i * 0.8, 2)
    layer.rotation.z = i * 0.13
    const lights = add(stack, new RoundedBoxGeometry(1.88, 1.88, 0.22, 3, 0.04), hot)
    lights.position.z = i * 0.8 - 0.095
    lights.rotation.z = i * 0.13
  }
  return models
}

export function debris(material) {
  const stage = new THREE.Group()
  const fragments = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1), material(5), 32)
  const transform = new THREE.Object3D()
  for (let i = 0; i < fragments.count; i++) {
    const a = i * 2.4
    const radius = 1.7 + 0.78 * Math.random()
    transform.position.set(Math.cos(a) * radius, Math.sin(a) * radius * 0.85, -Math.random() * 1.35)
    transform.scale.set(0.6, 1, 0.72).multiplyScalar(0.022 + 0.105 * Math.pow(Math.random(), 3))
    transform.rotation.set(a * 3, a * 5, a * 7)
    transform.updateMatrix()
    fragments.setMatrixAt(i, transform.matrix)
  }
  stage.add(fragments)
  const points = Array.from({ length: 350 }, () => {
    const a = Math.random() * Math.PI * 2
    const rad = Math.random() * 2.65
    return new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, Math.random() * 4 - 2)
  })
  stage.add(
    new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.PointsMaterial({ size: 0.014, color: 0xffc362, transparent: true, opacity: 0.84 }),
    ),
  )
  return stage
}
