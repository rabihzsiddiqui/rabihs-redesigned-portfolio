// components/background/desk/deskData.ts
// Generated together with the renders in public/desk: sizes, positions and byte ranges.

export const DESK = {
  /** Where the pictures were rendered from. window = left, right, bottom, top in tangents of the view angle */
  eye: { position: [-2.6, 4.8, 19.2], target: [0.5, 3.85, -3.0], window: [-0.475, 0.445, -0.72, 0.3] },
  wall: { z: -7.7, area: [-26.0, 20.0, -8.0, 24.0], range: [0.2263, 12.0], lamp: [-0.55, 3.3, 0.62] },
  sword: [[6.621, 6.598, -2.236], [6.56, 7.669, -2.092]],
  layers: {
    room: { rect: [0.0, 0.00032, 1.0, 0.582319], vertices: 5868, indices: 15618, low: [-40, -7.2359, -7.724], high: [40.3303, 0.0787, 30], vertexBytes: [0, 20162], indexBytes: [20164, 5349] },
    chair: { rect: [-0.842391, 0.0, 0.956522, 0.792673], vertices: 3555, indices: 14097, low: [-40, -7.2378, -7.724], high: [40.3303, 5.8547, 30], vertexBytes: [25516, 14806], indexBytes: [40324, 5296] },
    side: { rect: [0.951087, 0.0, 0.652174, 0.413247], vertices: 14, indices: 30, low: [-40, -7.2202, -7.724], high: [40.3303, -6.2562, 30], vertexBytes: [45620, 85], indexBytes: [45708, 27] },
    gear: { rect: [0.049361, 0.536515, 0.583807, 0.417681], vertices: 3006, indices: 11772, low: [-8.0947, -0.0352, -6.046], high: [2.9248, 9.359, -0.7909], vertexBytes: [45736, 13963], indexBytes: [59700, 4236] },
    pc: { rect: [0.700266, 0.526632, 0.193606, 0.222267], vertices: 6306, indices: 22968, low: [5.3535, -0.036, -5.9412], high: [7.8465, 4.8376, -1.0522], vertexBytes: [63936, 31287], indexBytes: [95224, 8336] },
    edge: { rect: [0.773757, 0.570685, 0.011989, 0.15859], vertices: 4, indices: 6, low: [5.377, 0.97, -1.1636], high: [5.5566, 4.38, -1.1385], vertexBytes: [103560, 39], indexBytes: [103600, 19] },
    back: { rect: [0.238677, 0.528835, 0.616785, 0.323188], vertices: 20492, indices: 73443, low: [-5.1505, -0.0375, -6.6205], high: [7.8389, 7.4558, -2.6299], vertexBytes: [103620, 91654], indexBytes: [195276, 27274] },
    epyon: { rect: [0.767984, 0.746896, 0.161634, 0.128554], vertices: 5795, indices: 20448, low: [6.1882, 4.8041, -3.8058], high: [9.0267, 7.6783, -1.5685], vertexBytes: [222552, 29470], indexBytes: [252024, 7814] },
    front: { rect: [0.056818, 0.384049, 0.869318, 0.251121], vertices: 18437, indices: 69558, low: [-7.9911, -2.8725, -3.4204], high: [8.2306, 2.1565, 0.1049], vertexBytes: [259840, 82477], indexBytes: [342320, 26929] },
  },
  screens: {
    phone: { position: [369252, 108], uv: [369360, 72], index: [369432, 48] },
    code: { position: [369480, 48], uv: [369528, 32], index: [369560, 12] },
    design: { position: [369572, 108], uv: [369680, 72], index: [369752, 48] },
    main: { position: [369800, 1620], uv: [371420, 1080], index: [372500, 1056] },
  },
} as const;

export type LayerName = keyof typeof DESK.layers;
