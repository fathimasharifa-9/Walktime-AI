import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Camera spline trajectory visiting all five sovereign sanctuaries
 */
// Each stop stands back from (in front of and above) its vignette so the whole
// monument is framed; vignette positions are set in LandingScene.jsx. Earlier
// stops sat at each vignette's centre, putting the camera inside the geometry
// (the flat red screens at Badami and Mysore).
export const JOURNEY_CURVE_POINTS = [
  new THREE.Vector3(0, 1.2, 8.4),     // 0.00: 1. Hampi (Sacred Tungabhadra)
  new THREE.Vector3(6, 2.2, 8.0),     // Waypoint
  new THREE.Vector3(12, 2.8, 6.5),    // 0.25: 2. Badami (Red Sandstone Cliffs)
  new THREE.Vector3(7, 3.2, -1.5),    // Waypoint
  new THREE.Vector3(2, 3.5, -8.5),    // 0.50: 3. Belur (Star Temple)
  new THREE.Vector3(-4, 3.2, -11.0),  // Waypoint
  new THREE.Vector3(-8, 3.0, -14.0),  // 0.75: 4. Mysore Palace (Night Lights)
  new THREE.Vector3(-2, 3.6, -19.0),  // Waypoint
  new THREE.Vector3(2, 4.0, -24.0),   // 1.00: 5. Gol Gumbaz (Whispering Dome)
];

/**
 * Focused lookAt targets for each architectural marvel (vignette centres, mid-height)
 */
const MONUMENT_FOCUS_TARGETS = [
  { t: 0.00, pos: new THREE.Vector3(0, 0.4, -4.0) },
  { t: 0.25, pos: new THREE.Vector3(12, 0.5, -6.5) },
  { t: 0.50, pos: new THREE.Vector3(4, 0.0, -17.5) },
  { t: 0.75, pos: new THREE.Vector3(-8, 1.0, -26.5) },
  { t: 1.00, pos: new THREE.Vector3(0, 2.0, -37.5) },
];

function getInterpolatedLookTarget(offset) {
  const clamped = Math.max(0, Math.min(1, offset));
  for (let i = 0; i < MONUMENT_FOCUS_TARGETS.length - 1; i++) {
    const a = MONUMENT_FOCUS_TARGETS[i];
    const b = MONUMENT_FOCUS_TARGETS[i + 1];
    if (clamped >= a.t && clamped <= b.t) {
      const linear = (clamped - a.t) / (b.t - a.t);
      const smooth = linear * linear * (3 - 2 * linear);
      return new THREE.Vector3().lerpVectors(a.pos, b.pos, smooth);
    }
  }
  return MONUMENT_FOCUS_TARGETS[MONUMENT_FOCUS_TARGETS.length - 1].pos.clone();
}

/**
 * ScrollCameraFlythrough Component
 * 
 * Driven by 100% reliable native browser window scroll:
 * - Reads scrollProgressRef directly in useFrame (0 re-renders, 60fps)
 * - Traverses CatmullRom spline through the 5 monuments
 * - Applies smooth mouse parallax
 */
export default function ScrollCameraFlythrough({
  mouseRef,
  scrollProgressRef,
  isTransitioning,
  onTransitionComplete,
}) {
  const { camera } = useThree();
  const transitionProgress = useRef(0);
  const currentLookTarget = useRef(new THREE.Vector3(0, 0.4, -4.0));
  const currentProgress = useRef(0);

  // CatmullRom spline curve
  const curve = useMemo(() => {
    return new THREE.CatmullRomCurve3(JOURNEY_CURVE_POINTS, false, 'catmullrom', 0.5);
  }, []);

  useFrame(({ clock }, delta) => {
    if (document.visibilityState === 'hidden') return;

    if (isTransitioning) {
      transitionProgress.current += delta * 1.5;
      const progress = Math.min(transitionProgress.current, 1);
      const ease = progress < 0.5 
        ? 2 * progress * progress 
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      camera.position.z -= delta * 18 * (1 + ease);
      if (progress >= 0.98) {
        onTransitionComplete?.();
      }
      return;
    }

    // Read native window scroll progress (0.0 to 1.0)
    const targetOffset = scrollProgressRef?.current ?? 0;
    currentProgress.current = THREE.MathUtils.lerp(currentProgress.current, targetOffset, 0.08);
    const offset = Math.min(Math.max(currentProgress.current, 0), 1);

    // Compute target position along spline
    const targetPoint = curve.getPointAt(offset);

    // Compute smooth target focus point
    const targetLook = getInterpolatedLookTarget(offset);

    // Smooth mouse parallax with damping
    const parallaxX = (mouseRef?.current?.x || 0) * 0.45;
    const parallaxY = -(mouseRef?.current?.y || 0) * 0.28;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetPoint.x + parallaxX, 0.08);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetPoint.y + parallaxY, 0.08);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetPoint.z, 0.08);

    currentLookTarget.current.lerp(targetLook, 0.08);
    camera.lookAt(currentLookTarget.current);
  });

  return null;
}
