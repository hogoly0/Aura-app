// Entry for dist/vehicle-kit.js: everything in one global `VK` (three.js included, no CDN, no modules).
export * as THREE from 'three';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export * from '../lib/vehicle.js';
export * from '../lib/snowmobile.js';
export * from '../lib/sledtrailer.js';
export * from '../lib/skilift.js';
export * from '../lib/tramway.js';
export * from '../lib/environments.js';
