// The prop palette and which surface texture each colour gets.
import { registerSurface } from './parts.js';

export const C = {
  oak: '#c9a074', oakLight: '#dcc09a', walnut: '#83593b', walnutDark: '#5e3f2a',
  linen: '#e8dfcf', linen2: '#d5c7b0', oat: '#c9b496', sage: '#a2b49a', blue: '#8ea4b6', terracotta: '#c98a68', mustard: '#d2a85a',
  sheet: '#f4f1eb', lacquer: '#f2efe9', lacquer2: '#e4dfd6', ceramic: '#f8f7f4', stone: '#e6e1d8', cabinet: '#a9b8a3',
  ink: '#33353a', steel: '#b5b9bd', brass: '#c2a167', black: '#26282b', screen: '#1b1d21', glassTint: '#cfe8f2',
  leaf: '#6f9a58', leaf2: '#5b8549', leaf3: '#86ad67', pot: '#d3a786', lamp: '#fff1d0', bark: '#7a5236',
  // Japandi set: dark walnut, bouclé cream, rust leather, honed travertine, rice paper, jute, chrome, matte black
  walnutDeep: '#5c3d29', fluted: '#6a4630', boucle: '#ece5d9', rust: '#a4492a', rustDark: '#7f3720', travertine: '#d9c8ab',
  paper: '#f7efe1', jute: '#b79a6f', wool: '#e6dfd2', chrome: '#d8dbde', matteBlack: '#2b2a29', olive: '#8c9b6a', olive2: '#76875a', clay: '#c9b8a2',
};
for (const k of ['oak', 'oakLight', 'walnut', 'walnutDark']) registerSurface(C[k], 'wood');
for (const k of ['linen', 'linen2', 'oat', 'sage', 'blue', 'terracotta', 'mustard', 'sheet']) registerSurface(C[k], 'fabric');
for (const k of ['steel', 'ink', 'brass']) registerSurface(C[k], 'metal');
registerSurface(C.walnutDeep, 'wood');
registerSurface(C.boucle, 'boucle'); registerSurface(C.wool, 'boucle');
registerSurface(C.rust, 'leather'); registerSurface(C.rustDark, 'leather');
registerSurface(C.travertine, 'travertine'); registerSurface(C.paper, 'paper'); registerSurface(C.jute, 'jute'); registerSurface(C.chrome, 'chrome');
