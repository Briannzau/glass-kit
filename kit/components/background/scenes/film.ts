import { FRAME_VERTEX } from './glsl'

// The camera side: spreads bright light into a wide soft glow (bloom), then develops the frame.
// Bloom halves the picture a few times, then adds the sizes back from the smallest up.

export const FILM_VERTEX = `#version 300 es
precision highp float;
${FRAME_VERTEX}`

export const SHRINK = `#version 300 es
precision highp float;
uniform sampler2D uFrom;
uniform vec2 uStep;
in vec2 vUv;
out vec4 color;
void main() {
  vec3 c = texture(uFrom, vUv).rgb * 4.0;
  c += texture(uFrom, vUv + uStep).rgb + texture(uFrom, vUv - uStep).rgb;
  c += texture(uFrom, vUv + vec2(uStep.x, -uStep.y)).rgb + texture(uFrom, vUv - vec2(uStep.x, -uStep.y)).rgb;
  // A stray hot pixel would flicker once blurred.
  color = vec4(min(c / 8.0, vec3(24.0)), 1.0);
}`

export const GROW = `#version 300 es
precision highp float;
uniform sampler2D uFrom;
uniform vec2 uStep;
in vec2 vUv;
out vec4 color;
void main() {
  vec3 c = vec3(0.0);
  c += texture(uFrom, vUv + vec2(uStep.x * 2.0, 0.0)).rgb + texture(uFrom, vUv - vec2(uStep.x * 2.0, 0.0)).rgb;
  c += texture(uFrom, vUv + vec2(0.0, uStep.y * 2.0)).rgb + texture(uFrom, vUv - vec2(0.0, uStep.y * 2.0)).rgb;
  c += 2.0 * (texture(uFrom, vUv + uStep).rgb + texture(uFrom, vUv - uStep).rgb);
  c += 2.0 * (texture(uFrom, vUv + vec2(uStep.x, -uStep.y)).rgb + texture(uFrom, vUv - vec2(uStep.x, -uStep.y)).rgb);
  color = vec4(c / 12.0, 1.0);
}`

export const DEVELOP = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uFrom;
uniform sampler2D uBloom;
uniform vec3 uBg;
uniform vec2 uSize;
uniform float uLight, uGlow, uGrain, uReveal, uFrame;
in vec2 vUv;
out vec4 color;
float speck(uvec2 p, uint f) {
  uint h = p.x * 1973u + p.y * 9277u + f * 26699u;
  h = (h ^ (h >> 15u)) * 2246822519u;
  h = (h ^ (h >> 13u)) * 3266489917u;
  return float(h ^ (h >> 16u)) / 4294967295.0;
}
vec3 screen(vec3 c) { return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
void main() {
  vec3 light = texture(uFrom, vUv).rgb + texture(uBloom, vUv).rgb * mix(0.1, 0.05, uLight) * uGlow;
  // Opens like an iris the first time a scene appears.
  vec2 p = (vUv * 2.0 - 1.0) * vec2(uSize.x / uSize.y, 1.0);
  light *= smoothstep(0.0, 1.0, uReveal * 2.6 - length(p) * 0.6);
  vec3 c;
  if (uLight > 0.5) {
    // On paper light turns into a wash of color, like watercolor: it tints the page and never whitens it.
    float most = max(max(light.r, light.g), max(light.b, 1e-4));
    vec3 ink = screen(light / most);
    float wash = 1.0 - exp(-most * 0.8);
    c = screen(uBg) * mix(vec3(1.0), ink, 0.62 * wash);
  } else {
    light *= 1.0 - 0.28 * smoothstep(0.55, 1.5, length(vUv * 2.0 - 1.0));
    // A soft toe keeps the shadows black, the shoulder rolls highlights off.
    light *= light / (light + 0.05);
    c = screen(uBg * 0.8 + (1.0 - uBg) * (1.0 - exp(-light)));
  }
  // Grain sits in the mids like film, plus half a step of dither so dark falloffs never band.
  float g = speck(uvec2(gl_FragCoord.xy), uint(uFrame)) - 0.5;
  float mid = dot(c, vec3(0.3, 0.6, 0.1));
  c += g * (uGrain * (0.02 + 0.2 * mid * (1.0 - mid)) * (1.0 - 0.8 * uLight) + 1.0 / 255.0);
  color = vec4(c, 1.0);
}`
