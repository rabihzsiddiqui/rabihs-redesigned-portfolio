// components/background/desk/shaders.ts
// GLSL for the desk. Every colour in here is already a display colour, except in
// the wall shader, which mixes light first and then applies the film curve that
// the renders used.

/** Objects: the path-traced picture, thrown onto plain geometry from where it was taken. */
export const plateVertex = /* glsl */ `
  uniform mat4 uPlate;
  uniform float uPush;
  varying vec4 vPlate;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPlate = uPlate * world;
    gl_Position = projectionMatrix * vec4((viewMatrix * world).xyz * uPush, 1.0);
  }
`;

export const plateFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec4 uRect;
  varying vec4 vPlate;
  void main() {
    vec2 uv = (vPlate.xy / vPlate.w - uRect.xy) / uRect.zw;
    vec4 color = texture2D(uMap, vec2(uv.x, 1.0 - uv.y));
    if (color.a < 0.006) discard;
    gl_FragColor = color;
  }
`;

/** Displays: the live canvas over the glass that the render left dark. */
export const screenVertex = /* glsl */ `
  uniform mat4 uPlate;
  varying vec4 vPlate;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPlate = uPlate * world;
    // A hair closer to the eye, straight along the view, so it wins from the frame around it
    gl_Position = projectionMatrix * vec4((viewMatrix * world).xyz * 0.996, 1.0);
  }
`;

export const screenFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform sampler2D uGlass;
  uniform vec4 uRect;
  uniform float uGain;
  varying vec4 vPlate;
  varying vec2 vUv;
  void main() {
    vec2 uv = (vPlate.xy / vPlate.w - uRect.xy) / uRect.zw;
    vec4 glass = texture2D(uGlass, vec2(uv.x, 1.0 - uv.y));
    vec3 picture = texture2D(uMap, vUv).rgb * uGain;
    // Fade over the last pixel, so the edge of the display stays smooth
    vec2 edge = min(vUv, 1.0 - vUv) / max(fwidth(vUv), vec2(1e-5));
    float cover = clamp(min(edge.x, edge.y), 0.0, 1.0);
    gl_FragColor = vec4(picture + glass.rgb * (1.0 - picture), 1.0) * cover;
  }
`;

export const wallVertex = /* glsl */ `
  varying vec2 vWall;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWall = world.xy;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const wallFragment = /* glsl */ `
  uniform sampler2D uBase;
  uniform sampler2D uThrow;
  uniform vec4 uWall;        // x0, y0, width, height covered by the pictures
  uniform vec2 uRange;       // brightest value stored in each picture
  uniform vec3 uLamp;        // projector: x, y, distance from the wall
  uniform float uTime;
  varying vec2 vWall;

  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  float noise(float x) {
    float i = floor(x);
    float f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(hash(i), hash(i + 1.0), f);
  }
  float streaks(float x) {
    return (noise(x) + 0.5 * noise(x * 2.0 + 37.0) + 0.25 * noise(x * 4.0 + 74.0)) / 1.75;
  }

  // Film curve fitted to the one used for the renders
  vec3 film(vec3 c) {
    const mat3 toWide = mat3(0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956);
    const mat3 fromWide = mat3(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187);
    const mat3 inset = mat3(0.8566272, 0.1373190, 0.1118982, 0.0951212, 0.7612420, 0.0767994, 0.0482516, 0.1014390, 0.8113024);
    const mat3 outset = mat3(1.1271006, -0.1413298, -0.1413298, -0.1106066, 1.1578237, -0.1106066, -0.0164939, -0.0164939, 1.2519364);
    c = inset * (toWide * (c * 0.5793));
    c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0);
    c = clamp((c - 0.4364) * 1.2202 + 0.4364, 0.0, 1.0);
    vec3 c2 = c * c;
    vec3 c4 = c2 * c2;
    c = 15.5 * c4 * c2 - 40.14 * c4 * c + 31.96 * c4 - 6.868 * c2 * c + 0.4298 * c2 + 0.1191 * c - 0.00232;
    c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 0.955);
    c = fromWide * pow(max(outset * c, 0.0), vec3(2.2));
    c = clamp(c, 0.0, 1.0);
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  }

  void main() {
    vec2 uv = (vWall - uWall.xy) / uWall.zw;
    uv.y = 1.0 - uv.y;
    vec3 base = pow(texture2D(uBase, uv).rgb, vec3(2.4)) * uRange.x;
    float reach = pow(texture2D(uThrow, uv).r, 2.4) * uRange.y;

    // Rays fan out from the projector and slide past each other
    vec2 d = vWall - uLamp.xy;
    float angle = atan(d.x, d.y);
    float away = length(d) / uLamp.z;
    float broad = streaks(angle * 5.2 + 3.7 + uTime * 0.035) * 0.62 + streaks(angle * 4.1 + 61.0 - uTime * 0.05) * 0.38;
    float ray = pow(max(broad - 0.30, 0.0) * 2.9, 2.0);
    float fine = noise(angle * 17.0 + 9.1 + uTime * 0.09) * 0.7 + noise(angle * 34.0 - uTime * 0.12) * 0.35 + 0.5;
    float fan = pow(max(cos(clamp(angle * 0.82, -1.57, 1.57)), 0.0), 1.5);
    // Looking up, the rays carry further, so the view above the desk is not just dark wall
    float lift = smoothstep(0.0, 0.24, -viewMatrix[1][2]);
    float light = ray * fine * fan * exp(-mix(0.115, 0.045, lift) * away);
    float heat = clamp((ray * fan * exp(-0.05 * away) - 0.12) / 0.63, 0.0, 1.0);
    vec3 tint = mix(vec3(0.0030, 0.0452, 1.0), vec3(0.0097, 0.7682, 1.0), heat);
    gl_FragColor = vec4(film(base + reach * light * tint), 1.0);
  }
`;

/** Slow dust in the projector light. */
export const dustVertex = /* glsl */ `
  attribute vec4 seed;
  uniform float uTime;
  uniform float uScale;
  varying float vGlow;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.05 * (0.6 + seed.x) + seed.y * 40.0) * 0.9;
    p.y += mod(seed.z * 9.0 + uTime * (0.03 + 0.05 * seed.x), 9.0);
    p.z += cos(uTime * 0.04 * (0.6 + seed.y) + seed.x * 40.0) * 0.7;
    vec4 view = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = uScale * (0.024 + 0.026 * seed.w) / -view.z;
    // Only the light above the monitors is bright enough to show it
    vGlow = (0.35 + 0.65 * seed.w) * (0.55 + 0.45 * sin(uTime * (0.3 + seed.x * 0.5) + seed.z * 30.0)) * smoothstep(3.5, 6.5, p.y);
  }
`;

export const dustFragment = /* glsl */ `
  varying float vGlow;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float a = 1.0 - smoothstep(0.0, 1.0, r);
    gl_FragColor = vec4(vec3(0.42, 0.68, 1.0) * a * a * vGlow * 0.34, 0.0);
  }
`;

/** Soft light around the beam sword. */
export const glowVertex = /* glsl */ `
  uniform vec3 uFrom;
  uniform vec3 uTo;
  varying vec2 vAt;
  void main() {
    vec4 a = viewMatrix * vec4(uFrom, 1.0);
    vec4 b = viewMatrix * vec4(uTo, 1.0);
    vec2 along = normalize(b.xy - a.xy);
    vec2 side = vec2(along.y, -along.x);
    vec4 p = mix(a, b, uv.y);
    p.xy += side * (uv.x - 0.5) * 1.5 + along * (uv.y - 0.5) * 0.8;
    vAt = uv;
    // Just in front of the blade
    gl_Position = projectionMatrix * vec4(p.xyz * 0.99, 1.0);
  }
`;

export const glowFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vAt;
  void main() {
    float x = abs(vAt.x - 0.5) * 2.0;
    float y = smoothstep(0.0, 0.32, vAt.y) * (1.0 - smoothstep(0.6, 1.0, vAt.y));
    float glow = (exp(-x * x * 60.0) * 0.55 + exp(-x * x * 7.0) * 0.45) * (1.0 - x) * y;
    float pulse = 0.82 + 0.12 * sin(uTime * 2.1) + 0.06 * sin(uTime * 13.0);
    gl_FragColor = vec4(vec3(0.10, 0.92, 0.24) * glow * pulse * 0.6, 0.0);
  }
`;

// ── Finishing passes ──────────────────────────────────────────────────────────

export const passVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** Halves the picture with a soft 13 tap filter. The first step keeps bright areas only in alpha. */
export const shrinkFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uTexel;
  uniform float uFirst;
  varying vec2 vUv;
  vec4 tap(float x, float y) {
    vec4 c = texture2D(uMap, vUv + vec2(x, y) * uTexel);
    if (uFirst > 0.5) {
      float peak = max(c.r, max(c.g, c.b));
      c.a = smoothstep(0.62, 1.0, peak);
    }
    return c;
  }
  void main() {
    vec4 c = tap(0.0, 0.0) * 0.125;
    c += (tap(-2.0, 2.0) + tap(2.0, 2.0) + tap(-2.0, -2.0) + tap(2.0, -2.0)) * 0.03125;
    c += (tap(0.0, 2.0) + tap(-2.0, 0.0) + tap(2.0, 0.0) + tap(0.0, -2.0)) * 0.0625;
    c += (tap(-1.0, 1.0) + tap(1.0, 1.0) + tap(-1.0, -1.0) + tap(1.0, -1.0)) * 0.125;
    gl_FragColor = c;
  }
`;

/** Widens one level and adds the next larger one. */
export const growFragment = /* glsl */ `
  uniform sampler2D uSmall;
  uniform sampler2D uMap;
  uniform vec2 uTexel;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uSmall, vUv) * 4.0;
    c += (texture2D(uSmall, vUv + vec2(uTexel.x, 0.0)) + texture2D(uSmall, vUv - vec2(uTexel.x, 0.0))) * 2.0;
    c += (texture2D(uSmall, vUv + vec2(0.0, uTexel.y)) + texture2D(uSmall, vUv - vec2(0.0, uTexel.y))) * 2.0;
    c += texture2D(uSmall, vUv + uTexel) + texture2D(uSmall, vUv - uTexel);
    c += texture2D(uSmall, vUv + vec2(uTexel.x, -uTexel.y)) + texture2D(uSmall, vUv + vec2(-uTexel.x, uTexel.y));
    gl_FragColor = mix(texture2D(uMap, vUv), c / 16.0, 0.62);
  }
`;

/** Glow, blur for reading pages, soft vignette and a little grain against banding. */
export const finishFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform sampler2D uSoft;
  uniform float uBlur;
  uniform float uClear;
  uniform float uSeed;
  varying vec2 vUv;
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  void main() {
    vec3 sharp = texture2D(uMap, vUv).rgb;
    vec4 soft = texture2D(uSoft, vUv);
    vec3 c = mix(sharp, soft.rgb, uBlur * (1.0 - smoothstep(uClear - 0.05, uClear + 0.05, vUv.x)));
    vec3 glow = soft.rgb * (soft.a * 0.9 + 0.10);
    c = 1.0 - (1.0 - c) * (1.0 - glow * 0.42);
    vec2 d = vUv - vec2(0.5, 0.52);
    c *= 1.0 - dot(d, d) * 0.42;
    // Shadows settle on the navy of the interface instead of plain black
    c = mix(vec3(0.021, 0.040, 0.098), vec3(1.0), c);
    c += (hash(gl_FragCoord.xy + uSeed) - 0.5) * 0.014;
    gl_FragColor = vec4(c, 1.0);
  }
`;
