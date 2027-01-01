// components/background/desk/shaders.ts
// GLSL for the desk. Colours in here are display colours, ready for the screen. Only
// the light of the LED strip is worked out as light, and then goes through the same
// film curve as the renders.

import { DESK } from "./deskData";
import { daylightShader, LEDS } from "./strip";

/** Most strips that a view on the main monitor slides in with */
export const STRIP_COUNT = 5;

const number = (value: number) => value.toFixed(6);
const vector = (values: readonly number[]) => `vec${values.length}(${values.map(number).join(", ")})`;

/** The strip: where its groups of LEDs are (x, y, distance to the wall) and what they give off. */
const stripUniforms = /* glsl */ `
  uniform vec3 uLeds[${LEDS}];
  uniform vec3 uLight[${LEDS}];
`;
const [LEFT, TOP] = DESK.strip.sides;
/** Colour of the wall under the strip. Strips like this one can be told the colour of the wall, to make up for it.
    This one was, so an orange screen gives an orange wall even though the paint is blue. */
const [r, g, b] = DESK.wall.paint;
const grey = 0.2126 * r + 0.7152 * g + 0.0722 * b;
const PAINT = DESK.wall.paint.map((value) => value * 0.25 + grey * 0.75);
const [x0, x1, y0, y1] = DESK.wall.area;
/** Adds something to the left side, the top or the right side, depending on the group. */
const addToSide = (what: string) => `if (i < ${LEFT}) vLeft += ${what}; else if (i < ${LEFT + TOP}) vTop += ${what}; else vRight += ${what};`;

/** Objects: the path-traced picture, thrown onto plain geometry from where it was taken.
    With LIT, plus the light of the strip. */
export const plateVertex = /* glsl */ `
  uniform mat4 uPlate;
  uniform float uPush;
  varying vec4 vPlate;
  // Drawn twice, by two programs that have to agree on the depth to the last bit
  invariant gl_Position;
  #ifdef LIT
    ${stripUniforms}
    varying vec3 vLeft;
    varying vec3 vTop;
    varying vec3 vRight;
  #endif
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPlate = uPlate * world;
    gl_Position = projectionMatrix * vec4((viewMatrix * world).xyz * uPush, 1.0);
    #ifdef LIT
      // Each side has one colour here: a mix in which the nearest LEDs count the most
      vLeft = vTop = vRight = vec3(0.0);
      vec3 total = vec3(0.0);
      for (int i = 0; i < ${LEDS}; i++) {
        vec3 away = vec3(uLeds[i].xy, ${number(DESK.wall.z)} + uLeds[i].z) - world.xyz;
        float near = 1.0 / (4.0 + dot(away, away));
        near *= near;
        ${addToSide("uLight[i] * near")}
        total += near * vec3(i < ${LEFT}, i >= ${LEFT} && i < ${LEFT + TOP}, i >= ${LEFT + TOP});
      }
      vLeft /= total.x;
      vTop /= total.y;
      vRight /= total.z;
    #endif
  }
`;

export const plateFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec4 uRect;
  varying vec4 vPlate;
  #ifdef LIT
    uniform sampler2D uLit;    // four pictures: what the left side, the top and the right side add, and bare colours
    uniform float uReach;      // brightest value stored in the first three
    varying vec3 vLeft;
    varying vec3 vTop;
    varying vec3 vRight;
  #endif
  void main() {
    vec2 uv = (vPlate.xy / vPlate.w - uRect.xy) / uRect.zw;
    uv.y = 1.0 - uv.y;
    vec4 color = texture2D(uMap, uv);
    if (color.a < 0.006) discard;
    #ifdef LIT
      vec2 at = clamp(uv, 0.004, 0.996) * 0.5;
      vec3 sides = vec3(texture2D(uLit, at).r, texture2D(uLit, at + vec2(0.5, 0.0)).r, texture2D(uLit, at + vec2(0.0, 0.5)).r);
      sides = pow(sides, vec3(2.2)) * uReach;
      vec3 bare = pow(texture2D(uLit, at + 0.5).rgb, vec3(2.2));
      vec3 light = (vLeft * sides.x + vTop * sides.y + vRight * sides.z) * bare / max(dot(bare, vec3(0.2126, 0.7152, 0.0722)), 0.02);
      // Back to light, add the strip, and develop it again. This curve stays within 2% of film() below and can be turned around
      vec3 c = min(color.rgb / color.a, 1.0);
      c = 0.2226 * c / (1.02 - c) + light;
      color.rgb = min(1.02 * c / (c + 0.2226), 1.0) * color.a;
    #endif
    gl_FragColor = color;
  }
`;

/** Displays: a picture over the glass that the render left dark. */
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
  #ifdef MAIN
    // The main monitor is a stack: wallpaper, colour of a project, clock and dock, and a view that slides in
    uniform float uDaylit;
    uniform float uTime;
    uniform vec3 uTone;
    uniform float uToned;
    uniform sampler2D uIdle;
    uniform float uIdling;
    uniform sampler2D uBack;     // what the view sits on
    uniform sampler2D uView;
    uniform float uShown;
    uniform float uSlide;
    uniform vec3 uStrips[${STRIP_COUNT}];   // see STRIPS in paintScreens.ts
    ${daylightShader}

    // Hue of the tone, light and dark of the picture: "color" of the canvas blend modes
    vec3 colorize(vec3 picture, vec3 tone) {
      const vec3 weight = vec3(0.3, 0.59, 0.11);
      float l = dot(picture, weight);
      vec3 c = tone + l - dot(tone, weight);
      float low = min(c.r, min(c.g, c.b));
      float high = max(c.r, max(c.g, c.b));
      if (low < 0.0) c = l + (c - l) * l / (l - low);
      if (high > 1.0) c = l + (c - l) * (1.0 - l) / (high - l);
      return c;
    }

    vec3 screen() {
      vec3 c = texture2D(uMap, vec2(vUv.x, 1.0 - vUv.y)).rgb;
      if (uToned > 0.0) c = mix(c, colorize(c, uTone), uToned);
      if (uIdling > 0.0) {
        vec4 idle = texture2D(uIdle, vUv) * uIdling;
        c = c * (1.0 - idle.a) + idle.rgb;
      }
      if (uShown > 0.0) {
        vec3 strip = uStrips[${STRIP_COUNT} - 1];
        for (int i = ${STRIP_COUNT} - 2; i >= 0; i--) if (1.0 - vUv.y < uStrips[i].x) strip = uStrips[i];
        float from = (vUv.x - uSlide * strip.y) / (1.0 + uSlide * strip.z);
        vec4 back = texture2D(uBack, vUv);
        // The size of a pixel comes from the place on the screen, as it jumps between two strips
        vec4 view = textureGrad(uView, vec2(from, vUv.y), dFdx(vUv), dFdy(vUv));
        view += back * (1.0 - view.a);
        c = c * (1.0 - view.a * uShown) + view.rgb * uShown;
      }
      if (uDaylit > 0.0) c = min(c * mix(vec3(1.0), daylight(vUv, uTime), uDaylit), 1.0);
      return c;
    }
  #else
    vec3 screen() { return texture2D(uMap, vUv).rgb; }
  #endif
  void main() {
    vec2 uv = (vPlate.xy / vPlate.w - uRect.xy) / uRect.zw;
    vec4 glass = texture2D(uGlass, vec2(uv.x, 1.0 - uv.y));
    vec3 picture = screen() * uGain;
    // Fade over the last pixel, so the edge of the display stays smooth
    vec2 edge = min(vUv, 1.0 - vUv) / max(fwidth(vUv), vec2(1e-5));
    float cover = clamp(min(edge.x, edge.y), 0.0, 1.0);
    gl_FragColor = vec4(picture + glass.rgb * (1.0 - picture), 1.0) * cover;
  }
`;

/** The wall: a picture of it with the strip off, plus the strip. What changes slowly across the wall is worked out per
    corner of a fine mesh: the light of each side, and how much of it comes from the side and from above, for the bumps. */
export const wallVertex = /* glsl */ `
  ${stripUniforms}
  varying vec2 vWall;
  varying vec3 vLeft;
  varying vec3 vTop;
  varying vec3 vRight;
  varying vec3 vAcross;
  varying vec3 vUp;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWall = world.xy;
    vLeft = vTop = vRight = vAcross = vUp = vec3(0.0);
    // Looking up from the desk the glow spreads further, or there would only be dark wall to see
    float up = smoothstep(0.0, 0.24, -viewMatrix[1][2]);
    float spread = mix(1.0, 4.0, up);
    // How bright: every group of LEDs lights a wide patch
    float bright = 0.0;
    float total = 0.0;
    float near[${LEDS}];
    for (int i = 0; i < ${LEDS}; i++) {
      vec2 away = uLeds[i].xy - world.xy;
      float gap = uLeds[i].z * uLeds[i].z * spread;
      float aside = dot(away, away);
      float far = gap + aside;
      bright += spread * gap / (far * far) * max(1.0 - sqrt(aside / gap) / ${number(DESK.strip.wide)}, 0.0);
      near[i] = 1.0 / ((2.0 + aside) * (2.0 + aside));
      total += near[i];
    }
    // and a little more right behind the edge of the monitor, which draws its outline
    bright += total * 0.16;
    // Which colour: the nearest groups count the most, so that neighbours do not blend into white
    for (int i = 0; i < ${LEDS}; i++) {
      vec2 away = uLeds[i].xy - world.xy;
      vec3 light = uLight[i] * near[i] * bright / total;
      ${addToSide("light")}
      vAcross += light * away.x / uLeds[i].z;
      vUp += light * away.y / uLeds[i].z;
    }
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const wallFragment = /* glsl */ `
  uniform sampler2D uBase;
  uniform sampler2D uShade;    // four pictures: shadows on the light of the left side, the top and the right side
  uniform sampler2D uRelief;   // height of the bumps, repeats
  varying vec2 vWall;
  varying vec3 vLeft;
  varying vec3 vTop;
  varying vec3 vRight;
  varying vec3 vAcross;
  varying vec3 vUp;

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
    vec2 uv = (vWall - ${vector([x0, y0])}) / ${vector([x1 - x0, y1 - y0])};
    uv.y = 1.0 - uv.y;
    vec3 base = pow(texture2D(uBase, uv).rgb, vec3(2.4)) * ${number(DESK.wall.range)};

    vec2 at = clamp(uv, 0.004, 0.996) * 0.5;
    vec3 shade = vec3(texture2D(uShade, at).r, texture2D(uShade, at + vec2(0.5, 0.0)).r, texture2D(uShade, at + vec2(0.0, 0.5)).r) * ${number(DESK.wall.shade)};
    vec3 bare = vLeft + vTop + vRight;
    vec3 light = vLeft * shade.x + vTop * shade.y + vRight * shade.z;

    // Bumps that lean towards the strip catch more of it
    vec2 bump = vec2(vWall.x, -vWall.y) / ${number(DESK.relief.size)};
    const float side = 1.0 / 512.0;
    float height = texture2D(uRelief, bump).r;
    vec2 slope = vec2(texture2D(uRelief, bump + vec2(side, 0.0)).r - height, texture2D(uRelief, bump - vec2(0.0, side)).r - height) * ${number(DESK.relief.height / DESK.relief.size * 512)};
    light = max(light - (vAcross * slope.x + vUp * slope.y) * light / max(bare, 1e-5), 0.0);

    gl_FragColor = vec4(film(base + light * ${vector(PAINT)}), 1.0);
  }
`;

/** Slow dust in the light of the strip. */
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
  uniform vec3 uColor;
  varying float vGlow;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float a = 1.0 - smoothstep(0.0, 1.0, r);
    gl_FragColor = vec4(uColor * a * a * vGlow * 0.34, 0.0);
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
    c = mix(vec3(0.008, 0.017, 0.045), vec3(1.0), c);
    c += (hash(gl_FragCoord.xy + uSeed) - 0.5) * 0.014;
    gl_FragColor = vec4(c, 1.0);
  }
`;
