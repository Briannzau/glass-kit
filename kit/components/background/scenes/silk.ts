import type { Scene } from './stage'

// Satin draped over the whole frame. The folds are a height field; everything you see is how light
// rakes across it: deep shadow in the valleys, a tight sheen along the crests.
export const silk: Scene = {
  maxPixels: 2_600_000,
  passes: [
    {
      fragment: `
float cloth(vec2 p) {
  float t = uTime * 0.13;
  p = turn(-0.52) * p;
  // Folds pull on each other: bend the cloth before pleating it.
  p.y += 0.34 * sin(p.x * 0.9 + t * 1.2) + 0.13 * sin(p.x * 2.1 - t * 1.7 + p.y);
  p.x += 0.3 * sin(p.y * 1.3 - t);
  float pleat = p.y * 4.3 + 0.9 * sin(p.x * 0.8 + t * 0.9);
  float h = sin(pleat) + 0.42 * sin(pleat * 1.93 + p.x * 0.7 + 1.3) + 0.16 * sin(pleat * 4.1 - p.x * 1.6 + t * 2.0);
  return h;
}
void main() {
  vec2 p = plane(vUv);
  vec2 m = pointer();
  float press = near(p, 0.6);
  vec2 q = p + (p - m) * press * -0.16;
  float bump = 0.55 * ripple(p);
  const float E = 0.012;
  float h = cloth(q);
  vec2 slope = vec2(cloth(q + vec2(E, 0.0)) - h, cloth(q + vec2(0.0, E)) - h) / E;
  slope += bump * normalize(p - uPulse.xy * span() + 1e-4) * 6.0;
  vec3 n = normalize(vec3(-slope, 3.9));
  vec3 sun = normalize(vec3(-0.5 + 0.18 * m.x * uHover, 0.75 + 0.14 * m.y * uHover, 0.62));
  float lit = max(dot(n, sun), 0.0);
  float sheen = pow(max(dot(n, normalize(sun + vec3(0.0, 0.0, 1.0))), 0.0), 34.0);
  float deep = smoothstep(-1.5, 0.9, h);
  vec3 base = mix(uA1, uA2, smoothstep(-1.4, 1.6, p.x * 0.7 - p.y * 0.5 + 0.35 * h));
  float e = deep * (1.5 * pow(lit, 4.2) + 0.015) + 2.0 * sheen * deep + 0.35 * press * lit;
  light = hot(base, e) + uA3 * 0.1 * pow(1.0 - n.z, 3.0) * deep;
}`,
    },
  ],
}
