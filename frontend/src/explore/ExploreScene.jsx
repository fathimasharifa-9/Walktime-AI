import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { CameraControls } from '@react-three/drei';
import { Box3, Color, HalfFloatType, MathUtils, Object3D, Sphere, Vector3, WebGLRenderTarget } from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const BACKGROUND = '#ebe5d9';
const BRONZE = new Color('#b08a4f');
const WASH = new Color('#e3dccf');

// Camera limits, in metres. The intro starts above MAX_DISTANCE and descends.
const MIN_DISTANCE = 16;
const MAX_DISTANCE = 640;
const INTRO_HEIGHT = 1500;
const SMOOTH_TIME = 0.5;
const SCENE_CENTRE = [40, 0, 0];

/** The model itself: picking, and the tint that marks the hovered and selected part. */
function Model({ model, selectedId, hoveredId, animate, onSelect, onHover }) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);

  // The sun and the model never move, so the shadow map is drawn once.
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    invalidate();
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl, model, invalidate]);

  useEffect(() => {
    invalidate();
  }, [selectedId, hoveredId, invalidate]);

  useFrame((_, delta) => {
    const k = animate ? 1 - Math.exp(-delta * 9) : 1;
    let moving = false;
    model.parts.forEach((part, id) => {
      const mix = (part.mix ??= { select: 0, hover: 0, dim: 0 });
      const goal = {
        select: id === selectedId ? 1 : 0,
        hover: id === hoveredId && id !== selectedId ? 1 : 0,
        dim: selectedId && id !== selectedId && id !== 'context' ? 1 : 0,
      };
      let changed = false;
      for (const key of ['select', 'hover', 'dim']) {
        const diff = goal[key] - mix[key];
        if (diff === 0) continue;
        mix[key] = Math.abs(diff) < 0.01 ? goal[key] : mix[key] + diff * k;
        changed = true;
      }
      if (!changed) return;
      moving = true;
      for (const material of part.materials) {
        material.color
          .copy(material.userData.base)
          .lerp(BRONZE, 0.45 * mix.select + 0.2 * mix.hover)
          .lerp(WASH, 0.55 * mix.dim);
        material.emissive.copy(BRONZE).multiplyScalar(0.12 * mix.select + 0.05 * mix.hover);
      }
    });
    if (moving) invalidate();
  });

  const idOf = (e) => {
    const id = e.object.userData.componentId;
    return id && id !== 'context' ? id : null;
  };

  return (
    <primitive
      object={model.scene}
      onPointerMove={(e) => {
        e.stopPropagation();
        if (e.nativeEvent.pointerType === 'mouse' && e.nativeEvent.buttons === 0) onHover(idOf(e));
      }}
      onPointerOut={() => onHover(null)}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 6) return; // a drag, not a click
        const id = idOf(e);
        if (id) onSelect(id);
      }}
    />
  );
}

/** Morning sun from the south-east, with one shadow map sized to the complex. */
function Lights({ shadowSize }) {
  const target = useMemo(() => {
    const o = new Object3D();
    o.position.set(...SCENE_CENTRE);
    return o;
  }, []);
  return (
    <>
      <hemisphereLight args={['#ffffff', '#c4baa9', 1.75]} />
      <primitive object={target} />
      <directionalLight
        target={target}
        position={[SCENE_CENTRE[0] + 210, 250, 170]}
        intensity={2.1}
        color="#fff6e6"
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.3}
      >
        <orthographicCamera attach="shadow-camera" args={[-230, 230, 230, -230, 40, 900]} />
      </directionalLight>
    </>
  );
}

/** Ground that runs to the horizon, so the terrain tile has no visible edge. */
function Horizon({ model }) {
  const color = useMemo(() => {
    const ground = model.parts.get('context')?.materials.find((m) => m.name.startsWith('ground'));
    return ground ? ground.userData.base.clone() : new Color('#c9bfae');
  }, [model]);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-3.4}>
      <circleGeometry args={[4500, 48]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

/** Camera: orbit, zoom and pan with limits, framed moves, and room left for the panel. */
function Rig({ model, components, views, selectedId, inset, animate, started, onApi, onCameraMove }) {
  const controls = useRef(null);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const offset = useRef({ x: 0, y: 0 });
  const latest = useRef({ size, inset, animate, selectedId });
  useLayoutEffect(() => {
    latest.current = { size, inset, animate, selectedId };
  });
  const introDone = useRef(false);
  const introTimer = useRef(null);

  const goTo = useCallback((position, target, animated) => {
    const c = controls.current;
    if (!c) return Promise.resolve();
    return c.setLookAt(...position, ...target, animated);
  }, []);

  /** Looks at a sphere from a direction, from far enough that it fits the area the panel leaves free. */
  const fit = useCallback(
    (center, radius, direction, margin, animated) => {
      const { size: s, inset: i } = latest.current;
      const dir = new Vector3(...direction).normalize();
      const t = Math.tan(MathUtils.degToRad(camera.fov) / 2);
      const freeH = Math.max(160, s.height - i.bottom);
      const freeW = Math.max(160, s.width - i.right);
      const half = Math.min(Math.atan((t * freeH) / s.height), Math.atan((t * freeW) / s.height));
      const distance = MathUtils.clamp((radius / Math.sin(half)) * margin, 34, MAX_DISTANCE);
      return goTo(center.clone().addScaledVector(dir, distance).toArray(), center.toArray(), animated);
    },
    [camera, goTo],
  );

  /** Frames one part of the monument. */
  const frame = useCallback(
    (id, animated) => {
      const part = model.parts.get(id);
      if (!part) return;
      const spec = components.find((c) => c.id === id);
      fit(part.center, part.radius, spec?.viewDir || [1, 0.6, 0.8], 1.1, animated);
    },
    [model, components, fit],
  );

  // The temple itself, without the terrain or the long bazaar street.
  const site = useMemo(() => {
    const box = new Box3();
    model.parts.forEach((part, id) => {
      if (id !== 'context' && id !== 'bazaar') box.union(part.box);
    });
    return box.getBoundingSphere(new Sphere());
  }, [model]);

  /** A named viewpoint: either a fixed camera, or a direction from which the whole site is framed. */
  const showView = useCallback(
    (view, animated) => {
      if (view.position) return goTo(view.position, view.target, animated);
      return fit(site.center, site.radius, view.dir, 0.7, animated);
    },
    [goTo, fit, site],
  );

  const overview = views[0];

  // Start high above the site, looking straight down, as if still on the map.
  useEffect(() => {
    const c = controls.current;
    if (!c || introDone.current) return;
    c.maxDistance = INTRO_HEIGHT + 100;
    c.setBoundary(new Box3(new Vector3(-230, 0, -200), new Vector3(300, 60, 220)));
    c.setLookAt(SCENE_CENTRE[0], INTRO_HEIGHT, 0.01, SCENE_CENTRE[0], 0, 0, false);
    invalidate();
  }, [invalidate]);

  // Descend to the overview (or to the part named in the address) once the model is on screen.
  useEffect(() => {
    const c = controls.current;
    if (!started || !c || introDone.current) return;
    introDone.current = true;
    const { animate: animated, selectedId: initial } = latest.current;
    const finish = () => {
      c.smoothTime = SMOOTH_TIME;
      c.maxDistance = MAX_DISTANCE;
    };
    c.smoothTime = 1.1;
    if (initial && model.parts.has(initial)) frame(initial, animated);
    else showView(overview, animated);
    if (!animated) {
      finish();
      return;
    }
    introTimer.current = setTimeout(finish, 3200);
  }, [started, model, overview, frame, showView]);

  useEffect(() => () => clearTimeout(introTimer.current), []);

  // Selecting a part frames it.
  useEffect(() => {
    if (!introDone.current || !selectedId) return;
    frame(selectedId, latest.current.animate);
  }, [selectedId, frame]);

  useEffect(() => {
    onApi({
      view: (v) => showView(v, latest.current.animate),
      frame: (id) => frame(id, latest.current.animate),
      zoom: (direction) => {
        const c = controls.current;
        if (c) c.dolly(c.distance * 0.28 * direction, latest.current.animate);
      },
    });
  }, [onApi, showView, frame]);

  useEffect(() => {
    invalidate();
  }, [inset.right, inset.bottom, size.width, size.height, invalidate]);

  // Shift the picture so its centre sits in the area the panel leaves free.
  useFrame((_, delta) => {
    const { inset: i, size: s, animate: animated } = latest.current;
    const o = offset.current;
    const goalX = i.right / 2;
    const goalY = i.bottom / 2;
    const k = animated ? 1 - Math.exp(-delta * 7) : 1;
    if (Math.abs(goalX - o.x) > 0.5 || Math.abs(goalY - o.y) > 0.5) {
      o.x += (goalX - o.x) * k;
      o.y += (goalY - o.y) * k;
      invalidate();
    } else {
      o.x = goalX;
      o.y = goalY;
    }
    if (o.x || o.y) camera.setViewOffset(s.width, s.height, o.x, o.y, s.width, s.height);
    else if (camera.view?.enabled) camera.clearViewOffset();
  }, -1);

  return (
    <CameraControls
      ref={controls}
      makeDefault
      onChange={onCameraMove}
      minDistance={MIN_DISTANCE}
      maxPolarAngle={Math.PI / 2 - 0.03}
      smoothTime={SMOOTH_TIME}
      draggingSmoothTime={0.14}
      dollySpeed={0.7}
      dollyToCursor
    />
  );
}

/**
 * Ambient occlusion: soft contact shading under eaves, between pillars and at
 * the foot of walls. It gives an untextured model most of its sense of depth.
 */
function AmbientOcclusion() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);

  const composer = useMemo(() => {
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
    const c = new EffectComposer(gl, target);
    c.addPass(new RenderPass(scene, camera));
    const ao = new GTAOPass(scene, camera, 1, 1);
    ao.updateGtaoMaterial({ radius: 3.5, distanceExponent: 1, thickness: 1.5, scale: 1.25, samples: 16 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
    ao.blendIntensity = 0.9;
    c.addPass(ao);
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size.width, size.height, dpr]);

  useEffect(() => () => composer.dispose(), [composer]);

  // Taking over the render step: the composer draws the frame instead of the default pass.
  useFrame(() => composer.render(), 1);
  return null;
}

/**
 * Keeps the numbered markers (plain DOM buttons drawn over the canvas) above
 * their parts. Runs with each rendered frame, so it costs nothing while idle.
 */
function HotspotSync({ anchors, elements }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const v = useMemo(() => new Vector3(), []);

  useEffect(() => {
    invalidate();
  }, [anchors, invalidate]);

  useFrame(() => {
    camera.updateMatrixWorld();
    anchors.forEach((anchor, i) => {
      const el = elements.current[i];
      if (!el) return;
      v.fromArray(anchor).project(camera);
      const visible = v.z > -1 && v.z < 1;
      el.style.visibility = visible ? 'visible' : 'hidden';
      if (visible) {
        el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px)`;
      }
    });
  });
  return null;
}

/**
 * The 3D view of one monument.
 * Renders only when something changes (camera, selection, size), not continuously.
 */
export default function ExploreScene({
  model,
  components,
  views,
  selectedId,
  onSelect,
  showLabels,
  inset,
  animate,
  started,
  lowPower,
  onApi,
  label,
}) {
  const [hoveredId, setHoveredId] = useState(null);
  const tip = useRef(null);
  const clearHover = useCallback(() => setHoveredId(null), []);
  const markers = useRef([]);
  const anchors = useMemo(
    () =>
      components.map((component) => {
        const part = model.parts.get(component.id);
        return component.anchor ?? (part ? [part.anchor.x, part.anchor.y + 1.2, part.anchor.z] : [0, 0, 0]);
      }),
    [components, model],
  );
  const hovered = hoveredId && hoveredId !== selectedId ? components.find((c) => c.id === hoveredId) : null;

  return (
    <div
      role="application"
      aria-label={label}
      className="absolute inset-0 touch-none select-none"
      style={{ cursor: hoveredId ? 'pointer' : 'grab' }}
      onPointerMove={(e) => {
        if (!tip.current) return;
        const r = e.currentTarget.getBoundingClientRect();
        tip.current.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 18}px)`;
      }}
    >
      <Canvas
        shadows
        flat
        frameloop="demand"
        dpr={[1, lowPower ? 1.5 : 1.75]}
        camera={{ fov: 30, near: 3, far: 6000, position: [SCENE_CENTRE[0], INTRO_HEIGHT, 0.01] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[BACKGROUND]} />
        <fog attach="fog" args={[BACKGROUND, 650, 1900]} />
        <Lights shadowSize={lowPower ? 2048 : 4096} />
        <Horizon model={model} />
        <Model
          model={model}
          selectedId={selectedId}
          hoveredId={hoveredId}
          animate={animate}
          onSelect={onSelect}
          onHover={setHoveredId}
        />
        {showLabels && <HotspotSync anchors={anchors} elements={markers} />}
        <Rig
          model={model}
          components={components}
          views={views}
          selectedId={selectedId}
          inset={inset}
          animate={animate}
          started={started}
          onApi={onApi}
          onCameraMove={clearHover}
        />
        {!lowPower && <AmbientOcclusion />}
      </Canvas>
      {showLabels && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {components.map((component, index) => {
            const selected = component.id === selectedId;
            return (
              <div
                key={component.id}
                ref={(el) => {
                  markers.current[index] = el;
                }}
                className="absolute left-0 top-0"
                style={{ visibility: 'hidden', zIndex: selected ? 2 : 1 }}
              >
                <button
                  type="button"
                  className={`hotspot${selected ? ' is-selected' : ''}`}
                  aria-label={component.name}
                  aria-pressed={selected}
                  onClick={() => onSelect(component.id)}
                >
                  <span className="hotspot-dot">{index + 1}</span>
                  <span className="hotspot-name">{component.name}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
      <div
        ref={tip}
        aria-hidden="true"
        className={`pointer-events-none absolute left-0 top-0 border border-line bg-paper px-2 py-1 text-xs text-ink transition-opacity duration-150 ${hovered ? 'opacity-100' : 'opacity-0'}`}
      >
        {hovered?.name}
      </div>
    </div>
  );
}
