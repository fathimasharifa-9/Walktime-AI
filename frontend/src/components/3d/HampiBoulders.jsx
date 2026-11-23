import React, { useMemo } from 'react';
import * as THREE from 'three';

/**
 * TWEAKABLE CONSTANTS
 * Hampi's world-famous balance boulders and rocky granite ridge colors
 */
export const BOULDER_CONFIG = {
  sandstoneBase: '#582c12',
  graniteHighlight: '#85421a',
  terracottaShadow: '#281106',
  roughness: 0.85,
  metalness: 0.14,
};

/**
 * Generates an organic displaced granite boulder geometry
 * with flattened base and fractured facets.
 */
function createDisplacedBoulderGeometry(radius = 1.0, seed = 1) {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const posAttr = geo.attributes.position;
  const vertex = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    vertex.fromBufferAttribute(posAttr, i);
    // Multi-octave organic fracture noise
    const noise =
      Math.sin(vertex.x * 2.8 + seed) * Math.cos(vertex.y * 2.4 + seed) * 0.22 +
      Math.sin(vertex.z * 3.2 + seed * 1.5) * 0.12;

    vertex.addScaledVector(vertex.clone().normalize(), noise);
    if (vertex.y < -0.15) {
      vertex.y *= 0.75;
    }
    posAttr.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * HampiBoulders Component
 * 
 * Recreates the iconic granite hill formations of Hampi (Hemakuta & Matanga Hills)
 * framing the sacred Tungabhadra river and drawing depth toward the Virupaksha Gopuram.
 */
export default function HampiBoulders() {
  const [boulderGeo1, boulderGeo2, boulderGeo3, boulderGeo4] = useMemo(() => {
    return [
      createDisplacedBoulderGeometry(1.3, 1.2),
      createDisplacedBoulderGeometry(0.95, 2.8),
      createDisplacedBoulderGeometry(1.7, 4.4),
      createDisplacedBoulderGeometry(2.2, 5.9),
    ];
  }, []);

  const boulderMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: BOULDER_CONFIG.sandstoneBase,
      roughness: BOULDER_CONFIG.roughness,
      metalness: BOULDER_CONFIG.metalness,
      flatShading: true,
    });
  }, []);

  const highlightMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: BOULDER_CONFIG.graniteHighlight,
      roughness: 0.82,
      metalness: 0.16,
      flatShading: true,
    });
  }, []);

  // Boulder placement configurations [position, rotation, scale, geometry, material]
  const boulders = useMemo(() => [
    // Left Flank (Hemakuta Hill Silhouette)
    { pos: [-5.2, -2.1, 4.2], rot: [0.2, 0.4, -0.1], scale: [1.5, 1.3, 1.4], geo: boulderGeo3, mat: boulderMaterial },
    { pos: [-3.8, -2.3, 5.2], rot: [-0.1, 1.2, 0.3], scale: [1.1, 1.0, 1.2], geo: boulderGeo1, mat: highlightMaterial },
    { pos: [-6.8, -1.5, 2.0], rot: [0.3, -0.5, 0.2], scale: [2.1, 1.9, 1.8], geo: boulderGeo4, mat: boulderMaterial },
    { pos: [-4.6, -1.2, 3.5], rot: [0.1, 0.6, -0.2], scale: [1.0, 0.9, 1.0], geo: boulderGeo2, mat: highlightMaterial }, // Stacked perched rock
    { pos: [-2.6, -2.7, 6.4], rot: [0.4, 0.8, 0.1], scale: [0.75, 0.65, 0.8], geo: boulderGeo2, mat: boulderMaterial },
    { pos: [-4.2, -2.5, 2.8], rot: [-0.2, 0.3, -0.4], scale: [1.2, 1.1, 1.3], geo: boulderGeo1, mat: boulderMaterial },
    { pos: [-7.5, -0.8, -1.0], rot: [0.2, 0.7, 0.1], scale: [2.4, 2.2, 2.0], geo: boulderGeo4, mat: highlightMaterial },

    // Right Flank (Matanga Hill Silhouette)
    { pos: [5.2, -2.1, 4.0], rot: [0.1, -0.6, 0.2], scale: [1.6, 1.4, 1.5], geo: boulderGeo3, mat: boulderMaterial },
    { pos: [3.8, -2.3, 5.0], rot: [0.3, 0.9, -0.1], scale: [1.1, 1.2, 1.0], geo: boulderGeo2, mat: highlightMaterial },
    { pos: [7.0, -1.4, 1.8], rot: [-0.2, 0.4, 0.3], scale: [2.2, 2.0, 1.9], geo: boulderGeo4, mat: boulderMaterial },
    { pos: [4.8, -1.1, 3.3], rot: [-0.3, 0.5, 0.1], scale: [0.95, 0.85, 0.95], geo: boulderGeo1, mat: highlightMaterial }, // Stacked perched rock
    { pos: [2.8, -2.7, 6.2], rot: [-0.3, -0.7, 0.1], scale: [0.75, 0.7, 0.85], geo: boulderGeo1, mat: boulderMaterial },
    { pos: [4.3, -2.5, 2.5], rot: [0.4, -0.2, 0.2], scale: [1.3, 1.1, 1.2], geo: boulderGeo2, mat: boulderMaterial },
    { pos: [7.8, -0.6, -1.2], rot: [-0.1, -0.8, 0.2], scale: [2.5, 2.3, 2.2], geo: boulderGeo4, mat: highlightMaterial },

    // Midground riverbank accents
    { pos: [-3.2, -2.6, 0.2], rot: [0.1, 0.2, 0.0], scale: [0.9, 0.8, 0.9], geo: boulderGeo1, mat: boulderMaterial },
    { pos: [3.3, -2.6, 0.0], rot: [-0.2, 0.5, 0.1], scale: [0.95, 0.85, 1.0], geo: boulderGeo2, mat: boulderMaterial },
  ], [boulderGeo1, boulderGeo2, boulderGeo3, boulderGeo4, boulderMaterial, highlightMaterial]);

  return (
    <group name="HampiBoulders">
      {boulders.map((b, idx) => (
        <mesh
          key={idx}
          position={b.pos}
          rotation={b.rot}
          scale={b.scale}
          geometry={b.geo}
          material={b.mat}
          castShadow
          receiveShadow
        />
      ))}

      {/* Perched Stone Mandapa Pavilion atop Hemakuta Ridge (Left Background) */}
      <group position={[-7.2, 1.4, 1.8]}>
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 0.2, 1.6]} />
          <meshStandardMaterial color={BOULDER_CONFIG.sandstoneBase} roughness={0.8} />
        </mesh>
        {[-0.6, 0.6].map((px) =>
          [-0.6, 0.6].map((pz, pidx) => (
            <mesh key={`${px}-${pidx}`} position={[px, 0.6, pz]} castShadow>
              <cylinderGeometry args={[0.07, 0.09, 1.1, 8]} />
              <meshStandardMaterial color={BOULDER_CONFIG.sandstoneBase} roughness={0.8} />
            </mesh>
          ))
        )}
        <mesh position={[0, 1.25, 0]} castShadow>
          <boxGeometry args={[1.8, 0.18, 1.8]} />
          <meshStandardMaterial color={BOULDER_CONFIG.graniteHighlight} roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}
