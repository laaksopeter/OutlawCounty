import { T, PI, Batch, canvas } from './art.js'
import { town, ground, spring, dist, hide, camp, rng } from './geo.js'
function smoke(scene) {
  const stacks = town
    .filter(({ i }) => [0, 3, 5, 6].includes(i))
    .map(({ i, s, z }) => [s * 12.23, i === 5 ? 7.15 : 9.72, z + 3.54])
  stacks.push([camp.x, 1.1, camp.z], [hide.x, 1.1, hide.z])
  const material = new T.MeshLambertMaterial({
    color: 0xc8ab9b,
    transparent: true,
    depthWrite: false,
    opacity: 0.16,
  })
  const puff = new T.InstancedMesh(new T.IcosahedronGeometry(1), material, stacks.length * 7)
  puff.frustumCulled = false
  scene.add(puff)
  const matrix = new T.Matrix4()
  return (time, p) => {
    let k = 0
    for (const [x, y, z] of stacks) {
      if (Math.hypot(p.x - x, p.z - z) > 75) continue
      for (let i = 0; i < 7; i++) {
        const t = (time * 0.178 + i / 7 + Math.abs(z)) % 1
        const s = (0.17 + t * 1.2) * (1 - Math.pow(t, 4))
        puff.setMatrixAt(
          k++,
          matrix
            .makeScale(s * 1.3, s, s)
            .setPosition(x + 4.3 * t * t + 0.16 * Math.sin(time * 0.84 + i), y + t * 6, z + t * 0.74),
        )
      }
    }
    puff.count = k
    puff.instanceMatrix.needsUpdate = true
  }
}
function hawks(scene) {
  const b = new Batch()
  for (const k of [-1, 1]) {
    b.oval(0.46 * k, 0.13, 0, 1.08, 0.105, 0.45, 0x3f2332, 0, 0, k * 0.21)
    b.oval(1.12 * k, 0.155, 0.08, 0.64, 0.079, 0.339, 0x342530, 0, -k * 0.27, -k * 0.21)
  }
  b.oval(0, 0, 0, 0.36, 0.27, 0.96, 0x382433)
  b.oval(0, -0.022, 0.43, 0.49, 0.095, 0.32, 0xa55a36)
  const bird = b.mesh(scene, 0, 0, 0, false)
  const flock = new T.InstancedMesh(bird.geometry, new T.MeshBasicMaterial({ color: 0x362435 }), 8)
  scene.remove(bird)
  scene.add(flock)
  flock.frustumCulled = false
  const pose = new T.Object3D()
  return (t, night, quality) => {
    flock.visible = night < 0.49
    flock.count = quality === 0 ? 3 : 8
    for (let i = 0; i < flock.count; i++) {
      const a = t * (0.16 + (i % 3) * 0.018) + i * 2.3
      const x = i < 3 ? 4 : i < 6 ? 54 : -65,
        z = i < 3 ? -47 : i < 6 ? 38 : -23
      pose.position.set(
        x + Math.sin(a) * 21,
        12 + 1.8 * i + Math.cos(a * 2) * 1.4,
        z + Math.cos(a) * 21,
      )
      pose.rotation.set(0.04, a - PI / 2, 0.19 + Math.sin(a * 3) * 0.26, 'YXZ')
      pose.updateMatrix()
      flock.setMatrixAt(i, pose.matrix)
    }
    flock.instanceMatrix.needsUpdate = true
  }
}
function tumbleweed(scene) {
  const r = rng(39002),
    positions = []
  for (let i = 0; i < 36; i++) {
    let last = [0, 0, 0]
    const a = r() * PI * 2,
      z = r() * 2 - 1,
      q = Math.sqrt(1 - z * z)
    for (let k = 0; k < 3; k++) {
      const h = (k + 1) * 0.16
      const tip = [
        Math.sin(a) * q * h + r() * 0.16 - 0.08,
        z * h + r() * 0.12 - 0.06,
        Math.cos(a) * q * h + r() * 0.14 - 0.07,
      ]
      positions.push(...last, ...tip)
      if (k) positions.push(...last, tip[0] + r() * 0.33 - 0.16, tip[1] - 0.18, tip[2] + 0.11)
      last = tip
    }
  }
  const geo = new T.BufferGeometry().setAttribute(
    'position',
    new T.Float32BufferAttribute(positions, 3),
  )
  const brush = new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0x935324 }))
  scene.add(brush)
  return (t, p) => {
    const x = ((t * 2.52 + 3) % 63) - 31,
      z = 32.8 + 1.37 * Math.sin(t * 0.64)
    brush.visible = Math.hypot(x - p.x, z - p.z) < 42
    brush.position.set(x, ground(x, z) + 0.41 + 0.27 * Math.abs(Math.sin(t * 4)), z)
    brush.rotation.set(t * 0.4, 0, -x * 2.32)
  }
}
function sparks(scene) {
  const c = canvas(32, 32),
    glow = c.createRadialGradient(16, 16, 0, 16, 16, 16)
  glow.addColorStop(0, '#fffadd')
  glow.addColorStop(0.17, '#ffce76')
  glow.addColorStop(0.3, '#ffac4755')
  glow.addColorStop(1, '#ff8c2400')
  c.fillStyle = glow
  c.fillRect(0, 0, 32, 32)
  const pos = new T.BufferAttribute(new Float32Array(48 * 3), 3)
  const points = new T.Points(
    new T.BufferGeometry().setAttribute('position', pos),
    new T.PointsMaterial({
      map: new T.CanvasTexture(c.canvas),
      size: 0.49,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  points.frustumCulled = false
  scene.add(points)
  return (t, p, night) => {
    const atSpring = dist(p, spring) < 34
    const campfire = dist(p, camp) < 27 ? camp : dist(p, hide) < 27 ? hide : null
    points.visible = !!campfire || (atSpring && night > 0.23)
    if (!points.visible) return
    const n = campfire ? 23 : 48
    points.geometry.setDrawRange(0, n)
    for (let i = 0; i < n; i++) {
      const s = (t * 0.53 + i * 0.137) % 1
      if (campfire)
        pos.setXYZ(
          i,
          campfire.x + (s + 0.4) * Math.sin(i + t) * 0.62,
          0.68 + 2.1 * s,
          campfire.z + Math.cos(t + i * 82) * 0.48,
        )
      else
        pos.setXYZ(
          i,
          spring.x + Math.sin(i * 1.8) * 12 + Math.cos(t + i),
          1.32 + Math.sin(i * 3.3 + t * 0.73),
          spring.z + Math.cos(i * 3.12) * 7.64 + 1.6 * Math.sin(i + t * 0.71),
        )
    }
    pos.needsUpdate = true
  }
}
export function motion(scene) {
  const flue = smoke(scene),
    birds = hawks(scene),
    weed = tumbleweed(scene),
    lights = sparks(scene)
  return (w, p, night, quality) => {
    flue(w.time, p)
    birds(w.time, night, quality)
    weed(w.time, p)
    lights(w.time, p, night)
  }
}
