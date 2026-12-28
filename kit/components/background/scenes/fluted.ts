import type { Scene } from './stage'

// Colored light moving behind a sheet of ribbed glass. Each rib is a small lens that squeezes the
// light behind it, and splits it a little at its edges.
export const fluted: Scene = {
  maxPixels: 2_600_000,
  passes: [
    {
      fragment: `
// The lights behind the glass: long soft shapes with a hot side.
vec3 lamps(vec2 p) {
  float t = uTime * 0.17;
  // Spread the lights out on wide windows so none of the glass goes dark for long.
  p.x /= max(1.0, span().x / 1.6);
  vec2 a = p - vec2(0.75 * sin(t * 0.9), 0.42 * cos(t * 0.7) + 0.1);
  a = turn(0.6 + 0.25 * sin(t * 0.5)) * a;
  vec2 b = p - vec2(1.15 * cos(t * 0.6 + 1.0), 0.5 * sin(t * 0.8) - 0.35);
  b = turn(-0.5) * b;
  vec2 c = p - vec2(-1.2 + 0.4 * sin(t * 0.7 + 2.0), -0.45 + 0.3 * cos(t));
  float ea = exp(-pow(length(a * vec2(0.62, 2.3)), 2.0) * 1.9);
  float eb = exp(-pow(length(b * vec2(0.6, 2.2)), 2.0) * 2.1);
  float ec = exp(-dot(c, c) * 2.2);
  return hot(uA1, 1.35 * ea * smoothstep(-0.7, 0.5, a.y)) + hot(uA2, 1.1 * eb) + uA3 * 0.4 * ec
    // A low glow in the room, so no corner of the glass ever goes empty.
    + mix(uA1, uA2, 0.5 + 0.5 * sin(p.x * 0.9 + t)) * 0.13;
}
void main() {
  vec2 p = plane(vUv);
  // Ribs lean a touch and keep one size on every window.
  float ribs = 7.5;
  float lane = (p.x + p.y * 0.1) * ribs;
  float s = fract(lane) * 2.0 - 1.0;
  float bend = s * (0.55 + 0.45 * s * s);
  vec2 off = vec2(-bend * 0.36, bend * 0.05);
  float split = 0.05 * s * s * s;
  light.r = lamps(p + off * (1.0 - split)).r;
  light.g = lamps(p + off).g;
  light.b = lamps(p + off * (1.0 + split * 1.6)).b;
  // The seam between ribs is dark on one side and catches light on the other.
  float shade = 0.25 + 0.75 * smoothstep(1.0, 0.1, abs(s + 0.15));
  float glint = exp(-pow((s - 0.86) * 13.0, 2.0));
  light += hot(mix(uA1, uA2, 0.5), 0.8 * near(p + off, 0.32) + ripple(p + off));
  light = light * shade + (light + mix(uA1, uA2, vUv.x) * 0.05) * glint * 0.75;
}`,
    },
  ],
}
