import type { Scene } from './stage'

// Molten chrome from edge to edge. The surface is a slow swell; what you see is a dark studio with a
// few strip lights bent across it, which is all polished metal ever shows.
export const liquid: Scene = {
  maxPixels: 2_200_000,
  passes: [
    {
      fragment: `
float swell(vec2 p) {
  float t = uTime * 0.11;
  // Waves bending waves: smooth everywhere, so reflections stretch and never crinkle.
  p = turn(0.35) * p;
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    p += (0.44 - 0.08 * f) * sin(p.yx * vec2(1.35 + 0.45 * f, 1.15 + 0.5 * f) + vec2(t * (1.0 + f), -t * 1.3) + f * vec2(1.7, 2.9));
  }
  return 0.36 * sin(p.x * 1.9 + t) + 0.32 * sin(p.y * 2.2 - t * 0.7) + 0.09 * sin(p.x * 3.6 + p.y * 2.9 + t);
}
// Strip lights in the room, by where the reflection points.
float room(vec3 r) {
  float a = atan(r.x, r.z + 0.35);
  float strips = pow(0.5 + 0.5 * cos(a * 4.0 + r.y * 3.0), 20.0) * smoothstep(-0.9, 0.4, r.y);
  strips += 0.35 * pow(0.5 + 0.5 * cos(r.y * 5.0 - a * 1.2 + 1.0), 24.0);
  float top = pow(max(r.y, 0.0), 9.0) * 0.6;
  float floorGlow = 0.1 * pow(max(-r.y, 0.0), 2.0);
  return strips * 2.1 + top + floorGlow;
}
void main() {
  vec2 p = plane(vUv);
  float push = 0.13 * near(p, 0.6) + 0.1 * ripple(p);
  const float E = 0.014;
  float h = swell(p);
  vec2 slope = vec2(swell(p + vec2(E, 0.0)) - h, swell(p + vec2(0.0, E)) - h) / E;
  vec2 d = p - pointer();
  slope += -d * push * 9.0;
  vec3 n = normalize(vec3(-slope * 0.72, 1.0));
  vec3 eye = normalize(vec3(p * 0.28, 1.0));
  vec3 r = reflect(-eye, n);
  float rim = pow(1.0 - max(dot(n, eye), 0.0), 2.0);
  // Oil on the surface: the tint turns with the angle, and each channel bends a hair differently.
  vec3 tint = mix(uA1, uA2, smoothstep(0.15, 0.85, 0.5 + 0.5 * sin(rim * 5.0 + h * 3.2 + p.x * 0.5)));
  float e = room(r);
  float fringe = room(normalize(r + vec3(0.035, 0.0, 0.0))) - e;
  light = hot(tint, e * (0.7 + 0.8 * rim)) + uA3 * max(fringe, 0.0) * 0.6 + tint * (0.012 + 0.07 * rim);
}`,
    },
  ],
}
