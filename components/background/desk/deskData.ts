// components/background/desk/deskData.ts
// Generated together with the renders in public/desk: sizes, positions and byte ranges.

export const DESK = {
  /** Where the pictures were rendered from. window = left, right, bottom, top in tangents of the view angle */
  eye: { position: [-2.6, 4.8, 19.2], target: [0.5, 3.85, -3.0], window: [-0.475, 0.445, -0.42, 0.3] },
  wall: { z: -7.7, area: [-26.0, 20.0, -8.0, 24.0], range: [0.3032, 12.0], lamp: [-0.55, 3.3, 0.62] },
  sword: [[6.321, 6.516, -2.236], [6.26, 7.587, -2.092]],
  layers: {
    room: { rect: [0.009943, 0.0, 0.990057, 0.409256], vertices: 5261, indices: 13722, low: [-40, -7.183, -7.7], high: [40, 0.0787, 30], vertexBytes: [0, 17685], indexBytes: [17688, 4700] },
    gear: { rect: [0.049361, 0.343466, 0.588068, 0.591652], vertices: 3072, indices: 12255, low: [-8.0947, -0.0352, -6.046], high: [2.9603, 9.359, -0.7909], vertexBytes: [22388, 14263], indexBytes: [36652, 4453] },
    pc: { rect: [0.692496, 0.332955, 0.18206, 0.306296], vertices: 6437, indices: 23964, low: [5.0745, -0.0252, -5.7808], high: [7.4608, 4.7468, -1.2192], vertexBytes: [41108, 32266], indexBytes: [73376, 8713] },
    edge: { rect: [0.758215, 0.348837, 0.011989, 0.277368], vertices: 4, indices: 6, low: [5.0998, 0.29, -1.2666], high: [5.28, 4.53, -1.2415], vertexBytes: [82092, 39], indexBytes: [82132, 19] },
    back: { rect: [0.238677, 0.329268, 0.603464, 0.456608], vertices: 18453, indices: 65532, low: [-5.1505, -0.0374, -5.8678], high: [7.5389, 7.3738, -1.3202], vertexBytes: [82152, 82589], indexBytes: [164744, 24279] },
    epyon: { rect: [0.754663, 0.636132, 0.16119, 0.182643], vertices: 5798, indices: 20418, low: [5.8882, 4.7221, -3.8058], high: [8.7267, 7.5963, -1.5685], vertexBytes: [189024, 29483], indexBytes: [218508, 7812] },
    front: { rect: [0.045099, 0.284029, 0.887074, 0.203267], vertices: 10182, indices: 38160, low: [-8.1064, -0.0408, -3.4754], high: [8.4687, 2.2321, -0.2392], vertexBytes: [226320, 47302], indexBytes: [273624, 14798] },
  },
  screens: {
    main: { position: [288424, 1476], uv: [289900, 984], index: [290884, 960] },
    code: { position: [291844, 48], uv: [291892, 32], index: [291924, 12] },
    design: { position: [291936, 108], uv: [292044, 72], index: [292116, 48] },
    phone: { position: [292164, 108], uv: [292272, 72], index: [292344, 48] },
  },
} as const;

export type LayerName = keyof typeof DESK.layers;
