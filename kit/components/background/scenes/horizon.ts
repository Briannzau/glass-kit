import type { Scene } from './stage'

// Sunrise from orbit: a black planet filling the bottom of the window, with the light breaking over
// its edge. The brightest point follows the pointer along the rim.
export const horizon: Scene = {
  maxPixels: 2_600_000,
  passes: [
    {
      fragment: `
void main() {
  vec2 p = plane(vUv);
  float wide = span().x;
  // The arc spans the window whatever its width.
  float radius = 0.9 + 0.3 * wide + 0.72 * wide * wide;
  vec2 center = vec2(0.0, -radius - 0.12);
  vec2 v = p - center;
  float d = length(v) - radius;
  float along = atan(v.x, v.y) * radius;
  float sun = 0.32 * sin(uTime * 0.07) + uPointer.x * uHover * wide * 0.55;
  float off = along - sun;
  float focus = exp(-off * off / (0.32 * wide));
  float spread = exp(-abs(off) / (0.75 * wide));
  light = vec3(0.0);
  vec3 tint = mix(uA1, uA2, focus);
  if (d > 0.0) {
    // Air: a thin bright skin, then two softer and taller layers. Slow drapes move through them.
    float drape = 0.72 + 0.56 * noise(vec2(along * 1.7 + uTime * 0.05, d * 1.3 - uTime * 0.06));
    light += hot(tint, 7.0 * focus * exp(-d * 75.0) + 1.5 * spread * exp(-d * 24.0));
    light += tint * drape * (1.15 * focus * exp(-d * 4.6) + 0.3 * spread * exp(-d * 2.4));
    light += uA3 * 0.2 * focus * exp(-d * 1.7);
    vec2 g = (p + vec2(uTime * 0.002, 0.0)) * 13.0;
    ivec2 cell = ivec2(floor(g));
    vec2 at = fract(g) - 0.2 - 0.6 * vec2(hash2(cell + 17), hash2(cell + 43));
    float b = pow(hash2(cell + 71), 6.0);
    light += vec3(0.9) * step(0.7, hash2(cell)) * (0.05 + 1.3 * b) * exp(-dot(at, at) * 700.0) * smoothstep(0.1, 0.7, d);
  } else {
    // Night side: light leaks just past the edge and shows the ground's texture.
    float land = 0.45 + 0.9 * noise(vec2(along * 5.0, d * 16.0)) * noise(vec2(along * 13.0 + 4.0, d * 34.0));
    light += hot(tint, 5.0 * focus * exp(d * 120.0) + 0.9 * spread * exp(d * 34.0));
    light += tint * land * (0.42 * focus * exp(d * 6.5) + 0.05 * spread * exp(d * 3.0));
  }
  light += tint * ripple(p) * 0.5 * exp(-abs(d) * 2.0);
}`,
    },
  ],
}
