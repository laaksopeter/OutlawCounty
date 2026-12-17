import { Batch, T, PI, sign } from './art.js'
import { dist, spring, rng, ground, inSpring } from './geo.js'

// The falling sheet and pool share a clock so every player sees the same current.
function water(parent, uniforms, falls) {
  const material = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `varying vec2 v;
   void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
   varying vec2 v;
   uniform float clock,night,noon;
   uniform vec3 riders[4];
   float hash(vec2 p){
    vec3 k=fract(p.xyx*.1031); k+=dot(k,k.yzx+33.3);
    return fract((k.x+k.y)*k.z);
   }
   void main(){
    vec3 color;
    #ifdef FALLS
     float x=floor(v.x*32.);
     float y=floor((v.y+clock*1.25)*51.);
     float streak=hash(vec2(x,4.));
     float shine=hash(vec2(x,y*.1));
     if(abs(v.x-.5)>.46+.033*sin(y*.4))discard;
     color=mix(vec3(.172,.61,.68),vec3(.77,.954,.94),streak*.8+.2*shine);
     if(streak>.73||v.y<.045||v.y>.94||shine>.92)color=vec3(.886,.987,.981);
    #else
     vec2 p=v*vec2(38.,-16.)+vec2(-11.,8.);
     float lake=length(p/vec2(11.,8.));
     float stream=max(abs(p.y)/2.18,max((p.x-25.)*1.8+1.,(6.-p.x)));
     float edge=min(lake,stream);
     vec2 q=floor(p*vec2(6.,14.))/vec2(6.,14.);
     float wave=sin(7.*q.y+clock*2.+1.25*sin(q.x*1.56+clock)+sin(q.y*2.));
     if(edge>1.+.009*wave)discard;
     float rip=sin(7.*length(q-vec2(0.,-6.5))-clock*4.);
     float noise=hash(floor(q*vec2(.84,4.)));
     float r=.27*wave+.08*rip+.34*noise;
     color=mix(vec3(.048,.365,.388),vec3(.192,.773,.718),.23+.49*edge+r);
     color=mix(color,vec3(.655,.846,.62),smoothstep(.80,1.,edge+.038*wave));
     if(edge>.972+.011*wave||r>.555)color+=vec3(.34,.36,.24);
     if(r>.38 && abs(q.x)<2.4+noise*1.4)color+=vec3(.53,.27,.12)*(1.-noon);
     for(int i=0;i<4;i++){
      if(riders[i].z>0.){
       float radius=length(q-riders[i].xy);
       float rings=smoothstep(.67,.94,sin(radius*10.-clock*6.));
       color+=vec3(.46,.39,.31)*rings*(1.-smoothstep(.4,2.1,radius))*riders[i].z;
      }
     }
     if(length((q-vec2(0.,-6.5))*vec2(.59,1.))<1.2+.31*wave)color=vec3(.91,.99,.963);
    #endif
    color*=mix(vec3(1.),vec3(.45,.56,.72),night);
    gl_FragColor=vec4(color,1.);
   }`,
    defines: falls ? { FALLS: 1 } : {},
  })
  const surface = new T.Mesh(new T.PlaneGeometry(falls ? 3.9 : 38, falls ? 6.2 : 16), material)
  if (falls) {
    surface.position.set(0, 3.08, -6.9)
    surface.rotation.x = -0.14
  } else {
    surface.rotation.x = -PI / 2
    surface.position.set(8, 0.075, 0)
  }
  parent.add(surface)
}
function willow(b, x, z, r) {
  const y = ground(x, z)
  b.rod(x, y - 0.2, z, x + 0.66, y + 3.45, z, 0.55, 0x533027, 7)
  for (let k = 0; k < 6; k++) {
    const a = (k * PI) / 3,
      X = x + 0.57 + Math.sin(a) * 2.05,
      Z = z + Math.cos(a) * 2.05,
      Y = y + 4 + r() * 1.7
    b.rod(x + 0.47, y + 2.3, z, X, Y, Z, 0.23, 0x65402a)
    b.oval(X, Y, Z, 3.89, 2.8, 3.56, 0x48803e)
    b.oval(X, Y + 0.85, Z, 3.23, 1.72, 3.16, 0x87a43d)
    for (let i = 0; i < 9; i++) {
      const t = a + (i - 4) * 0.25,
        h = 1.45 + r() * 2.23
      b.add(
        'tip',
        X + Math.sin(t) * 1.5,
        Y - h * 0.35,
        Z + Math.cos(t) * 1.46,
        0.44,
        h,
        0.56,
        [0xa2b839, 0x5c8f3d, 0x86a536][i % 3],
        PI,
        0,
        r() * 0.19,
      )
    }
  }
}
export function springs(scene) {
  const g = new T.Group(),
    r = rng(83441),
    b = new Batch()
  g.position.set(spring.x, 0, spring.z)
  scene.add(g)
  const riders = Array.from({ length: 4 }, () => new T.Vector3())
  const uniforms = {
    riders: { value: riders },
    clock: { value: 0 },
    night: { value: 0 },
    noon: { value: 0 },
  }
  water(g, uniforms, true)
  water(g, uniforms, false)
  const colors = [0x683644, 0x9f4934, 0xbb603e, 0x803931, 0xc0724b, 0xcf854c]
  for (let i = -5; i <= 5; i++) {
    const X = i * 2.1,
      Z = -10.5 + r() * 0.48,
      H = Math.abs(i) < 1 ? 6.16 : 7 + r() * 4
    let y = -0.5
    for (let j = 0; j < 6; j++) {
      const h = H * [0.27, 0.14, 0.21, 0.11, 0.18, 0.09][j]
      b.add(7, X, y + h * 0.5, Z, 3.4 + r() * 0.9, h + 0.3, 5.88 + r() * 0.8, colors[j], 0, r() * 0.73)
      y += h
    }
    if (i) b.rock(X, y + 0.18, Z, 3, 0.44, 5.3, 0x8a8837)
  }
  b.box(0, 5.85, -8.59, 4.99, 0.75, 2.86, 0x9c623e)
  b.box(0, 6.17, -8.31, 3.88, 0.16, 2.33, 0x97f0e4)
  for (let i = 0; i < 8; i++) {
    const h = 2.2 + r() * 4.42
    b.add(8, -12 + r(), h * 0.5, -9 + i * 1.36, 5, h, 4.66, colors[i % 6])
  }
  for (let i = 0; i < 87; i++) {
    const a = i * 2.4,
      X = Math.sin(a) * 10.97,
      Z = Math.cos(a) * 7.87
    if ((X > 6 && Z > -2.4) || (Z > 6 && Math.abs(X) < 3) || (Math.abs(X) < 2.4 && Z < 0)) continue
    const s = 0.34 + r() * 1.42
    b.rock(X, 0.06, Z, s, 0.94 * s, 1.4 * s, colors[i % 4], 0.23, a)
    for (let k = 0; k < 4; k++) {
      const h = 0.51 + r() * 0.9
      b.add(
        'tip',
        X + 0.27 * k,
        h * 0.35,
        Z + 0.24 * r(),
        0.21,
        h,
        0.17,
        k % 2 ? 0x7a9a30 : 0x426e42,
        0.15,
        a,
        0.26 * k - 0.44,
      )
    }
  }
  const trees = new Batch()
  for (const [x, z] of [
    [-59, 1],
    [-64, -8],
    [-37, -12],
    [-40, 6],
  ])
    willow(trees, x, z, r)
  trees.mesh(scene, 0, 0, 0, true)
  // Rough-sawn footbridge and sluice.
  for (let i = 0; i < 29; i++) {
    const z = (i - 14) * 0.336,
      h = ground(-33, z - 6)
    b.box(16, h - 0.069, z, 3.94, 0.17, 0.322, i % 3 ? 0x9c5731 : 0xbc7441)
  }
  for (const k of [-1, 1]) {
    for (const z of [-4, -2, 0, 2, 4]) {
      b.box(16 + k * 1.88, 0.49, z, 0.21, 2.23, 0.24, 0x573327)
      b.box(16 + k * 1.88, 1.56, z, 0.28, 0.12, 0.29, 0xe3ae5f)
    }
    for (const y of [0.72, 1.36]) b.box(16 + k * 1.88, y, 0, 0.14, 0.13, 8.3, 0xaa6440)
    for (let i = 0; i < 25; i++)
      b.rock(11 + 0.65 * i, 0.04, k * (2.38 + r() * 0.41), 0.6 + r(), 0.7, 0.83, colors[i % 4])
  }
  for (let i = 0; i < 8; i++) b.rock(24.9, 0.18, i * 0.65 - 2.1, 2.05, 2.1, 1.7, colors[i % 3])
  // A simple deck at the public water stop.
  for (let i = 0; i < 12; i++)
    b.box(7 + i * 0.35, 0.05, 7, 0.33, 0.18, 3.2, i % 3 ? 0x9a5a31 : 0x693d29)
  for (const x of [7, 10.84]) b.box(x, 0.28, 5.5, 0.24, 1.61, 0.24, 0x603225)
  b.box(10.43, 1.39, 6.1, 0.15, 2.92, 0.14, 0x71381b)
  b.box(10.43, 2.34, 6.1, 3.66, 0.89, 0.14, 0x863d26)
  sign(g, 'WILLOW SPRINGS', 10.43, 2.34, 6.19, 3.55, 0.75, 0, '#24554d')
  b.mesh(g)
  const foam = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xd1fffa }),
    36,
  )
  foam.frustumCulled = false
  g.add(foam)
  const matrix = new T.Matrix4()
  const plaques = ['DEED DISPUTED', 'PUBLIC WATER', 'WATER  $5'].map((str, i) => {
    const group = new T.Group()
    g.add(group)
    sign(group, str, 10.43, 1.49, 6.22, 2.52, 0.54, 0, i === 2 ? '#8e3526' : '#432b20')
    return group
  })
  return (w, p, dark, noon) => {
    g.visible = dist(spring, p) < 103
    if (!g.visible) return
    uniforms.clock.value = w.time
    uniforms.night.value = dark
    uniforms.noon.value = noon
    for (let i = 0; i < riders.length; i++) {
      const rider = w.players[i]
      if (!rider || rider.air || !inSpring(rider.x, rider.z)) riders[i].z = 0
      else riders[i].set(rider.x - spring.x, rider.z - spring.z, rider.pace > 0 ? 1 : 0.25)
    }
    plaques.forEach(
      (tag, i) => (tag.visible = i === (w.ending === 'private' ? 2 : w.ending === 'public' ? 1 : 0)),
    )
    foam.material.color.set(0xdeffff).multiplyScalar(1 - dark * 0.65)
    for (let i = 0; i < 36; i++) {
      const t = (w.time * 1.55 + i * 0.314) % 1,
        size = 0.05 + 0.16 * (1 - t)
      foam.setMatrixAt(
        i,
        matrix
          .makeScale(size, size, size)
          .setPosition(
            Math.cos(i * 7.9) * (1.1 + t * 1.2),
            0.21 + Math.sin(t * PI) * (0.4 + 0.33 * Math.sin(i)),
            -6.46 + t * (1.23 + Math.sin(i)),
          ),
      )
    }
    foam.instanceMatrix.needsUpdate = true
  }
}
