// Screenshot harness: serves the skill folder, routes the three.js CDN to a
// local node_modules copy (works offline / behind proxies), and captures shots.
//
//   THREE_DIR=/path/to/node_modules/three node scripts/shoot.mjs [outDir] [shotName...]
//
// Shots are defined below as query-strings for examples/index.html.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const THREE_DIR = process.env.THREE_DIR || path.join(ROOT, 'node_modules/three');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'screenshots'));
const ONLY = process.argv.slice(3);

const SHOTS = {
  'hero-3q': 'cam=5.4,1.9,5.2,0.1,0.55,0&sub=COUPE70',
  'side': 'cam=0.2,1.0,8.6,0.2,0.62,0&fov=32',
  'front-3q': 'cam=6.6,1.5,-3.6,0.2,0.5,0',
  'rear-3q': 'cam=-5.6,2.2,4.4,-0.4,0.55,0',
  'rear': 'cam=-7.5,2.6,0.0,0,0.55,0&fov=30',
  'doors-hood': 'cam=3.2,2.6,5.2,0.2,0.65,0&doors=1&hood=1&sub=DOORS · HOOD',
  'interior': 'cam=1.2,1.75,3.6,-0.1,0.6,0.2&doors=1&sub=INTERIOR',
  'steer': 'cam=5.4,1.3,3.0,1.2,0.4,0&steer=0.5&sub=STEER',
  'chassis': 'cam=6.4,3.4,6.6,0,1.05,0&lift=1&sub=CHASSIS',
  'trunk': 'cam=-5.2,2.6,3.6,-1.0,0.7,0&trunk=1&sub=TRUNK',
  'muscle': 'preset=muscle&cam=5.4,1.9,5.2,0.1,0.55,0&sub=MUSCLE',
  'sedanBlue': 'preset=sedanBlue&cam=5.4,1.9,5.2,0.1,0.55,0&sub=SEDAN',
  'desert': 'scene=desert&cam=5.0,1.6,4.6,0.1,0.6,0&sub=DESERT',
  'desert-doors': 'scene=desert&cam=4.6,1.8,4.8,0.3,0.6,0&doors=1&sub=CABIN',
  'mini-3q': 'preset=mini&cam=4.6,1.7,4.4,0.0,0.6,0&sub=MINI HATCH',
  'mini-front': 'preset=mini&cam=5.6,1.4,-2.6,0.2,0.6,0&sub=MINI HATCH',
  'mini-side': 'preset=mini&cam=0.0,1.0,7.4,0,0.65,0&fov=32&sub=MINI HATCH',
  'mini-rear': 'preset=mini&cam=-4.8,2.0,3.6,-0.3,0.65,0&sub=MINI HATCH',
  'mini-open': 'preset=mini&cam=-3.6,2.6,4.6,-0.2,0.7,0&doors=1&hood=1&trunk=1&sub=DOORS · BONNET · HATCH',
  'mini-desert': 'preset=mini&scene=desert&cam=4.4,1.5,4.0,0.1,0.6,0&sub=MINI HATCH',
  'pickup-3q': 'preset=pickup&cam=6.4,2.3,6.0,-0.1,0.75,0&sub=PICKUP',
  'pickup-rear': 'preset=pickup&cam=-6.0,3.2,4.4,-0.8,0.8,0&trunk=1&sub=PICKUP · TAILGATE',
  'pickup-side': 'preset=pickup&cam=0,1.2,10,-0.1,0.8,0&fov=32&sub=PICKUP',
  'pickup-desert': 'preset=pickup&scene=desert&cam=6.0,1.8,5.6,-0.1,0.8,0&doors=1&hood=1&sub=PICKUP',
  'mini-grille': 'preset=mini&cam=3.4,0.9,-0.9,1.8,0.55,0&fov=30&sub=MINI HATCH',
  'cockpit': 'cam=-0.35,1.22,0.08,0.3,0.9,-0.37&fov=50&doors=1&sub=COCKPIT',
  'cockpit-side': 'cam=0.15,1.0,0.75,0.2,0.8,-0.4&fov=50&doors=1&sub=COCKPIT',
  'mini-corner-front': 'preset=mini&cam=2.9,0.75,2.0,1.45,0.4,0.6&fov=35&sub=MINI HATCH',
  'mini-corner-rear': 'preset=mini&cam=-2.9,0.75,2.0,-1.45,0.4,0.6&fov=35&sub=MINI HATCH',
  'spyder-3q': 'preset=spyder&cam=5.2,1.7,4.8,0.0,0.45,0&sub=918-STYLE SPYDER',
  'spyder-front': 'preset=spyder&cam=6.0,1.3,-2.6,0.3,0.4,0&sub=918-STYLE SPYDER',
  'spyder-side': 'preset=spyder&cam=0,0.85,8.6,0,0.5,0&fov=32&sub=918-STYLE SPYDER',
  'spyder-rear': 'preset=spyder&cam=-5.4,1.9,3.8,-0.5,0.5,0&wing=1&sub=WING UP',
  'spyder-top': 'preset=spyder&cam=-1.6,5.2,3.2,-0.3,0.4,0&sub=918-STYLE SPYDER',
  'spyder-open': 'preset=spyder&cam=-3.4,3.0,5.2,0,0.5,0&doors=1&hood=1&trunk=1&sub=DOORS · FRUNK · ENGINE',
  'spyder-wheel': 'preset=spyder&cam=2.6,0.65,2.4,1.37,0.36,0.8&fov=30&sub=918-STYLE SPYDER',
  'spyder-ws': 'preset=spyder&cam=2.2,1.5,1.9,0.3,0.9,0.2&fov=40&sub=WINDSHIELD',
  'spyder-ws2': 'preset=spyder&cam=1.0,1.3,-2.4,0.4,0.95,-0.5&fov=40&sub=WINDSHIELD',
  'spyder-desert': 'preset=spyder&scene=desert&cam=5.0,1.4,4.4,0.1,0.5,0&wing=1&sub=918-STYLE SPYDER',
  'suv-3q': 'preset=suv&cam=6.2,2.0,5.6,0.0,0.8,0&sub=LUXURY SUV',
  'suv-front': 'preset=suv&cam=7.0,1.6,-3.0,0.3,0.8,0&sub=LUXURY SUV',
  'suv-side': 'preset=suv&cam=0,1.1,9.6,0,0.85,0&fov=32&sub=LUXURY SUV',
  'suv-rear': 'preset=suv&cam=-6.2,2.0,4.2,-0.5,0.8,0&sub=LUXURY SUV',
  'suv-open': 'preset=suv&cam=-3.8,3.2,6.0,0,0.8,0&doors=1&hood=1&trunk=1&sub=DOORS · HOOD · TAILGATE',
  'suv-desert': 'preset=suv&scene=desert&cam=6.0,1.8,5.2,0.1,0.8,0&sub=LUXURY SUV',
  'sv-3q': 'preset=sportSV&cam=6.2,1.9,5.6,0.0,0.8,0&sub=SPORT SV',
  'sv-front': 'preset=sportSV&cam=7.0,1.5,-3.0,0.3,0.8,0&sub=SPORT SV',
  'sv-side': 'preset=sportSV&cam=0,1.1,9.6,0,0.85,0&fov=32&sub=SPORT SV',
  'sv-rear': 'preset=sportSV&cam=-6.2,1.8,4.2,-0.5,0.7,0&sub=SPORT SV',
  'sv-open': 'preset=sportSV&cam=-3.8,3.2,6.0,0,0.8,0&doors=1&hood=1&trunk=1&sub=DOORS · HOOD · TAILGATE',
  'sv-desert': 'preset=sportSV&scene=desert&cam=6.0,1.7,5.2,0.1,0.8,0&sub=SPORT SV',
  'e30-3q': 'preset=e30&cam=5.6,1.6,5.0,0.0,0.55,0&sub=BMW E30 M3-STYLE',
  'e30-front': 'preset=e30&cam=6.6,1.3,-2.75,0.3,0.55,0&sub=BMW E30 M3-STYLE',
  'e30-side': 'preset=e30&cam=0,0.8,9.2,0,0.55,0&fov=32&sub=BMW E30 M3-STYLE',
  'e30-rear': 'preset=e30&cam=-5.6,1.6,3.75,-0.5,0.55,0&sub=BMW E30 M3-STYLE',
  'e30-desert': 'preset=e30&scene=desert&cam=5.3999999999999995,1.4000000000000001,4.60,0.1,0.55,0&sub=BMW E30 M3-STYLE',
  'e30-crash': '__crash__&preset=e30',
  'gclass-3q': 'preset=gclass&cam=6.4,2.1,5.8,0.0,0.95,0&sub=G-CLASS-STYLE',
  'gclass-front': 'preset=gclass&cam=7.4,1.8,-3.19,0.3,0.95,0&sub=G-CLASS-STYLE',
  'gclass-side': 'preset=gclass&cam=0,1.2,9.2,0,0.95,0&fov=32&sub=G-CLASS-STYLE',
  'gclass-rear': 'preset=gclass&cam=-6.4,2.1,4.35,-0.5,0.95,0&sub=G-CLASS-STYLE',
  'gclass-desert': 'preset=gclass&scene=desert&cam=6.2,1.9000000000000001,5.40,0.1,0.95,0&sub=G-CLASS-STYLE',
  'gclass-crash': '__crash__&preset=gclass',
  'model3-3q': 'preset=model3&cam=5.8,1.6,5.2,0.0,0.6,0&sub=MODEL 3-STYLE',
  'model3-front': 'preset=model3&cam=6.8,1.3,-2.86,0.3,0.6,0&sub=MODEL 3-STYLE',
  'model3-side': 'preset=model3&cam=0,0.85,9.2,0,0.6,0&fov=32&sub=MODEL 3-STYLE',
  'model3-rear': 'preset=model3&cam=-5.8,1.6,3.90,-0.5,0.6,0&sub=MODEL 3-STYLE',
  'model3-desert': 'preset=model3&scene=desert&cam=5.6,1.4000000000000001,4.80,0.1,0.6,0&sub=MODEL 3-STYLE',
  'model3-crash': '__crash__&preset=model3',
  'focus-3q': 'preset=focus&cam=5.6,1.6,5.0,0.0,0.65,0&sub=FOCUS-STYLE',
  'focus-front': 'preset=focus&cam=6.6,1.3,-2.75,0.3,0.65,0&sub=FOCUS-STYLE',
  'focus-side': 'preset=focus&cam=0,0.9,9.2,0,0.65,0&fov=32&sub=FOCUS-STYLE',
  'focus-rear': 'preset=focus&cam=-5.6,1.6,3.75,-0.5,0.65,0&sub=FOCUS-STYLE',
  'focus-desert': 'preset=focus&scene=desert&cam=5.3999999999999995,1.4000000000000001,4.60,0.1,0.65,0&sub=FOCUS-STYLE',
  'focus-crash': '__crash__&preset=focus',
  'sportage-3q': 'preset=sportage&cam=6.0,1.8,5.4,0.0,0.8,0&sub=SPORTAGE-STYLE',
  'sportage-front': 'preset=sportage&cam=7.0,1.5,-2.97,0.3,0.8,0&sub=SPORTAGE-STYLE',
  'sportage-side': 'preset=sportage&cam=0,1.05,9.2,0,0.8,0&fov=32&sub=SPORTAGE-STYLE',
  'sportage-rear': 'preset=sportage&cam=-6.0,1.8,4.05,-0.5,0.8,0&sub=SPORTAGE-STYLE',
  'sportage-desert': 'preset=sportage&scene=desert&cam=5.8,1.6,5.00,0.1,0.8,0&sub=SPORTAGE-STYLE',
  'sportage-crash': '__crash__&preset=sportage',
  'crash': '__crash__',
  'suv-tg': 'preset=suv&cam=-6.4,2.4,3.4,-1.2,0.9,0&trunk=1&sub=TAILGATE',
  'sportSV-tg': 'preset=sportSV&cam=-6.4,2.4,3.4,-1.2,0.9,0&trunk=1&sub=TAILGATE',
  'gclass-tg': 'preset=gclass&cam=-6.4,2.4,3.4,-1.2,0.9,0&trunk=1&sub=TAILGATE',
  'sportage-tg': 'preset=sportage&cam=-6.4,2.4,3.4,-1.2,0.9,0&trunk=1&sub=TAILGATE',
  'focus-tg': 'preset=focus&cam=-6.4,2.4,3.4,-1.2,0.9,0&trunk=1&sub=TAILGATE',
  'mini-tg': 'preset=mini&cam=-6.4,2.4,3.4,-1.2,0.9,0&trunk=1&sub=TAILGATE',
  'sportSV-boot': 'preset=sportSV&cam=-4.6,2.3,0.9,-1.6,0.7,0&fov=42&trunk=1&sub=LOAD SPACE',
  'sportage-boot': 'preset=sportage&cam=-4.6,2.3,0.9,-1.6,0.7,0&fov=42&trunk=1&sub=LOAD SPACE',
  'focus-boot': 'preset=focus&cam=-4.6,2.3,0.9,-1.6,0.7,0&fov=42&trunk=1&sub=LOAD SPACE',
  'suv-boot': 'preset=suv&cam=-4.6,2.3,0.9,-1.6,0.7,0&fov=42&trunk=1&sub=LOAD SPACE',
  'mini-boot': 'preset=mini&cam=-4.6,2.3,0.9,-1.6,0.7,0&fov=42&trunk=1&sub=LOAD SPACE',
  'gclass-boot': 'preset=gclass&cam=-4.6,2.3,0.9,-1.6,0.7,0&fov=42&trunk=1&sub=LOAD SPACE',
  'sv-rearC': 'preset=sportSV&cam=-4.6,1.5,2.6,-1.6,0.75,0.2&fov=40&sub=SPORT SV',
  'sv-sideC': 'preset=sportSV&cam=0.2,1.0,4.2,0.3,0.8,0.8&fov=40&sub=SPORT SV',
  'sv-rearTL': 'preset=sportSV&cam=-4.2,1.9,-0.6,-2.3,1.1,0.6&fov=30&sub=SPORT SV',
  'spyder-wsTop': 'preset=spyder&cam=2.6,2.6,0,0.2,0.85,0&fov=40&sub=WINDSHIELD',
  'sv-noseC': 'preset=sportSV&cam=1.9,0.7,4.2,1.9,0.55,0.8&fov=40&sub=SPORT SV',
  'spyder-wsF': 'preset=spyder&cam=3.6,1.25,0,0.2,0.92,0&fov=30&sub=WINDSHIELD',
  'spyder-ref': 'preset=spyder&cam=6.4,4.2,0,-0.2,0.3,0&fov=34&sub=918-STYLE SPYDER',
  'spyder-lamp': 'preset=spyder&cam=3.4,1.2,1.6,2.0,0.6,0.55&fov=34&sub=918-STYLE SPYDER',
  'sled-3q': 'preset=sled&cam=3.6,1.6,3.4,-0.1,0.45,0&fov=34&sub=SNOWMOBILE',
  'sled-side': 'preset=sled&cam=0,0.8,6.4,-0.2,0.45,0&fov=30&sub=SNOWMOBILE',
  'sled-open': 'preset=sled&cam=3.4,2.2,3.6,0,0.5,0&doors=1&hood=1&trunk=1&steer=0.5&fov=34&sub=HOOD · PANELS · CARGO',
  'mountain-3q': 'preset=mountain&cam=3.6,1.6,3.4,-0.1,0.45,0&fov=34&sub=SNOWMOBILE',
  'mountain-side': 'preset=mountain&cam=0,0.8,6.4,-0.2,0.45,0&fov=30&sub=SNOWMOBILE',
  'mountain-open': 'preset=mountain&cam=3.4,2.2,3.6,0,0.5,0&doors=1&hood=1&trunk=1&steer=0.5&fov=34&sub=HOOD · PANELS · CARGO',
  'utility-3q': 'preset=utility&cam=3.6,1.6,3.4,-0.1,0.45,0&fov=34&sub=SNOWMOBILE',
  'utility-side': 'preset=utility&cam=0,0.8,6.4,-0.2,0.45,0&fov=30&sub=SNOWMOBILE',
  'utility-open': 'preset=utility&cam=3.4,2.2,3.6,0,0.5,0&doors=1&hood=1&trunk=1&steer=0.5&fov=34&sub=HOOD · PANELS · CARGO',
  'classic70-3q': 'preset=classic70&cam=3.6,1.6,3.4,-0.1,0.45,0&fov=34&sub=SNOWMOBILE',
  'classic70-side': 'preset=classic70&cam=0,0.8,6.4,-0.2,0.45,0&fov=30&sub=SNOWMOBILE',
  'classic70-open': 'preset=classic70&cam=3.4,2.2,3.6,0,0.5,0&doors=1&hood=1&trunk=1&steer=0.5&fov=34&sub=HOOD · PANELS · CARGO',
  'sled-sideC': 'preset=sled&cam=-0.2,0.7,3.6,-0.3,0.42,0&fov=34&sub=SNOWMOBILE',
  'sled-front': 'preset=sled&cam=4.2,1.3,-1.4,0.2,0.45,0&fov=34&sub=SNOWMOBILE',
  'sled-rear': 'preset=sled&cam=-4.0,1.6,2.4,-0.6,0.4,0&fov=34&sub=SNOWMOBILE',
  'sled-chassis': 'preset=sled&cam=3.6,2.2,3.6,-0.2,0.6,0&lift=1&fov=34&sub=CHASSIS',
  'snow-sled': 'scene=snow&preset=sled&sx=2&sz=3&sh=0.5&camG=7,2.2,8,1.6,0.6,3&fov=38&sub=SNOWMOBILE · SNOW',
  'snow-slope': 'scene=snow&preset=mountain&sx=36&sz=-2&sh=0.2&camG=30,2.4,4,36,0.8,-2&fov=40&sub=MOUNTAIN · ON THE SLOPE',
  'snow-slopeS': 'scene=snow&preset=mountain&sx=36&sz=-2&sh=0.2&camG=34,1.6,6,36,0.6,-2&fov=40&sub=MOUNTAIN · ON THE SLOPE',
  'lift-base': 'scene=snow&preset=sled&liftview&liftT=6&fov=40&sub=QUAD CHAIRLIFT',
  'lift-station': 'scene=snow&preset=sled&liftview&liftT=6&camG=-3,5,30,9,2.5,17&fov=40&sub=BOTTOM TERMINAL',
  'lift-line': 'scene=snow&preset=sled&liftview&liftT=9&camG=30,3,34,60,8,18&fov=40&sub=LIFT LINE',
  'lift-chairC': 'scene=snow&preset=sled&liftview&liftT=9&camG=45,9,26,45,7,18&fov=40&sub=CHAIRS',
  'lift-ride': 'scene=snow&preset=sled&liftview&liftT=30&ride=2&fov=60&sub=RIDE THE LIFT',
  'gondola-base': 'scene=snow&preset=sled&liftview&liftT=4&camG=-8,6,-6,10,3,-26&fov=40&sub=GONDOLA',
  'gondola-line': 'scene=snow&preset=sled&liftview&liftT=14&camG=40,4,-8,70,12,-28&fov=40&sub=GONDOLA LINE',
  'lift-top': 'scene=snow&preset=sled&liftview&liftT=6&camG=130,8,36,150,3,20&fov=40&sub=TOP TERMINAL',
  'trailer-3q': 'preset=family&cam=4.2,2.3,4.6,-1.6,0.55,0&fov=36&sub=SLED + SKI TRAILER',
  'trailer-side': 'preset=family&cam=-1.4,1.0,7.6,-1.6,0.6,0&fov=34&sub=SLED + SKI TRAILER',
  'trailer-rear': 'preset=family&cam=-6.4,2.6,-3.4,-3.2,0.7,0&trunk=1&fov=34&sub=SKI BASKET · GATE OPEN',
  'trailer-top': 'preset=family&cam=-2.4,5.6,2.4,-2.6,0.5,0&fov=40&sub=2 SEATS + SKI BASKET',
  'sled-grab': 'preset=family&cam=-0.5,1.3,2.6,-0.6,0.75,0&fov=36&sub=PASSENGER GRAB HANDLES',
  'sled-grab2': 'preset=utility&cam=-2.2,1.6,-2.4,-0.6,0.75,0&fov=36&sub=PASSENGER GRAB HANDLES',
  'hitch-side': 'preset=family&cam=-2.6,0.55,2.4,-2.6,0.35,0&fov=34&sub=HITCH',
  'hitch-top': 'preset=family&cam=-2.6,2.6,0.6,-2.6,0.3,0&fov=40&sub=HITCH',
  'trailer-legs': 'preset=family&cam=-1.6,1.6,1.6,-3.2,0.55,0&fov=45&sub=FOOTWELL · LEGROOM',
  'trailer-snow': 'scene=snow&preset=family&sx=4&sz=4&sh=0.5&camG=9,2.6,10,1.0,0.7,3&fov=40&sub=SKI TAXI',
  'tram-overview': 'scene=snow&preset=sled&tramview=overview&tramT=4&sub=AERIAL TRAMWAY',
  'tram-line': 'scene=snow&preset=sled&tramT=22&camG=70,6,-20,110,30,-61&fov=45&sub=TRAMWAY · LINE',
  'tram-cabin': 'scene=snow&preset=sled&tramT=17&camG=26,7,-44,18,9,-58&fov=40&sub=CABIN · 60 PERSONS',
  'tram-station': 'scene=snow&preset=sled&tramT=4&camG=14,4,-36,0,4,-56&fov=45&sub=VALLEY STATION',
  'tram-hall': 'scene=snow&preset=sled&tramT=6&camG=1.6,2.9,-57.6,-11,5,-55&fov=62&sub=STATION HALL · BULL WHEEL',
  'tram-tower': 'scene=snow&preset=sled&tramT=30&camG=78,4,-46,88,22,-59&fov=50&sub=LATTICE TOWER',
  'tram-control': 'scene=snow&preset=sled&tramview=control&tramT=20&sub=CONTROL ROOM',
  'tram-control2': 'scene=snow&preset=sled&tramview=control&tramT=5&sub=CONTROL ROOM · BOARDING',
  'tram-desk': 'scene=snow&preset=sled&tramT=26&camG=1.5,6.05,-43.5,3.0,5.2,-43.9&fov=55&sub=CONSOLE',
  'tram-room': 'scene=snow&preset=sled&tramT=12&camG=2.4,6.4,-41.9,-7.6,5.9,-44.4&fov=62&sub=CONTROL ROOM · CCTV WALL',
  'tram-ride': 'scene=snow&preset=sled&tramT=30&ridetram=0&fov=60&sub=RIDE THE TRAM',
  'sv-crash': '__crash__&preset=sportSV',
  'suv-crash': '__crash__&preset=suv',
  'spyder-crash': '__crash__&preset=spyder',
};

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/examples/index.html`;
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.type(), m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.route(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\/(.*)$/, (route) => {
  const rel = route.request().url().replace(/^.*three@[^/]+\//, '');
  const file = path.join(THREE_DIR, rel);
  if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: 'missing ' + rel });
  route.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(file) });
});

for (const [name, qs] of Object.entries(SHOTS)) {
  if (ONLY.length && !ONLY.includes(name)) continue;
  const t0 = Date.now();
  if (qs.startsWith('__crash__')) {
    await page.goto(base + '?clean&scene=desert&sub=CRASH TEST' + qs.slice(9));
    await page.waitForFunction(() => window.__ready);
    await page.evaluate(() => {
      const a = window.app; a.crashDemo(); a.sim.auto = 0.0; a.sim.speed = 15;
      a.simulate(1.9); a.setCam([8.0, 2.3, 7.2], [8.6, 0.6, 0]); a.simulate(1.4);
    });
  } else {
    await page.goto(base + '?clean&' + qs);
    await page.waitForFunction(() => window.__ready);
    await page.evaluate(() => window.app.simulate(0.2));
  }
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(OUT, name + '.png') });
  console.log('shot', name, Date.now() - t0, 'ms');
}
await browser.close();
server.close();
