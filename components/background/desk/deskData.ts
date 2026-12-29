// components/background/desk/deskData.ts
// Generated together with the renders in public/desk: sizes, positions and byte ranges.

export const DESK = {
  /** Where the pictures were rendered from. window = left, right, bottom, top in tangents of the view angle */
  eye: { position: [-2.6, 4.8, 19.2], target: [0.5, 3.85, -3.0], window: [-0.475, 0.445, -0.72, 0.3] },
  wall: { z: -7.7, area: [-26.0, 20.0, -8.0, 24.0], range: [0.2286, 12.0], lamp: [-0.55, 3.3, 0.62] },
  sword: [[6.321, 6.598, -2.236], [6.26, 7.669, -2.092]],
  layers: {
    room: { rect: [0.0, 0.00032, 1.0, 0.582319], vertices: 7404, indices: 22410, low: [-40, -7.2359, -7.7377], high: [40.3303, 0.0787, 30], vertexBytes: [0, 26044], indexBytes: [26044, 7894] },
    gear: { rect: [0.049361, 0.536515, 0.583807, 0.417681], vertices: 3148, indices: 12375, low: [-8.0947, -0.0352, -6.046], high: [2.9248, 9.359, -0.7909], vertexBytes: [33940, 14678], indexBytes: [48620, 4459] },
    pc: { rect: [0.688055, 0.526231, 0.191829, 0.222667], vertices: 6291, indices: 22908, low: [5.0535, -0.036, -5.9412], high: [7.5465, 4.8376, -1.0522], vertexBytes: [53080, 31270], indexBytes: [84352, 8299] },
    edge: { rect: [0.759103, 0.570284, 0.011989, 0.158991], vertices: 4, indices: 6, low: [5.0771, 0.97, -1.1636], high: [5.2564, 4.38, -1.1385], vertexBytes: [92652, 39], indexBytes: [92692, 19] },
    back: { rect: [0.238677, 0.526231, 0.603464, 0.325991], vertices: 20616, indices: 74121, low: [-5.1505, -0.0375, -5.8678], high: [7.5356, 7.4558, -1.3202], vertexBytes: [92712, 91811], indexBytes: [184524, 27580] },
    epyon: { rect: [0.754885, 0.747097, 0.16119, 0.128554], vertices: 5801, indices: 20427, low: [5.8882, 4.8041, -3.8058], high: [8.7267, 7.6783, -1.5685], vertexBytes: [212104, 29506], indexBytes: [241612, 7856] },
    front: { rect: [0.045099, 0.384049, 0.887074, 0.254324], vertices: 13278, indices: 49794, low: [-8.1064, -2.8725, -3.4754], high: [8.4724, 2.2321, 0.1049], vertexBytes: [249468, 59999], indexBytes: [309468, 19019] },
  },
  screens: {
    phone: { position: [328488, 108], uv: [328596, 72], index: [328668, 48] },
    main: { position: [328716, 1620], uv: [330336, 1080], index: [331416, 1056] },
    code: { position: [332472, 48], uv: [332520, 32], index: [332552, 12] },
    design: { position: [332564, 108], uv: [332672, 72], index: [332744, 48] },
  },
} as const;

export type LayerName = keyof typeof DESK.layers;
