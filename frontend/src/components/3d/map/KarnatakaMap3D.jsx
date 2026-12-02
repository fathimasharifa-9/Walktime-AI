import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Grid, Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import boundaryData from '../../../data/karnatakaBoundary.json';
import monuments from '../../../data/monuments.json';

/**
 * TWEAKABLE CONSTANTS (Beginner-friendly)
 * Adjust map colors, extrusion depth, and scale here.
 */
export const MAP_CONFIG = {
  scaleX: 1.6,
  scaleY: 1.6,
  centerLon: 76.3,
  centerLat: 15.0,
  extrudeDepth: 0.35,
  bevelThickness: 0.08,
  bevelSize: 0.06,
  mapColor: '#e7dccb', // Sandstone
  bevelColor: '#c9b9a1',
  pinColor: '#a3401b',
  userPinColor: '#3f5a3a', // Moss green for the user's position
};

/**
 * Projects real GPS coordinates (lon, lat) into the 3D map local coordinate space.
 */
export function projectCoordinates(lon, lat) {
  const x = (lon - MAP_CONFIG.centerLon) * MAP_CONFIG.scaleX;
  const y = (lat - MAP_CONFIG.centerLat) * MAP_CONFIG.scaleY;
  return [x, y];
}

/**
 * Individual 3D Monument Pin
 */
function MonumentPin({ monument, isNearest, onSelect }) {
  const [hovered, setHovered] = useState(false);
  const pinRef = useRef();

  const [x, y] = useMemo(
    () => projectCoordinates(monument.longitude, monument.latitude),
    [monument]
  );

  useFrame(({ clock }) => {
    if (!pinRef.current) return;
    const t = clock.getElapsedTime();
    // Hover lifts the pin upward; otherwise subtle idle float
    const targetZ = hovered ? 0.75 : 0.45 + Math.sin(t * 2 + x) * 0.05;
    pinRef.current.position.z = THREE.MathUtils.lerp(
      pinRef.current.position.z,
      targetZ,
      0.15
    );
  });

  return (
    <group
      ref={pinRef}
      position={[x, y, 0.45]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(monument);
      }}
      className="cursor-pointer"
    >
      {/* 1. Base glowing ring on map surface */}
      <mesh position={[0, 0, -0.38]}>
        <ringGeometry args={[0.18, 0.28, 24]} />
        <meshBasicMaterial
          color={isNearest ? '#fbbf24' : MAP_CONFIG.pinColor}
          transparent
          opacity={hovered ? 0.9 : 0.5}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 2. Slender Needle Cone */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.15]} castShadow>
        <coneGeometry args={[0.07, 0.5, 12]} />
        <meshStandardMaterial
          color={hovered ? '#c2410c' : '#a3401b'}
          roughness={0.2}
          metalness={0.85}
        />
      </mesh>

      {/* 3. Radiant Jewel Head */}
      <mesh position={[0, 0, 0.45]} castShadow>
        <sphereGeometry args={[hovered ? 0.22 : 0.16, 16, 16]} />
        <meshStandardMaterial
          color={hovered ? '#fdba74' : '#f3e1d6'}
          emissive={hovered ? '#c2410c' : '#7f3014'}
          emissiveIntensity={hovered ? 0.6 : 0.25}
          roughness={0.1}
          metalness={0.5}
        />
      </mesh>

      {/* Point light on the pin */}

      {/* HTML Tooltip on Hover */}
      {hovered && (
        <Html position={[0, 0, 0.85]} center distanceFactor={10}>
          <div className="pointer-events-none whitespace-nowrap rounded-md border border-line bg-card px-3 py-2 text-center shadow-lg">
            <div className="font-display text-sm font-medium text-ink">
              {monument.name.split(',')[0]}
            </div>
            <div className="text-[11px] text-ink-2">
              {monument.district} · {monument.dynasty}
            </div>
            <div className="mt-0.5 text-[10px] font-medium text-accent">
              Click to open &rarr;
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

/**
 * 3D User GPS Marker
 */
function UserGPSMarker({ coords, nearestMonument }) {
  const markerRef = useRef();

  const [ux, uy] = useMemo(
    () => projectCoordinates(coords.longitude, coords.latitude),
    [coords]
  );

  const nearestCoords = useMemo(() => {
    if (!nearestMonument) return null;
    const [nx, ny] = projectCoordinates(
      nearestMonument.longitude,
      nearestMonument.latitude
    );
    return [nx, ny];
  }, [nearestMonument]);

  // Compute points for the connecting geodesic line
  const linePoints = useMemo(() => {
    if (!nearestCoords) return null;
    return [
      new THREE.Vector3(ux, uy, 0.4),
      new THREE.Vector3(
        (ux + nearestCoords[0]) / 2,
        (uy + nearestCoords[1]) / 2,
        0.8 // Arched curve
      ),
      new THREE.Vector3(nearestCoords[0], nearestCoords[1], 0.4),
    ];
  }, [ux, uy, nearestCoords]);

  const curveLine = useMemo(() => {
    if (!linePoints) return null;
    const curve = new THREE.CatmullRomCurve3(linePoints);
    return curve.getPoints(24);
  }, [linePoints]);

  useFrame(({ clock }) => {
    if (!markerRef.current) return;
    const t = clock.getElapsedTime();
    // Expanding radar ripple on map surface
    const scale = 1 + (t % 1.5) * 1.2;
    markerRef.current.scale.set(scale, scale, 1);
  });

  return (
    <group position={[ux, uy, 0.4]}>
      {/* Animated radar wave circle on surface */}
      <mesh ref={markerRef} position={[0, 0, -0.35]}>
        <ringGeometry args={[0.2, 0.3, 24]} />
        <meshBasicMaterial
          color={MAP_CONFIG.userPinColor}
          transparent
          opacity={0.6}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Emerald beacon sphere */}
      <mesh position={[0, 0, 0.1]}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial
          color={MAP_CONFIG.userPinColor}
          emissive="#059669"
          emissiveIntensity={1.8}
        />
      </mesh>

      <pointLight color={MAP_CONFIG.userPinColor} intensity={2.0} distance={4} />

      {/* Arched connecting line to nearest monument */}
      {curveLine && (
        <line>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[
                new Float32Array(curveLine.flatMap((p) => [p.x - ux, p.y - uy, p.z - 0.4])),
                3,
              ]}
            />
          </bufferGeometry>
          <lineBasicMaterial color="#3f5a3a" linewidth={2} transparent opacity={0.8} />
        </line>
      )}

      {/* Label */}
      <Html position={[0, 0, 0.6]} center distanceFactor={11}>
        <div className="pointer-events-none whitespace-nowrap rounded bg-moss px-2 py-1 text-[11px] font-medium text-white shadow">
          You are here
        </div>
      </Html>
    </group>
  );
}

/**
 * Extruded Karnataka State Mesh
 */
function ExtrudedKarnatakaMesh() {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const coords = boundaryData.coordinates;

    coords.forEach(([lon, lat], index) => {
      const [x, y] = projectCoordinates(lon, lat);
      if (index === 0) {
        shape.moveTo(x, y);
      } else {
        shape.lineTo(x, y);
      }
    });

    const extrudeSettings = {
      depth: MAP_CONFIG.extrudeDepth,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: MAP_CONFIG.bevelSize,
      bevelThickness: MAP_CONFIG.bevelThickness,
    };

    return new THREE.ExtrudeGeometry(shape, extrudeSettings);
  }, []);

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        color={MAP_CONFIG.mapColor}
        roughness={0.9}
        metalness={0}
      />
    </mesh>
  );
}

/**
 * KarnatakaMap3D Component
 * 
 * Signature 3D Extruded Map of Karnataka for the Dashboard:
 * - Single WebGL Canvas rule obeyed strictly.
 * - Procedural ExtrudeGeometry based on authentic Karnataka state boundary polygon.
 * - Interactive pins with hover lift and click navigation.
 * - Live GPS location beacon & curved animated connector line.
 * - Subtle gold grid plane beneath the map.
 */
export default function KarnatakaMap3D({
  userCoords,
  nearestMonument,
  onSelectMonument,
}) {
  return (
    <div className="relative h-[380px] w-full overflow-hidden rounded-sm border border-line bg-paper-2 sm:h-[460px]">
      {/* Interactive Canvas */}
      <Canvas
        flat
        camera={{ position: [0, -6.8, 7.8], fov: 42 }}
        dpr={[1, Math.min(window.devicePixelRatio || 1, 2)]}
        gl={{ antialias: true, alpha: true }}
        className="w-full h-full"
      >
        {/* Soft dusk ambient light */}
        <ambientLight intensity={0.9} color="#ffffff" />

        {/* Golden spotlight illuminating the map center */}
        <spotLight
          position={[0, 0, 10]}
          intensity={1.4}
          color="#ffffff"
          angle={0.6}
          penumbra={0.7}
          castShadow
        />

        {/* Rim lights catching the beveled edges */}
        <directionalLight position={[6, 4, 3]} intensity={1.0} color="#fff7ed" />
        <directionalLight position={[-6, -4, 3]} intensity={0.4} color="#e7e5e4" />

        {/* Subtle animated grid beneath map */}
        <group position={[0, 0, -0.6]} rotation={[0, 0, 0]}>
          <Grid
            args={[22, 22]}
            cellSize={0.8}
            cellThickness={0.5}
            cellColor="#d6cbb9"
            sectionSize={2.4}
            sectionThickness={1.0}
            sectionColor="#c4b59e"
            fadeDistance={16}
          />
        </group>

        {/* The Extruded 3D Map Group */}
        <group position={[0, 0, 0]}>
          {/* 1. Extruded Map Mesh */}
          <ExtrudedKarnatakaMesh />

          {/* 2. Five Monument Pins */}
          {monuments.map((m) => (
            <MonumentPin
              key={m.id}
              monument={m}
              isNearest={nearestMonument?.id === m.id}
              onSelect={onSelectMonument}
            />
          ))}

          {/* 3. User GPS Marker & Nearest Connector */}
          {userCoords && (
            <UserGPSMarker
              coords={userCoords}
              nearestMonument={nearestMonument}
            />
          )}
        </group>

        {/* Interactive Orbit & Tilt controls */}
        <OrbitControls
          enableZoom={false}
          maxPolarAngle={Math.PI / 2.2}
          minPolarAngle={Math.PI / 3.8}
          maxAzimuthAngle={Math.PI / 8}
          minAzimuthAngle={-Math.PI / 8}
        />
      </Canvas>

      {/* Map Header Overlay Label */}


      {/* Drag & Hover helper pill */}
      <div className="pointer-events-none absolute bottom-3 right-4 hidden text-xs text-ink-3 sm:block">
        Drag to tilt · Click a pin to open
      </div>
    </div>
  );
}
