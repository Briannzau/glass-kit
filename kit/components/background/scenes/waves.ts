import type { Scene } from './stage'

// Heavy cloth rolling away to a ridge under a dark sky. Folds run toward you and long swells pass
// under them. A ray walks out from each pixel until it meets the surface, then low light rakes it.
export const waves: Scene = {
  maxPixels: 1_500_000,
  passes: [
    {
      fragment: `
const float FAR = 11.0;
vec2 lift;   // where the pointer presses the cloth, on the ground
float heave; // and how hard
float cloth(vec2 g) {
  float t = uTime * 0.22;
  // Folds fan out from the ridge and wander on the way down.
  float x = g.x * (1.25 - 0.045 * g.y) + 0.55 * sin(g.y * 0.5 + t) + 0.2 * sin(g.y * 1.1 - t * 1.4 + g.x * 0.4);
  float h = 0.3 * sin(x * 0.9 + t * 0.8);
  // They pinch into soft crests and lie wide between them.
  float fold = sin(x * 1.9 - g.y * 0.3 - t * 0.7);
  h += 0.34 * exp(1.5 * (fold - 1.0));
  h += 0.09 * sin(x * 4.1 + g.y * 0.7 + 1.4 * sin(g.y * 0.6 + t) + t * 1.3);
  h += 0.035 * sin(x * 9.0 - g.y * 1.7 - t * 1.1);
  h += 0.2 * sin(g.y * 0.8 - t * 2.0 + g.x * 0.25);
  vec2 d = g - lift;
  return h + heave * exp(-dot(d, d) * 0.55);
}
void main() {
  vec2 p = plane(vUv);
  vec3 eye = vec3(uPointer.x * uHover * 0.25, 2.15 + uPointer.y * uHover * 0.12, 0.0);
  // The horizon sits above the middle, and wide windows widen the lens, not the cloth.
  float wide = max(1.0, span().x / 1.7);
  vec3 ray = normalize(vec3(p.x * 0.72 / wide, p.y * 0.62 - 0.36, 1.0));
  vec2 m = pointer();
  float dip = min(m.y * 0.62 - 0.36, -0.16);
  float reach = min(eye.y / -dip, 8.0);
  lift = vec2(m.x * 0.72 / wide * reach + eye.x, reach);
  heave = 0.5 * uHover * smoothstep(0.75, 0.1, m.y);

  float dist = 0.55, last = 0.55;
  bool hit = true; // a ray still skimming a crest when the steps run out counts as on it
  for (int i = 0; i < 72; i++) {
    vec3 at = eye + ray * dist;
    float gap = at.y - cloth(at.xz);
    if (gap < 0.002 * dist) break;
    last = dist;
    dist += max(gap * 0.5, 0.006 * dist);
    if (dist > FAR || (ray.y > 0.0 && at.y > 1.9)) { hit = false; break; }
  }
  // Night above the ridge, with a breath of color where the cloth ends.
  light = uA1 * 0.018 * exp(-pow((p.y - 0.42) * 2.6, 2.0));
  if (hit) {
    for (int i = 0; i < 5; i++) {
      float mid = 0.5 * (last + dist);
      vec3 at = eye + ray * mid;
      if (at.y > cloth(at.xz)) last = mid; else dist = mid;
    }
  }
  if (hit) {
    vec3 at = eye + ray * dist;
    float e = 0.004 + 0.006 * dist;
    float h = cloth(at.xz);
    vec3 n = normalize(vec3(h - cloth(at.xz + vec2(e, 0.0)), e, h - cloth(at.xz + vec2(0.0, e))));
    vec3 sun = normalize(vec3(-0.62, 0.5, 0.42));
    float lit = max(dot(n, sun), 0.0);
    float rim = pow(1.0 - max(dot(n, -ray), 0.0), 4.0);
    float shine = pow(max(dot(n, normalize(sun - ray)), 0.0), 26.0);
    // Valleys hold shadow, crests hold light.
    float tall = smoothstep(-0.55, 0.75, h);
    float air = exp(-pow(max(dist - 1.8, 0.0) * 0.2, 1.9));
    vec3 dye = mix(uA1, uA2, 0.16 * smoothstep(-0.4, 1.0, sin(at.x * 0.35 + at.z * 0.24 + uTime * 0.05)));
    float energy = 0.012 + 0.8 * pow(lit, 2.2) * (0.2 + 0.8 * tall) + 0.3 * shine * tall + 0.12 * rim * tall;
    energy += 0.7 * near(p, 0.55) * lit + 0.6 * ripple(p) * (0.3 + lit);
    light = mix(light, hot(dye, energy * (1.25 + 0.85 * uLight)), air);
  }
}`,
    },
  ],
}
