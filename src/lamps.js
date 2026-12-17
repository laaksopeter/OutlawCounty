import * as T from 'three'
let atlas
const loaded = { value: 0 }
// One procedural light field covers all porch and interior lamps. This keeps
// the cost independent of the number of lights, even on the busiest street.
const glow = { value: 0 }
export function lamplight(time, night) {
  glow.value =
    (0.26 + night * 0.74) * (0.985 + 0.013 * Math.sin(time * 8.5) + 0.007 * Math.cos(time * 15))
}
export function lit(material, floor = false) {
  if (!atlas) {
    atlas = new T.TextureLoader().load('./docs/materials.webp', () => (loaded.value = 1))
    atlas.magFilter = T.NearestFilter
  }
  material.customProgramCacheKey = () => (floor ? 'ochre' : 'timber')

  material.onBeforeCompile = (shader) => {
    shader.uniforms.materials = { value: atlas }
    shader.uniforms.ready = loaded
    shader.uniforms.lanternStrength = glow
    shader.vertexShader =
      'varying vec3 place;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
   #include <project_vertex>
   place=(modelMatrix*vec4(transformed,1.)).xyz;
  `,
      )
    shader.fragmentShader =
      'varying vec3 place; uniform float lanternStrength,ready; uniform sampler2D materials;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   ${floor ? '#define ROAD_TEX' : ''}
   #ifdef ROAD_TEX
    vec2 tile=place.xz*vec2(.163,.157);
    vec2 uv=vec2(.003,.503)+.494*fract(tile);
    vec3 texel=texture2D(materials,uv).rgb;
    float brightness=dot(texel,vec3(.36,.49,.15));
    float amount=1.-smoothstep(28.,97.,length(cameraPosition-place));
    outgoingLight*=max(.36,1.+(brightness-.59)*2.28*amount*ready);
    float block=(1.-smoothstep(28.,31.,abs(place.z)))*smoothstep(2.9,5.3,abs(place.x))*(1.-smoothstep(6.,7.5,abs(place.x)));
    outgoingLight*=1.-block*vec3(.34,.28,.19);
   #else
    vec3 N=abs(normalize(cross(dFdx(place),dFdy(place))));
    vec2 uv=N.y>.75?place.xz:vec2(N.x>N.z?place.z:place.x,place.y);
    bool brick=place.x>7.3 && place.x<14.4 && abs(place.z-7.)<5.9;
    bool stone=(abs(place.x)>380.||abs(place.z)>380.||(abs(place.x+49.)<14.&&abs(place.z+16.)<5.));
    vec2 offset=brick?vec2(0.):stone?vec2(.5,0.):vec2(.5,.5);
    vec3 grain=texture2D(materials,offset+.004+fract(uv*(stone?.062:brick?.213:.248))*.492).rgb;
    float value=dot(grain,vec3(.4,.46,.14));
    outgoingLight*=max(.36,1.+(value-(brick?.69:stone?.48:.62))*(brick?2.25:1.33)*ready);
   #endif
   float lamplight=0.;
   vec3 local=abs(place);
   if(local.x<15. && local.z<28. && place.y<6.) {
     float bay=abs(mod(local.z,14.)-7.);
     vec3 d=vec3(local.x-6.73,place.y-2.28,bay-1.91);
     vec3 e=vec3(local.x-10.95,place.y-2.32,bay);
     lamplight=4.7/(1.+dot(d,d))+3.5/(1.+dot(e,e));
     lamplight*=1.-smoothstep(5.,6.,place.y);
   }
   float fire=min(distance(place,vec3(-67.,.7,44.)),distance(place,vec3(46.,.7,-83.)));
   lamplight+=8./(1.+fire*fire);
   vec3 glowColor=vec3(1.,.48,.143);
   outgoingLight+=diffuseColor.rgb*glowColor*lanternStrength*lamplight;
   float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   outgoingLight+=edge*edge*edge*.26*(1.-lanternStrength*.89)*vec3(1.,.61,.27);
   #include <opaque_fragment>
  `,
      )
  }
  return material
}
