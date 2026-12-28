import { CAMERA } from './glsl'
import type { Scene } from './stage'

// A galaxy close enough to run off every side: lit dust in the arms, a burning core off center, and
// stars out to the corners.
export const spiral: Scene = {
  maxPixels: 3_400_000,
  passes: [
    {
      // The far sky. Three layers of stars, each at its own size and drift.
      fragment: `
void main() {
  vec2 p = plane(vUv);
  light = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec2 g = (p + uPointer * 0.02 * (f + 1.0) + vec2(uTime * 0.0015 * (f + 1.0), 0.0)) * (15.0 - f * 4.0);
    ivec2 cell = ivec2(floor(g)) + i * 101;
    float k = hash2(cell);
    if (k < 0.72) continue;
    vec2 at = fract(g) - 0.2 - 0.6 * vec2(hash2(cell + 17), hash2(cell + 43));
    float d = length(at);
    float b = pow(hash2(cell + 71), 5.0);
    float blink = 0.75 + 0.25 * sin(uTime * (0.5 + 2.0 * k) + k * 40.0);
    light += mix(vec3(0.8), mix(uA1, uA2, hash2(cell + 5)), 0.55) * blink * (0.05 + 1.6 * b) * exp(-d * d * (900.0 - 500.0 * b));
  }
}`,
    },
    {
      mode: 'points',
      vertices: 1,
      instances: 32000,
      phone: 17000,
      vertex: `${CAMERA}
out vec3 vLight;
flat out float vDust;
float bell(float s) { return (hash(s) + hash(s + 1e5) + hash(s + 2e5)) / 1.5 - 1.0; }
void main() {
  float id = float(gl_InstanceID);
  float r = 0.05 + 8.2 * pow(hash(id + 4e5), 1.55);
  float arm = floor(hash(id + 5e5) * 2.0) * TAU / 2.0;
  float loose = hash(id + 3e5) < 0.24 ? 2.6 : 1.0;
  float spread = bell(id + 6e5) * mix(1.4, 0.55, smoothstep(0.2, 3.2, r)) * loose;
  float angle = arm + spread + 2.35 * log(r + 0.32);
  vec3 p = vec3(cos(angle) * r, bell(id + 9e5) * (0.09 + 0.6 * exp(-r * 1.5)), sin(angle) * r);
  // The middle turns faster than the rim, just enough to feel.
  p.xz = turn(uTime * 0.035 + 0.25 * exp(-r) * sin(uTime * 0.05)) * p.xz;
  p.yz = turn(1.12 + 0.05 * sin(uTime * 0.09)) * p.yz;
  p.xy = turn(0.42) * p.xy;
  p = lean(p) + vec3(0.9, 0.1, 0.0);
  gl_Position = project(p);
  float w = gl_Position.w;
  if (w < 1.2) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 1.0; vLight = vec3(0.0); vDust = 0.0; return; }
  float core = exp(-r * 1.25);
  float dust = hash(id + 8e5) > 0.86 ? 1.0 : 0.0;
  float bright = pow(hash(id + 7e5), 12.0);
  float twinkle = 0.7 + 0.3 * sin(uTime * (0.6 + 1.8 * hash(id + 7.0)) + id);
  float fit = CAMERA / w * uSize.y / 900.0;
  gl_PointSize = clamp(mix(1.7 + 5.5 * bright, 130.0, dust) * fit, 1.3 * uScale, 260.0);
  vec3 tint = mix(uA1, uA2, smoothstep(0.4, 4.6, r + bell(id + 21e5) * 1.3));
  tint = mix(tint, uA3, 0.75 * step(0.93, hash(id + 31e5)) * smoothstep(0.8, 2.5, r));
  float star = (0.6 + 7.0 * bright) * twinkle * (1.0 - 0.55 * core);
  float haze = 0.03 + 0.012 * core;
  float at = mix(star, haze, dust);
  vec2 d = gl_Position.xy / w * span() - pointer();
  at *= 1.0 + 1.6 * uHover * exp(-dot(d, d) * 8.0) + 2.5 * ripple(gl_Position.xy / w * span());
  vLight = hot(mix(tint, vec3(1.0, 0.92, 0.86) * (1.0 - uLight) + tint * uLight, 0.5 * core), at);
  vDust = dust;
}`,
      fragment: `
in vec3 vLight;
flat in float vDust;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  light = vLight * max(exp(-d * d * mix(3.4, 4.2, vDust)) - 0.016, 0.0);
}`,
    },
  ],
}
