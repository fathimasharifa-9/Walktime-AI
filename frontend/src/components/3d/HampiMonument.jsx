import React, { useState, useEffect, useRef, useLayoutEffect, Suspense } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import ParallaxPhotoMonument from './ParallaxPhotoMonument';

/**
 * GLTFModel Component
 * 
 * Renders a real 3D GLB model downloaded from Sketchfab/Poly Haven:
 * - Automatically computes bounding box to normalize scale
 * - Auto-centers on the terrain
 * - Enables shadow casting and receiving on all child meshes
 * - Applies environment lighting polish
 */
function GLTFModel({ url, mouseRef }) {
  const { scene } = useGLTF(url);
  const groupRef = useRef();

  useLayoutEffect(() => {
    if (!scene) return;

    // Clone scene to avoid shared mutation
    const cloned = scene.clone(true);

    // Compute bounding box
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);
    const center = new THREE.Vector3();
    box.getCenter(center);

    // Normalize height to ~5.5 units in world space
    const maxDim = Math.max(size.x, size.y, size.z);
    const targetHeight = 5.5;
    const scale = targetHeight / (maxDim || 1);
    cloned.scale.setScalar(scale);

    // Center model at ground level (y = -2.8)
    cloned.position.x = -center.x * scale;
    cloned.position.y = -box.min.y * scale - 2.8;
    cloned.position.z = -center.z * scale - 3.5;

    // Traverse and configure PBR materials and shadows
    cloned.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          child.material.envMapIntensity = 1.0;
          child.material.roughness = Math.max(child.material.roughness ?? 0.7, 0.55);
        }
      }
    });

    if (groupRef.current) {
      // Clear previous children and attach normalized scene
      while (groupRef.current.children.length > 0) {
        groupRef.current.remove(groupRef.current.children[0]);
      }
      groupRef.current.add(cloned);
    }
  }, [scene]);

  return <group ref={groupRef} />;
}

/**
 * ErrorBoundary for safe GLTF loading
 */
class ModelErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err) {
    console.warn('GLTF Model load error, falling back to 2.5D photographic plate:', err);
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * HampiMonument Component
 * 
 * Intelligently switches between:
 * 1. REAL 3D GLB Model (when `public/models/hampi.glb` is placed)
 * 2. 2.5D Depth-Parallax Photographic Plate (when GLB is missing or pending download)
 */
export default function HampiMonument({ mouseRef }) {
  const [hasGLB, setHasGLB] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let isMounted = true;
    fetch('/models/hampi.glb', { method: 'HEAD' })
      .then((res) => {
        if (isMounted) {
          // If status is 200 and Content-Type isn't html (SPA fallback)
          const contentType = res.headers.get('content-type') || '';
          if (res.ok && !contentType.includes('text/html')) {
            setHasGLB(true);
          } else {
            setHasGLB(false);
          }
          setChecking(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setHasGLB(false);
          setChecking(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const fallback = (
    <ParallaxPhotoMonument
      photoUrl="/photos/hampi.jpg"
      title="Virupaksha Temple, Hampi"
      dynasty="Vijayanagara Empire • 15th Century"
      mouseRef={mouseRef}
    />
  );

  if (checking || !hasGLB) {
    return fallback;
  }

  return (
    <ModelErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GLTFModel url="/models/hampi.glb" mouseRef={mouseRef} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
