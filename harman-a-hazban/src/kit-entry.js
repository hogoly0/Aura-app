// dist/hazban-autok-kit.js belépője: minden egy globális HAZBAN objektumban (three.js-sel együtt)
export * as THREE from 'three';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
export { setupRenderer, buildStudio } from '../../.claude/skills/threejs-vehicle/lib/environments.js';
export * from './autok.js';
