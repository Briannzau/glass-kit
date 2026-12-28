import type { Scene } from './stage'

// Woven ribbons of fiber with data running through them. Every thread is a row of beads; packets of
// lit beads travel along it at the thread's own speed. The lens is shallow, so most of the weave is
// soft, and it pulls focus to the pointer: there the beads turn crisp and the fibers appear.
const RIBBONS = 4
const THREADS = 52
const BEADS = 240
const SEGMENTS = 120

const WEAVE = `
// One point of the weave. x and y are in frame units, z is the distance from the focal plane.
vec3 weave(float x, float v, float k) {
  float t = uTime * 0.13;
  float path = (k - 1.5) * 0.3 + 0.36 * sin(x * (0.9 + 0.12 * k) + k * 2.1 + t) + 0.13 * sin(x * 2.0 - k * 1.7 - t * 1.4);
  path += x * (mod(k, 2.0) < 0.5 ? -0.2 : 0.17);
  float wide = 0.2 + 0.24 * (0.5 + 0.5 * sin(x * 0.8 + k * 1.3 - t * 0.7));
  // The ribbon rolls as it goes. Edge on, its threads stack up into a bright fold.
  float roll = x * 1.05 + k * 1.6 + t * 1.2 + 0.6 * sin(x * 1.5 - t + k);
  return vec3(x, path + v * wide * cos(roll), v * wide * sin(roll) * 1.5 + 0.42 * sin(x * 0.7 + k * 2.4 + t * 0.8));
}
// How much the lens favors this spot. Left alone, it wanders over the weave by itself.
float focusAt(vec2 p) {
  vec2 idle = p - span() * vec2(0.55 * sin(uTime * 0.11 + 0.6), 0.3 * sin(uTime * 0.17));
  vec2 d = p - pointer();
  return max(uHover * exp(-dot(d, d) * 3.2), (1.0 - uHover) * 0.9 * exp(-dot(idle, idle) * 2.4));
}
// Threads swell gently away from the pointer and ride a press as it passes.
vec2 stir(vec2 p, float v) {
  vec2 d = p - pointer();
  return vec2(0.0, d.y * uHover * exp(-dot(d, d) * 5.0) * 0.4 + ripple(p) * 0.06 * v);
}
float reach() { return span().x * 1.08; }
vec3 dye(float k, float v, float x) { return mix(uA1, uA2, clamp(0.5 + 0.6 * sin(k * 2.2 + v * 0.7 + x * 0.4), 0.0, 1.0)); }
`

export const strands: Scene = {
  maxPixels: 4_200_000,
  passes: [
    {
      fragment: `
void main() {
  vec2 p = plane(vUv);
  light = uA1 * 0.045 * exp(-dot(p, p) * 0.4) + mix(uA1, uA2, 0.5) * 0.05 * near(p, 0.6);
}`,
    },
    {
      // The fibers themselves: hairlines that only resolve where the lens is focused.
      mode: 'strip',
      vertices: (SEGMENTS + 1) * 2,
      instances: RIBBONS * THREADS,
      vertex: `${WEAVE}
out vec3 vLight;
void main() {
  int id = gl_InstanceID;
  float k = float(id % ${RIBBONS});
  float v = float(id / ${RIBBONS}) / ${THREADS - 1}.0 * 2.0 - 1.0;
  float x = (float(gl_VertexID / 2) / ${SEGMENTS}.0 * 2.0 - 1.0) * reach();
  vec3 p = weave(x, v, k);
  vec2 ahead = weave(x + 0.02, v, k).xy - p.xy;
  p.xy += stir(p.xy, v);
  vec2 side = normalize(vec2(-ahead.y, ahead.x)) * (float(gl_VertexID & 1) * 2.0 - 1.0);
  float focus = focusAt(p.xy);
  gl_Position = vec4((p.xy + side * 1.1 * uScale / uSize.y) / span(), 0.0, 1.0);
  vLight = dye(k, v, x) * (0.012 + 0.34 * focus * focus);
}`,
      fragment: `
in vec3 vLight;
void main() { light = vLight; }`,
    },
    {
      mode: 'points',
      vertices: 1,
      instances: RIBBONS * THREADS * BEADS,
      phone: RIBBONS * THREADS * 130,
      vertex: `${WEAVE}
out vec3 vLight;
flat out float vSoft;
void main() {
  int id = gl_InstanceID;
  float k = float(id % ${RIBBONS});
  int thread = (id / ${RIBBONS}) % ${THREADS};
  float v = float(thread) / ${THREADS - 1}.0 * 2.0 - 1.0;
  float lane = float(thread) + k * 100.0;
  // Beads step along the thread; each keeps its place in the stream as it goes.
  float flow = uTime * (0.7 + 2.6 * pow(hash(lane), 2.0)) * (mod(k, 2.0) < 0.5 ? 1.0 : -1.0);
  float bead = float(id / ${RIBBONS * THREADS});
  float place = bead - floor(flow);
  float beads = uSize.x / uScale < 640.0 ? 130.0 : ${BEADS}.0;
  float x = ((bead + fract(flow)) / beads * 2.0 - 1.0) * reach();
  // The stream: packets of a random length, bright at the head, each bead a one or a zero.
  float size = 10.0 + 18.0 * hash(lane + 7.0);
  float packet = floor(place / size);
  float sent = step(0.52, hash(packet * 3.7 + lane * 41.0));
  float along = fract(place / size);
  if (flow < 0.0) along = 1.0 - along;
  float one = step(0.42, hash(place * 1.3 + lane * 17.0));
  float data = 0.22 + 0.2 * one + sent * (0.25 + 0.75 * one) * (0.5 + 2.6 * along * along * along);

  vec3 p = weave(x, v, k);
  p.xy += stir(p.xy, v);
  float focus = focusAt(p.xy);
  float blur = (0.05 + smoothstep(0.02, 0.75, abs(p.z))) * (1.0 - 0.97 * smoothstep(0.05, 0.75, focus));
  float sharp = 1.5 + 0.9 * one * sent + 0.7 * focus;
  float width = sharp + 22.0 * blur;
  gl_Position = vec4(p.xy / span(), 0.0, 1.0);
  gl_PointSize = width * uScale;
  float e = data * pow(sharp / width, 1.35) * (0.5 + 1.5 * focus) * 2.2;
  e *= 0.65 + 0.35 * sin(x * 0.9 + k * 2.0 + uTime * 0.2);
  vLight = hot(dye(k, v, x), e * (1.0 + 2.0 * ripple(p.xy)));
  vSoft = smoothstep(0.02, 0.3, blur);
}`,
      fragment: `
in vec3 vLight;
flat in float vSoft;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  light = vLight * mix(smoothstep(1.0, 0.45, d) * 1.5, smoothstep(1.0, 0.7, d) * (0.7 + 0.35 * d * d), vSoft);
}`,
    },
  ],
}
