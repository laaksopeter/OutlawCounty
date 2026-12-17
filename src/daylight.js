import { T, PI } from './art.js'
import { clamp, dayTime } from './geo.js'

// The sky and shadow camera share one ephemeris. Keep horizontal motion
// slow around dusk so that the first ride faces the evening sun.
export function skyState(seconds) {
  const hour = dayTime(seconds),
    phase = ((hour - 12) * PI) / 12
  const altitude = Math.cos(phase)
  const daylight = clamp((altitude + 0.18) / 0.39, 0, 1)
  const night = 1 - daylight * daylight * (3 - 2 * daylight)
  const noon = clamp((altitude - 0.22) / 0.68, 0, 1)
  return {
    night,
    noon,
    sun: [0.22 * Math.sin(phase), altitude * 0.63, -Math.sin(phase)],
    moon: [-0.3, -altitude * 0.6, -1],
  }
}

const vertexShader = `
varying vec3 direction;
void main(){
 direction=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader = `
uniform float time,night,noon,ready;
uniform sampler2D panorama;
uniform vec3 solar,lunar;
varying vec3 direction;
float hash(vec2 p) {
 vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p) {
 vec2 i=floor(p),u=fract(p);
 u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),u.x),u.y);
}
float cloud(vec2 p){
 return .56*noise(p)+.26*noise(p*2.3)+.13*noise(p*5.)+.05*noise(p*12.);
}
void main(){
 vec3 d=normalize(direction);
 float y=max(d.y,0.), l=distance(solar,d), m=distance(lunar,d);
 float glow=exp(-l*3.4);
 vec3 horizon=mix(vec3(1.,.727,.478),vec3(1.,.893,.704),noon);
 vec3 middle=mix(vec3(.835,.327,.37),vec3(.269,.666,.799),noon);
 vec3 top=mix(vec3(.151,.165,.38),vec3(.09,.29,.571),noon);
 vec3 col=mix(horizon,middle,smoothstep(.0,.31,y));
 col=mix(col,top,smoothstep(.22,.76,y));
 col+=vec3(.3,.44,.246)*glow;
 vec3 starsky=mix(vec3(.315,.249,.409),vec3(.053,.079,.225),smoothstep(0.,.34,y));
 starsky=mix(starsky,vec3(.027,.034,.108),smoothstep(.34,.94,y));
 vec2 starCell=floor(vec2(atan(d.x,d.z),asin(clamp(y,0.,1.)))*303.);
 float star=hash(starCell);
 starsky+=smoothstep(.995,1.,star)*(.77+.23*sin(3.*time+star*8700.))*smoothstep(.025,.22,y);
 starsky+=vec3(.28,.39,.64)*exp(-m*6.);
 col=mix(col,starsky,night);
 vec2 q=floor((d.xz/(y+.13))*140.)/140.;
 q=q*vec2(1.4,2.0)+vec2(.013*time,0.);
 float n=cloud(q);
 float a=smoothstep(.469,.507,n)*smoothstep(.0,.115,y);
 float rim=1.-smoothstep(.49,.58,n);
 vec3 shade=mix(vec3(.515,.282,.416),vec3(.691,.765,.842),noon);
 vec3 fluff=mix(vec3(1.,.608,.352),vec3(1.,.983,.928),noon);
 vec3 clouds=mix(shade,fluff,clamp(.17+.72*rim+.59*glow+.2*noon,0.,1.));
 clouds=mix(clouds,vec3(.13,.147,.312)+vec3(.19,.26,.41)*(rim+.21)*exp(-m*2.),night);
 col=mix(col,clouds,a*mix(.84,.58,night));
 float mask=1.-.32*a;
 float lon=atan(d.x,-d.z)/3.14159265+.52+time*.00037;
 vec2 uv=vec2(lon,clamp(.057+y*1.74,0.,1.));
 vec3 backdrop=texture2D(panorama,uv).rgb;
 float day=1.-night;
 col=mix(col,backdrop,ready*day*day*(1.-noon*.94)*(1.-smoothstep(.43,.61,y)));
 col+=vec3(.18,.09,.02)*glow*day;
 col+=(1.-night)*mask*vec3(.8,.53,.26)*(exp(-l*12.)+.24*exp(-l*3.));
 col=mix(col,vec3(1.,.992,.813),1.-smoothstep(.038,.041,l));
 col=mix(col,vec3(.934,.966,1.),(1.-smoothstep(.036,.039,m))*night*mask);
 gl_FragColor=vec4(col,1.);
}`

export function daylight(scene) {
  const uniforms = {
    time: { value: 0 },
    night: { value: 0 },
    noon: { value: 0 },
    solar: { value: new T.Vector3() },
    lunar: { value: new T.Vector3() },
  }
  uniforms.ready = { value: 0 }
  const skyMap = new T.TextureLoader().load('./docs/sky.webp', () => (uniforms.ready.value = 1))
  skyMap.wrapS = T.MirroredRepeatWrapping
  skyMap.magFilter = T.NearestFilter
  uniforms.panorama = { value: skyMap }
  const sky = new T.Mesh(
    new T.SphereGeometry(1090, 40, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader,
      fragmentShader,
    }),
  )
  sky.frustumCulled = false
  // Draw this expensive background only in uncovered pixels.
  sky.renderOrder = 20
  const sun = new T.DirectionalLight(0xffd09b, 2.35),
    hemi = new T.HemisphereLight()
  scene.add(sky, sun, sun.target, hemi)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -43, right: 43, top: 43, bottom: -43, near: 1, far: 160 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00022
  sun.shadow.normalBias = 0.032
  const colors = [
    0xffbd8e, 0xffe0b7, 0x54406a, 0xffce8d, 0xfff0d0, 0x94adff, 0xe3d5fc, 0xe5f3ff, 0x9caffe, 0xcf827b,
    0xe8b79c, 0x604979,
  ].map((x) => new T.Color(x))
  const tint = (out, i, noon, dark) =>
    out
      .copy(colors[i])
      .lerp(colors[i + 1], noon)
      .lerp(colors[i + 2], dark)
  function update(w, p) {
    const { night, noon, sun: direction, moon } = skyState(w.time)
    uniforms.time.value = w.time
    uniforms.night.value = night
    uniforms.noon.value = noon
    uniforms.solar.value.fromArray(direction).normalize()
    uniforms.lunar.value.fromArray(moon).normalize()
    tint(scene.fog.color, 0, noon, night)
    scene.fog.density = 0.003 + night * 0.004
    tint(sun.color, 3, noon, night)
    tint(hemi.color, 6, noon, night)
    tint(hemi.groundColor, 9, noon, night)
    hemi.intensity = 1.37 + 0.06 * noon - 0.55 * night
    sun.intensity = (4.23 - 1.54 * noon) * (1 - night) + night * 0.91
    // Snap the shadow volume to whole blocks as the camera crosses the county.
    sun.target.position.set(Math.round(p.x / 8) * 8, 0, Math.round(p.z / 8) * 8)
    sun.position.copy(night > 0.62 ? uniforms.lunar.value : uniforms.solar.value)
    sun.position.y = Math.max(0.39, sun.position.y)
    sun.position.normalize().multiplyScalar(74).add(sun.target.position)
    return night
  }
  return { sky, sun, update }
}
