// Registry of the flats in the neighbouring houses that have their own module (no imports: kit.js reads it first).
// Each house: no = number, x = its stretch of the avenue, even = other side of the road, keys = storey names (used as r.lvl, B[key], F[key]),
// Y / CEIL = floor and ceiling heights, cut = heights where the lamp grid changes storey (between a ceiling and the next floor; at most four storeys, all below 17 m).
export const HOMES = [
  { id: 'h61', no: '61', label: 'Andrássy út 61.', x: [-34, -12.6], even: false, keys: ['a0', 'a1', 'a2', 'a3'], Y: [0, 5.0, 9.3, 13.4], CEIL: [4.6, 8.9, 13.0, 16.9], cut: [4.8, 9.1, 13.2] },
  { id: 'h64', no: '64', label: 'Andrássy út 64.', x: [-8, 14], even: true, keys: ['b0', 'b1', 'b2', 'b3'], Y: [0, 5.0, 9.6, 13.8], CEIL: [4.6, 9.2, 13.4, 17.0], cut: [4.8, 9.4, 13.6] },
  { id: 'h62', no: '62', label: 'Andrássy út 62., diákalbérlet', x: [-28, -8], even: true, keys: ['d0', 'd1', 'd2', 'd3'], Y: [0, 4.8, 9.2, 13.3], CEIL: [4.4, 8.6, 12.9, 16.9], cut: [4.6, 8.9, 13.1] },
  { id: 'h66', no: '66', label: 'Andrássy út 66., Hotel Bíborhárs', x: [14, 34], even: true, keys: ['f0', 'f1', 'f2', 'f3'], Y: [0, 4.8, 9.2, 13.3], CEIL: [4.4, 8.8, 12.9, 16.9], cut: [4.6, 9.0, 13.1] },
  { id: 'h59', no: '59', label: 'Andrássy út 59., a botanikus lakása', x: [-56, -34], even: false, back: -17.4, keys: ['g0', 'g1'], Y: [0, 4.9], CEIL: [4.5, 9.2], cut: [4.7, 9.35, 13.3] },
  { id: 'h68', no: '68', label: 'Andrássy út 68., A séf lakása', x: [46, 66], even: true, keys: ['k0', 'k1'], Y: [0, 4.8], CEIL: [4.4, 8.9], cut: [4.6, 9.1, 13.1] },
  { id: 'h70', no: '70', label: 'Andrássy út 70., a vasútmodellező lakása', x: [66, 90], even: true, keys: ['r0', 'r1', 'r2', 'r3'], Y: [0, 5.0, 9.6, 13.8], CEIL: [4.6, 9.2, 13.4, 17.0], cut: [4.8, 9.4, 13.6] },
  { id: 'h52', no: '52', label: 'Andrássy út 52., Hotel Nyolcszög', x: [-112, -88], even: true, keys: ['x0', 'x1', 'x2'], Y: [0, 6.3, 11.2], CEIL: [5.7, 10.6, 15.1], cut: [5.95, 10.9, 15.5] },
  { id: 'h58', no: '58', label: 'Andrássy út 58., Rózsalugas', x: [-88, -68], even: true, back: 71, keys: ['n0'], Y: [0], CEIL: [3.5], cut: [4.4, 9.0, 13.1] },
  { id: 'h39', no: '39', label: 'Andrássy út 39., Terézvárosi Kaszinó', x: [-242, -212], even: false, keys: ['q0', 'q1'], Y: [0, 5.2], CEIL: [4.9, 9.4], cut: [5.05, 9.62, 14.2] },
];
