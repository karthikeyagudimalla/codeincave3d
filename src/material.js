import * as THREE from 'three'

// Screen-space falloff keeps the beam aligned with the cursor during camera travel.
export const cursorLighting = `
uniform vec3 cursorLight;
vec3 illuminate(vec3 normal, vec3 viewDir) {
  vec2 offset = (gl_FragCoord.xy - cursorLight.xy) * cursorLight.z;
  float beam = max(0., 1. - dot(offset, offset));
  float facing = max(0., dot(normal, viewDir));
  return vec3(1., .52, .14) * beam * beam * (.08 + .28 * facing * facing);
}
`

// Shared grain sampled at different scales to give the machined faces a mineral finish.
export function makeGrain() {
  const data = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 256
  const map = new THREE.DataTexture(data, 256, 256)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

const vertexShader = `
varying vec3 local, N, point;
varying vec2 st;
void main(){
  local = position;
  N = normalMatrix * normal;
  st = uv;
  vec4 p = modelViewMatrix * vec4(position,1.);
  #ifdef USE_INSTANCING
    N = normalMatrix * mat3(instanceMatrix) * normal;
    p = modelViewMatrix * instanceMatrix * vec4(position,1.);
  #endif
  point = p.xyz;
  gl_Position = projectionMatrix * p;
}`

// Colors here are authored in display space, with light spilling beyond the engravings.
const fragmentShader = `
${cursorLighting}
uniform sampler2D grain;
uniform float mode, depth, clock;
varying vec3 local, N, point;
varying vec2 st;
const vec3 amber = vec3(1.,.51,.085);
float stroke(vec2 p, vec2 a, vec2 b){
  vec2 ab = b-a;
  return length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.));
}
float line(float d, float width){
  float aa = clamp(fwidth(d)*.6,.001,.011);
  return 1.-smoothstep(width-aa,width+aa,abs(d));
}
vec3 glow(float d, float width){
  float x = max(0.,abs(d)-width);
  return vec3(1.,.89,.56)*line(d,width) + amber*(.68*exp(-x*55.)+.24*exp(-x*9.));
}
void main(){
  vec2 coord = (st-.5)*2.;
  vec4 fine = texture2D(grain,coord*1.28)-.5;
  vec4 mid = texture2D(grain,coord*.28)-.5;
  vec4 rough = texture2D(grain,coord*.06)-.5;
  vec4 veins = texture2D(grain,coord*.012)-.5;
  float textureMix = dot(vec4(fine.r,mid.r,rough.r,veins.r), vec4(.12,.04,.03,.048));
  vec3 n = normalize(normalize(N) + fine.rgb*.07 + mid.rgb*.042 + rough.rgb*.03);
  vec3 v = normalize(-point);
  vec3 r = reflect(-v,n);
  float rim = pow(1.-max(0.,dot(n,v)),3.);
  float sky = max(n.y,0.);
  float cold = max(0.,dot(r, normalize(vec3(-.66,.88,.24))));
  float spec = pow(cold,6.);
  float key = pow(max(0.,dot(r,normalize(vec3(.82,.53,-.18)))),7.);
  float bounce = max(0.,dot(n,normalize(vec3(.33,-.8,-.4))));
  vec3 steel = vec3(.07,.075,.087) + textureMix;
  steel *= .78 + .43*sky + .4*st.y;
  steel += vec3(.78,.86,1.)*(sky*.12 + spec*.23 + pow(spec,5.)*.26);
  steel += amber*(key*.86 + max(0.,n.x)*.065 + bounce*.45);
  steel += rim*rim*(.8 + n.y*.32)*vec3(1.,.74,.39);
  vec3 gold = vec3(1.,.62,.2) * (.6+.42*sin(r.x*5.+r.y*6.)+.28*r.y+textureMix)
            + vec3(1.,.95,.75)*(pow(abs(r.y),8.) + spec + key + rim*.8);
  vec3 color = steel;
  if(mode == 3.) color = gold;
  if(mode == 4.) color = amber*(1.6+.55*sin(clock*1.5)) + vec3(.1,.1,.18);
  if(mode == 5.) color = steel*.58 + rim*amber*.48;
  if(mode == 6.) {
    vec3 violet = vec3(.49,.33,1.);
    color = vec3(.09,.064,.17) + textureMix + violet*(.31*sky+.78*key+.53*bounce);
    color += vec3(.86,.77,1.)*(.72*spec + .79*rim*rim + pow(key,4.));
  }

  if(mode < 3.){
    vec2 p = abs(local.xy);
    float edge = 1.-max(p.x,p.y);
    float end = depth*.5-abs(local.z);
    float groove = min(edge,end);
    float cut = min(max(edge,end),min(1.-p.x,1.-p.y)+end);
    float highlight = .75 + .32*sin(dot(local,vec3(4.,3.,2.))+clock) + textureMix;
    // Gold pinstripes on the bevels and bright recessed seams.
    color += glow(cut-.023,.003)*highlight*.78;
    color *= 1.-.76*line(cut-.055,.008);
    color += gold*line(cut-.066,.004);
    if(end<.085 && edge<.008) color += amber*.31*exp(-end*30.);
    if(edge<.01){
      float section = p.x>p.y ? p.y : p.x;
      float slot = max(abs(section-.69)-.115,abs(local.z)-.018);
      color *= 1.-.78*line(max(slot,0.),.012);
      color += glow(max(slot,0.),.003)*.68;
      float ticks = line(fract(section*45.)-.5,.11)*step(.8,section)*step(abs(local.z),.057);
      color += gold*ticks*.72;
    }
    if(edge>.07 && end<.002){
      color *= 1.-.77*line(edge-.103,.007);
      color += gold*line(edge-.115,.003);
      float corner = min(p.x,p.y);
      color += glow(edge-.103,.005)*smoothstep(.57,.71,corner);
      // Corner fasteners.
      float bolt = length(p-vec2(.795));
      color *= 1.-.91*line(bolt,.027);
      color += gold*line(bolt-.025,.003);
      color += vec3(.36,.3,.23)*line(bolt-.016,.004);
      if(mode == 1.){
        float chevron = stroke(p,vec2(.582,0.),vec2(.302,.256));
        float slash = stroke(local.xy,vec2(-.105,-.346),vec2(.105,.346));
        float symbol = min(chevron,slash);
        color *= 1.-.87*line(symbol,.055);
        color += glow(symbol,.029)*(.96+.06*sin(clock*2.));
        color += gold*.75*line(symbol-.052,.004);
      }
      if(mode == 2.){
        float radius = length(local.xy);
        color += glow(radius-.41,.01) + gold*line(radius-.58,.008);
        color += glow(max(0.,radius-.15),.01);
      }
    }
  }
  gl_FragColor = vec4(color + illuminate(n, v),1.);
}`

// Modes 0–2 are plain, code, and circuit plates. Modes 3–6 are gold, light, stone and violet alloy.
export function surface(grain, clock, cursorLight, mode, depth = 0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      grain: { value: grain },
      clock,
      cursorLight,
      mode: { value: mode },
      depth: { value: depth },
    },
    vertexShader,
    fragmentShader,
  })
}
