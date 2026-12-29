// components/background/desk/deskData.ts
// Generated together with the renders in public/desk: sizes, positions and byte ranges.

export const DESK = {
  /** Where the pictures were rendered from. window = left, right, bottom, top in tangents of the view angle */
  eye: { position: [-2.6, 4.8, 19.2], target: [0.5, 3.85, -3.0], window: [-0.475, 0.445, -0.72, 0.3] },
  wall: { z: -7.7, area: [-26.0, 20.0, -8.0, 24.0], range: [0.2263, 12.0], lamp: [-0.55, 3.3, 0.62] },
  sword: [[6.621, 6.598, -2.236], [6.56, 7.669, -2.092]],
  layers: {
    room: { rect: [0.0, 0.00032, 1.0, 0.582319], vertices: 5868, indices: 15618, low: [-40, -7.2359, -7.724], high: [40.3303, 0.0787, 30], vertexBytes: [0, 20162], indexBytes: [20164, 5349] },
    chair: { rect: [-0.842391, 0.000458, 1.081283, 0.84168], vertices: 3617, indices: 14148, low: [-40, -7.2378, -7.724], high: [40.3303, 5.8444, 30], vertexBytes: [25516, 15210], indexBytes: [40728, 5267] },
    side: { rect: [0.951087, 0.0, 0.652174, 0.413247], vertices: 14, indices: 30, low: [-40, -7.2202, -7.724], high: [40.3303, -6.2562, 30], vertexBytes: [45996, 85], indexBytes: [46084, 27] },
    gear: { rect: [0.049361, 0.536515, 0.583807, 0.417681], vertices: 3011, indices: 11793, low: [-8.0947, -0.0352, -6.046], high: [2.9248, 9.359, -0.7909], vertexBytes: [46112, 13981], indexBytes: [60096, 4244] },
    pc: { rect: [0.700266, 0.526632, 0.193606, 0.222267], vertices: 6306, indices: 22968, low: [5.3535, -0.036, -5.9412], high: [7.8465, 4.8376, -1.0522], vertexBytes: [64340, 31287], indexBytes: [95628, 8336] },
    edge: { rect: [0.773757, 0.570685, 0.011989, 0.15859], vertices: 4, indices: 6, low: [5.377, 0.97, -1.1636], high: [5.5566, 4.38, -1.1385], vertexBytes: [103964, 39], indexBytes: [104004, 19] },
    back: { rect: [0.238677, 0.528835, 0.616785, 0.323188], vertices: 20489, indices: 73473, low: [-5.1505, -0.0375, -6.6205], high: [7.8389, 7.4558, -2.6299], vertexBytes: [104024, 91686], indexBytes: [195712, 27365] },
    epyon: { rect: [0.767984, 0.746896, 0.161634, 0.128554], vertices: 5793, indices: 20442, low: [6.1882, 4.8041, -3.8058], high: [9.0267, 7.6783, -1.5685], vertexBytes: [223080, 29466], indexBytes: [252548, 7828] },
    front: { rect: [0.056108, 0.391736, 0.870028, 0.243434], vertices: 18032, indices: 68235, low: [-7.9888, -2.8725, -3.4204], high: [8.2306, 2.1565, 0.1049], vertexBytes: [260376, 80715], indexBytes: [341092, 26481] },
  },
  screens: {
    phone: { position: [367576, 108], uv: [367684, 72], index: [367756, 48] },
    code: { position: [367804, 48], uv: [367852, 32], index: [367884, 12] },
    design: { position: [367896, 108], uv: [368004, 72], index: [368076, 48] },
    main: { position: [368124, 1620], uv: [369744, 1080], index: [370824, 1056] },
  },
} as const;

export type LayerName = keyof typeof DESK.layers;
