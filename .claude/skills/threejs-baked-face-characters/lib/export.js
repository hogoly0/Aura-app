// Export a baked character as a self-contained .glb (textures embedded as PNG,
// velvet sheen kept via KHR_materials_sheen). Works in any glTF viewer/engine.
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

export async function exportGLB(object) {
  // glTF's KHR_materials_sheen has no intensity: the exporter drops material.sheen and the
  // loader comes back with sheen = 1 (a strong haze when sheenColor is bright, e.g. skin-tinted
  // sheen over dark clothes). three renders sheenColor * sheen, so bake the intensity into the
  // colour for the export (identical look), then restore.
  const saved = [];
  object.traverse((o) => {
    const m = o.material;
    if (m && m.isMeshPhysicalMaterial && m.sheen > 0 && m.sheen !== 1 && !saved.some((s) => s.m === m)) {
      saved.push({ m, sheen: m.sheen, color: m.sheenColor.clone() });
      m.sheenColor.multiplyScalar(m.sheen); m.sheen = 1;
    }
  });
  try {
    return await new GLTFExporter().parseAsync(object, { binary: true, onlyVisible: true, maxTextureSize: 2048 });
  } finally {
    for (const s of saved) { s.m.sheen = s.sheen; s.m.sheenColor.copy(s.color); }
  }
}

export async function downloadGLB(object, filename = 'character.glb') {
  const buf = await exportGLB(object);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' }));
  a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
