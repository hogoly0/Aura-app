// Export a baked character as a self-contained .glb (textures embedded as PNG,
// velvet sheen kept via KHR_materials_sheen). Works in any glTF viewer/engine.
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

export async function exportGLB(object) {
  return new GLTFExporter().parseAsync(object, { binary: true, onlyVisible: true, maxTextureSize: 2048 });
}

export async function downloadGLB(object, filename = 'character.glb') {
  const buf = await exportGLB(object);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' }));
  a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
