import { Box3, Sphere, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/**
 * Loads one monument model and reports real download progress.
 *
 * The GLB is fetched as a stream so the loading screen can show bytes received
 * against the file size. Only the requested monument is ever fetched; the
 * prepared result is cached so returning to the page does not download again.
 */

const cache = new Map(); // url -> { promise, progress, listeners }

// The model carries no textures. These are its display colours, by material name.
const PALETTE = {
  granite: '#a99e8f',
  paving: '#c9c1b3',
  stucco_cream: '#d8c6a0',
  stucco_white: '#e9e5db',
  metal: '#a98743',
  void: '#1f1a15',
  water: '#9fb0ac',
  ground: '#d6cec0',
  context: '#cbc3b5',
};

/** Component id for a node: Blender custom property, or the `cmp_<id>` name. */
function componentIdOf(node) {
  if (node.userData?.component_id) return node.userData.component_id;
  if (node.name?.startsWith('cmp_')) return node.name.slice(4);
  return null;
}

/**
 * Where a label should sit: the mean of the part's highest vertices. For a
 * tower that is the finial, for a flat roof the centre of the roof.
 */
function highestPoint(group) {
  const v = new Vector3();
  let maxY = -Infinity;
  group.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (v.y > maxY) maxY = v.y;
    }
  });
  const sum = new Vector3();
  let n = 0;
  group.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (v.y > maxY - 0.05) {
        sum.add(v);
        n++;
      }
    }
  });
  return n ? sum.divideScalar(n) : new Vector3();
}

/** Splits the scene into parts and gives every part its own materials. */
function prepare(gltf) {
  const scene = gltf.scene;
  scene.updateMatrixWorld(true);
  const parts = new Map();
  let triangles = 0;

  scene.traverse((node) => {
    const id = componentIdOf(node);
    if (!id || parts.has(id)) return;
    const materials = [];
    node.traverse((o) => {
      if (!o.isMesh) return;
      o.userData.componentId = id;
      // One material per part, so a part can be tinted without touching the rest.
      o.material = o.material.clone();
      const tone = PALETTE[o.material.name.split('.')[0]];
      if (tone) o.material.color.set(tone);
      o.material.userData.base = o.material.color.clone();
      o.material.userData.mix = { select: 0, hover: 0, dim: 0 };
      materials.push(o.material);
      o.receiveShadow = true;
      o.castShadow = id !== 'context';
      const index = o.geometry.index;
      triangles += (index ? index.count : o.geometry.attributes.position.count) / 3;
    });
    const box = new Box3().setFromObject(node);
    const sphere = box.getBoundingSphere(new Sphere());
    parts.set(id, { id, object: node, box, center: sphere.center, radius: sphere.radius, anchor: highestPoint(node), materials });
  });

  return { scene, parts, triangles: Math.round(triangles) };
}

async function fetchWithProgress(url, fallbackBytes, onProgress) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`The model could not be downloaded (status ${response.status}).`);
  const total = Number(response.headers.get('Content-Length')) || fallbackBytes || 0;
  if (!response.body) {
    const buffer = await response.arrayBuffer();
    onProgress({ loaded: buffer.byteLength, total: buffer.byteLength });
    return buffer;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    onProgress({ loaded, total: Math.max(total, loaded) });
  }
  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes.buffer;
}

/**
 * @param {string} url GLB address
 * @param {{ fallbackBytes?: number, onProgress?: (p: {loaded: number, total: number, stage: string}) => void }} options
 * @returns {Promise<{scene: import('three').Group, parts: Map<string, object>, triangles: number}>}
 */
export function loadModel(url, { fallbackBytes, onProgress } = {}) {
  let entry = cache.get(url);
  if (!entry) {
    entry = { progress: { loaded: 0, total: fallbackBytes || 0, stage: 'download' }, listeners: new Set() };
    const emit = (progress) => {
      entry.progress = progress;
      entry.listeners.forEach((fn) => fn(progress));
    };
    entry.promise = fetchWithProgress(url, fallbackBytes, (p) => emit({ ...p, stage: 'download' }))
      .then((buffer) => {
        emit({ ...entry.progress, stage: 'build' });
        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        return loader.parseAsync(buffer, '');
      })
      .then((gltf) => {
        const model = prepare(gltf);
        emit({ ...entry.progress, stage: 'ready' });
        return model;
      })
      .catch((error) => {
        cache.delete(url); // allow a retry
        throw error;
      });
    cache.set(url, entry);
  }
  if (onProgress) {
    entry.listeners.add(onProgress);
    onProgress(entry.progress);
    const stop = () => entry.listeners.delete(onProgress);
    entry.promise.then(stop, stop);
  }
  return entry.promise;
}
