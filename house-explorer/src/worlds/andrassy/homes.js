// Registry of the flats in the neighbouring houses that have their own module (no imports: kit.js reads it first).
// Each house: no = number, x = its stretch of the avenue, even = other side of the road, keys = storey names (used as r.lvl, B[key], F[key]),
// Y / CEIL = floor and ceiling heights, cut = heights where the lamp grid changes storey (between a ceiling and the next floor; at most four storeys, all below 17 m).
export const HOMES = [
  { id: 'h61', no: '61', label: 'Andrássy út 61.', x: [-34, -12.6], even: false, keys: ['a0', 'a1', 'a2', 'a3'], Y: [0, 5.0, 9.3, 13.4], CEIL: [4.6, 8.9, 13.0, 16.9], cut: [4.8, 9.1, 13.2] },
  { id: 'h64', no: '64', label: 'Andrássy út 64.', x: [-8, 14], even: true, keys: ['b0', 'b1', 'b2', 'b3'], Y: [0, 5.0, 9.6, 13.8], CEIL: [4.6, 9.2, 13.4, 17.0], cut: [4.8, 9.4, 13.6] },
];
