// One procedural light field covers all porch and interior lamps. This keeps
// the cost independent of the number of lights, even on the busiest street.
const glow = { value: 0 }
export function lamplight(time, night) {
  glow.value =
    (0.1 + night * 0.9) * (0.985 + 0.013 * Math.sin(time * 8.5) + 0.007 * Math.cos(time * 15))
}
export function lit(material) {
  material.onBeforeCompile = (shader) => {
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
      'varying vec3 place; uniform float lanternStrength;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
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
   outgoingLight+=edge*edge*edge*.072*(1.-lanternStrength*.72)*vec3(1.,.63,.29);
   #include <opaque_fragment>
  `,
      )
  }
  return material
}
