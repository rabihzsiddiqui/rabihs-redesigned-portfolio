// components/background/desk/deskData.ts
// Generated together with the renders in public/desk: sizes, positions and byte ranges.

export const DESK = {
  /** Where the pictures were rendered from. window = left, right, bottom, top in tangents of the view angle */
  eye: { position: [-2.6, 4.8, 19.2], target: [0.5, 3.85, -3.0], window: [-0.475, 0.445, -0.72, 0.3] },
  wall: { z: -7.7, area: [-26.0, 20.0, -8.0, 24.0], range: [0.2286, 12.0], lamp: [-0.55, 3.3, 0.62] },
  sword: [[6.321, 6.598, -2.236], [6.26, 7.669, -2.092]],
  layers: {
    room: { rect: [0.0, 0.00032, 1.0, 0.582319], vertices: 7404, indices: 22410, low: [-40, -7.2359, -7.7377], high: [40.3303, 0.0787, 30], vertexBytes: [0, 26044], indexBytes: [26044, 7894] },
    gear: { rect: [0.049361, 0.536515, 0.583807, 0.417681], vertices: 3142, indices: 12348, low: [-8.0947, -0.0352, -6.046], high: [2.9248, 9.359, -0.7909], vertexBytes: [33940, 14652], indexBytes: [48592, 4448] },
    pc: { rect: [0.688055, 0.526231, 0.191829, 0.222667], vertices: 6291, indices: 22908, low: [5.0535, -0.036, -5.9412], high: [7.5465, 4.8376, -1.0522], vertexBytes: [53040, 31270], indexBytes: [84312, 8299] },
    edge: { rect: [0.759103, 0.570284, 0.011989, 0.158991], vertices: 4, indices: 6, low: [5.0771, 0.97, -1.1636], high: [5.2564, 4.38, -1.1385], vertexBytes: [92612, 39], indexBytes: [92652, 19] },
    back: { rect: [0.238677, 0.526231, 0.603464, 0.325991], vertices: 20616, indices: 74154, low: [-5.1505, -0.0375, -5.8678], high: [7.5356, 7.4558, -1.3202], vertexBytes: [92672, 91754], indexBytes: [184428, 27570] },
    epyon: { rect: [0.754885, 0.747097, 0.16119, 0.128554], vertices: 5797, indices: 20424, low: [5.8882, 4.8041, -3.8058], high: [8.7267, 7.6783, -1.5685], vertexBytes: [212000, 29466], indexBytes: [241468, 7811] },
    front: { rect: [0.045099, 0.37508, 0.887074, 0.263293], vertices: 13113, indices: 49425, low: [-8.1064, -3.158, -3.4754], high: [8.4724, 2.2321, 0.1216], vertexBytes: [249280, 59304], indexBytes: [308584, 18985] },
  },
  screens: {
    phone: { position: [327572, 108], uv: [327680, 72], index: [327752, 48] },
    main: { position: [327800, 1620], uv: [329420, 1080], index: [330500, 1056] },
    code: { position: [331556, 48], uv: [331604, 32], index: [331636, 12] },
    design: { position: [331648, 108], uv: [331756, 72], index: [331828, 48] },
  },
} as const;

export type LayerName = keyof typeof DESK.layers;
