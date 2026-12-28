// GLSL shared by every scene. Scenes write light, not color: linear values that can go far past 1.
// The film pass (film.ts) turns that into a picture, so a hot core blooms and rolls off to white
// on dark themes and the same light reads as ink on light ones.

export const HEADER = `#version 300 es
precision highp float;
precision highp int;
uniform float uTime;
uniform vec2 uSize;     // drawing buffer, px
uniform vec2 uPointer;  // -1..1, eased
uniform float uHover;   // 0..1, how present the pointer is
uniform vec3 uPulse;    // last press: x, y (-1..1) and its age in seconds
uniform vec3 uBg, uA1, uA2, uA3;  // linear
uniform float uLight;   // 1 on light themes
uniform float uScale;   // drawing buffer px per CSS px
const float TAU = 6.28318530718;

// Even noise in 0..1 from any number (a PCG step on its bits).
uint pcg(uint h) {
  h = h * 747796405u + 2891336453u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  return (h >> 22u) ^ h;
}
float hash(float n) { return float(pcg(floatBitsToUint(n + 0.5))) / 4294967295.0; }
float hash2(ivec2 p) { return float(pcg(uint(p.x) + pcg(uint(p.y)))) / 4294967295.0; }
float noise(vec2 p) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash2(i), hash2(i + ivec2(1, 0)), f.x), mix(hash2(i + ivec2(0, 1)), hash2(i + ivec2(1, 1)), f.x), f.y);
}
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// The frame in even units: y runs -1..1 and x as far as the window is wide. Tall screens step back,
// so a phone sees a composition and not a crop of its middle.
vec2 span() {
  float aspect = uSize.x / uSize.y;
  return vec2(aspect, 1.0) / min(1.0, 0.5 + 0.5 * aspect);
}
vec2 plane(vec2 uv) { return (uv * 2.0 - 1.0) * span(); }
vec2 pointer() { return uPointer * span(); }

// A soft round falloff around the pointer.
float near(vec2 p, float size) {
  vec2 d = p - pointer();
  return uHover * exp(-dot(d, d) / (size * size));
}
// The ring that runs out from a press and dies away.
float ripple(vec2 p) {
  float d = length(p - uPulse.xy * span()) - uPulse.z * 1.5;
  return exp(-d * d * 22.0) * exp(-uPulse.z * 1.9);
}
// One accent at an energy. Past 1 it heats toward white (dark themes only: on a light one white is nothing).
vec3 hot(vec3 c, float e) { return c * e + (1.0 - uLight) * vec3(0.045, 0.042, 0.05) * e * e * e; }
`

// Covers the frame with one triangle.
export const FRAME_VERTEX = `
out vec2 vUv;
void main() {
  vUv = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0);
}`

// A perspective camera for scenes made of points.
export const CAMERA = `
const float CAMERA = 7.0;
vec3 lean(vec3 p) {
  p.xz = turn(uPointer.x * 0.14) * p.xz;
  p.yz = turn(uPointer.y * 0.09) * p.yz;
  return p;
}
vec4 project(vec3 p) {
  float w = CAMERA - p.z;
  return vec4(p.xy * 2.1 / span(), 0.0, w);
}
`
