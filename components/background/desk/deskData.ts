// components/background/desk/deskData.ts
// Generated together with the renders in public/desk: sizes, positions and byte ranges.

export const DESK = {
  /** Where the pictures were rendered from. window = left, right, bottom, top in tangents of the view angle */
  eye: { position: [-2.6, 4.8, 19.2], target: [0.5, 3.85, -3.0], window: [-0.475, 0.445, -0.72, 0.3] },
  /** range = brightest value in its picture, shade = brightest factor in wall-shade, paint = its colour, times the power of an LED */
  wall: { z: -7.7, area: [-26.0, 20.0, -8.0, 24.0], range: 0.1917, shade: 2.0, paint: [3.3536, 3.9193, 5.4201] },
  /** The orange peel on the wall: size of its tile, and the slope that a full step in its picture stands for */
  relief: { size: 12.8, height: 0.015525 },
  /** LED strip behind the main monitor, per group of LEDs: x, y, distance to the wall. Up the left side, along the top, down the right side.
      wide = how far they reach sideways, times that distance */
  strip: { sides: [4, 8, 4], wide: 5.1446, leds: [[-4.355, 3.33, 3.669], [-4.355, 4.27, 3.669], [-4.355, 5.21, 3.669], [-4.355, 6.15, 3.669], [-3.898, 6.645, 3.588], [-2.984, 6.645, 3.449], [-2.07, 6.645, 3.357], [-1.157, 6.645, 3.311], [-0.243, 6.645, 3.311], [0.67, 6.645, 3.357], [1.584, 6.645, 3.449], [2.498, 6.645, 3.588], [2.955, 6.15, 3.669], [2.955, 5.21, 3.669], [2.955, 4.27, 3.669], [2.955, 3.33, 3.669]] },
  sword: [[6.621, 6.598, -2.236], [6.56, 7.669, -2.092]],
  layers: {
    room: { rect: [0.0, 0.00032, 1.0, 0.582319], lit: 0.204, vertices: 5868, indices: 15618, low: [-40, -7.2359, -7.724], high: [40.3303, 0.0787, 30], vertexBytes: [0, 20162], indexBytes: [20164, 5349] },
    chair: { rect: [-0.842391, 0.000458, 1.081283, 0.84168], lit: 0.055, vertices: 3617, indices: 14148, low: [-40, -7.2378, -7.724], high: [40.3303, 5.8444, 30], vertexBytes: [25516, 15210], indexBytes: [40728, 5267] },
    side: { rect: [0.951087, 0.0, 0.652174, 0.413247], lit: 0, vertices: 14, indices: 30, low: [-40, -7.2202, -7.724], high: [40.3303, -6.2562, 30], vertexBytes: [45996, 85], indexBytes: [46084, 27] },
    gear: { rect: [0.049361, 0.536515, 0.583807, 0.417681], lit: 0.053, vertices: 3002, indices: 11757, low: [-8.0947, -0.0352, -6.046], high: [2.9248, 9.359, -0.7909], vertexBytes: [46112, 13951], indexBytes: [60064, 4231] },
    pc: { rect: [0.700266, 0.526632, 0.193606, 0.222267], lit: 0.229, vertices: 6306, indices: 22968, low: [5.3535, -0.036, -5.9412], high: [7.8465, 4.8376, -1.0522], vertexBytes: [64296, 31287], indexBytes: [95584, 8336] },
    edge: { rect: [0.773757, 0.570685, 0.011989, 0.15859], lit: 0, vertices: 4, indices: 6, low: [5.377, 0.97, -1.1636], high: [5.5566, 4.38, -1.1385], vertexBytes: [103920, 39], indexBytes: [103960, 19] },
    back: { rect: [0.238677, 0.528835, 0.616785, 0.323188], lit: 1.931, vertices: 20488, indices: 73470, low: [-5.1505, -0.0375, -6.6205], high: [7.8389, 7.4558, -2.6299], vertexBytes: [103980, 91653], indexBytes: [195636, 27352] },
    epyon: { rect: [0.767762, 0.746896, 0.162078, 0.128554], lit: 0.026, vertices: 5796, indices: 20448, low: [6.1882, 4.8041, -3.8058], high: [9.0267, 7.6783, -1.5685], vertexBytes: [222988, 29477], indexBytes: [252468, 7843] },
    front: { rect: [0.056108, 0.391736, 0.870028, 0.243434], lit: 0.099, vertices: 18032, indices: 68235, low: [-7.9888, -2.8725, -3.4204], high: [8.2306, 2.1565, 0.1049], vertexBytes: [260312, 80715], indexBytes: [341028, 26481] },
  },
  screens: {
    phone: { position: [367512, 108], uv: [367620, 72], index: [367692, 48] },
    code: { position: [367740, 48], uv: [367788, 32], index: [367820, 12] },
    design: { position: [367832, 108], uv: [367940, 72], index: [368012, 48] },
    main: { position: [368060, 1620], uv: [369680, 1080], index: [370760, 1056] },
  },
} as const;

export type LayerName = keyof typeof DESK.layers;
