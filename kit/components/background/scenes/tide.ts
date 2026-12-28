import { CAMERA } from './glsl'
import type { Scene } from './stage'

// A night sea made of points, from the horizon to under your feet. The lens is focused on the middle
// distance, so the nearest points open into soft discs.
const COLUMNS = 300
const ROWS = 150

export const tide: Scene = {
  maxPixels: 3_400_000,
  passes: [
    {
      // Light coming up from behind the horizon.
      fragment: `
void main() {
  vec2 p = plane(vUv);
  float y = p.y + 0.02;
  float side = exp(-pow((p.x - 0.5 - 0.4 * uPointer.x) / 1.3, 2.0));
  float sky = y > 0.0 ? exp(-y * 3.4) : exp(y * 5.0);
  light = mix(uA1, uA2, side) * sky * (0.05 + 0.3 * side);
}`,
    },
    {
      mode: 'points',
      vertices: 1,
      instances: COLUMNS * ROWS,
      vertex: `${CAMERA}
out vec3 vLight;
flat out float vBlur;
void main() {
  float col = float(gl_InstanceID % ${COLUMNS}) / ${COLUMNS - 1}.0 * 2.0 - 1.0;
  float row = float(gl_InstanceID / ${COLUMNS});
  // Rows slide forward and wrap, so the sea never ends.
  float slide = uTime * 0.5;
  float depth = (row + fract(slide)) / ${ROWS}.0;
  float z = mix(-20.0, 5.4, 1.0 - pow(1.0 - depth, 1.35));
  float world = (floor(slide) - row) * 0.13;
  // Each row is as wide as the view at its distance, plus what the camera uncovers when it leans.
  float view = span().x / 2.1;
  float x = col * ((CAMERA - z) * view * 1.03 + abs(z) * 0.14) / (0.99 - 0.14 * view);
  float t = uTime * 0.42;
  float y = 0.62 * sin(x * 0.42 + t) * cos(world * 0.62 - t * 0.4) + 0.34 * sin(x * 0.85 - world * 0.8 + t * 1.2) + 0.12 * sin(x * 2.2 + world * 1.7 - t * 1.6);
  vec3 p = vec3(x, y * 0.95 - 1.7, z);
  p.yz = turn(-0.1) * p.yz;
  p = lean(p);
  gl_Position = project(p);
  float w = gl_Position.w;
  vec2 at = gl_Position.xy / w * span();
  float lift = near(at, 0.34) + ripple(at);
  gl_Position.y += lift * 0.16 * w;
  float crest = smoothstep(-0.55, 1.0, y) + 0.7 * lift;
  float blur = smoothstep(5.2, 2.2, w) + 0.25 * smoothstep(17.0, 26.0, w);
  float sharp = (1.4 + 1.9 * crest) * CAMERA / w;
  gl_PointSize = clamp((sharp + 20.0 * blur) * uScale, 1.2 * uScale, 60.0 * uScale);
  float area = sharp / (sharp + 14.0 * blur);
  float fade = smoothstep(0.0, 0.12, depth) * smoothstep(1.0, 0.92, depth);
  float e = fade * (0.35 + 3.6 * crest * crest) * mix(0.10, 1.0, area * area);
  vLight = hot(mix(uA1, uA2, clamp(crest * 0.7 + 0.25 * col + 0.1, 0.0, 1.0)), e);
  vBlur = blur;
}`,
      fragment: `
in vec3 vLight;
flat in float vBlur;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  // Out of focus a point is an even disc with a slightly brighter rim.
  float disc = smoothstep(1.0, 0.82, d) * (0.75 + 0.4 * d * d);
  light = vLight * mix(smoothstep(1.0, 0.3, d), disc, clamp(vBlur * 2.0, 0.0, 1.0));
}`,
    },
  ],
}
