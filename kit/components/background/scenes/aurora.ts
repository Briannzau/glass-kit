import type { Scene } from './stage'

// Curtains of light hanging over the page. Each has a crisp lower hem and fades upward in fine rays.
export const aurora: Scene = {
  maxPixels: 2_200_000,
  passes: [
    {
      fragment: `
void main() {
  vec2 p = plane(vUv);
  light = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    float t = uTime * (0.055 + 0.012 * f);
    float x = p.x * (0.75 + 0.16 * f) + f * 3.7;
    // The hem wanders, and folds back on itself where the curtain turns.
    float bend = noise(vec2(x * 0.7 + t, f * 5.0)) - 0.5;
    float hem = -0.62 + 0.26 * f + 1.05 * bend + 0.16 * sin(x * 2.0 - t * 5.0);
    float y = p.y - hem - 0.22 * near(p, 0.55) + 0.12 * ripple(p);
    // Rays lean with the curtain's turn and shimmer sideways.
    float rx = x * 1.0 + bend * 2.6 + y * 0.12;
    float rays = noise(vec2(rx * 6.0 + t * 7.0, t * 2.0 + f)) * 0.6 + noise(vec2(rx * 21.0 - t * 9.0, t * 3.0)) * 0.4;
    rays = smoothstep(0.18, 0.95, rays);
    float tall = 0.34 + 0.85 * noise(vec2(x * 0.9 - t * 1.5, 9.0 + f));
    float body = y > 0.0 ? exp(-y / tall * 1.9) : exp(y * 26.0);
    float patchy = smoothstep(0.1, 0.85, noise(vec2(x * 0.5 - t * 1.2, 20.0 + f * 3.0)));
    float e = body * patchy * (0.2 + 1.5 * rays) * (0.95 - 0.13 * f);
    float hemline = exp(-pow(y * 17.0, 2.0)) * patchy * (0.35 + rays);
    vec3 tint = mix(uA2, uA1, smoothstep(0.0, 0.8, y / tall));
    light += hot(tint, e * 0.9 + hemline * 0.45) + uA3 * 0.22 * e * smoothstep(0.5, 1.6, y / tall);
  }
}`,
    },
  ],
}
