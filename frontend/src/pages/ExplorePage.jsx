import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import monuments from '../data/monuments.json';
import boundary from '../data/karnatakaBoundary.json';
import { EXPLORE_DATA } from '../data/models';
import { useThreeD } from '../context/ThreeDContext';
import { loadModel } from '../explore/loadModel';
import { OverviewPanel, PartPanel } from '../explore/InfoPanel';

const ExploreScene = lazy(() => import('../explore/ExploreScene'));

const PANEL_WIDTH = 392;
const SHEET_HANDLE = 48;
const megabytes = (bytes) => (bytes / 1048576).toFixed(1);

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return matches;
}

function useElementSize(ref) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

/**
 * Loading screen. It shows where the site is in Karnataka and how much of the
 * model has arrived; when the model is ready the map zooms into the site and
 * gives way to the 3D view, which starts from directly above.
 */
function LoadingOverlay({ monument, load, leaving, error, onRetry }) {
  const map = useMemo(() => {
    const { minLat, maxLat, minLon, maxLon } = boundary.bounds;
    const kx = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180));
    const scale = 60;
    const project = ([lon, lat]) => [(lon - minLon) * kx * scale, (maxLat - lat) * scale];
    const width = (maxLon - minLon) * kx * scale;
    const height = (maxLat - minLat) * scale;
    const path = boundary.coordinates.map((c, i) => `${i ? 'L' : 'M'}${project(c).map((n) => n.toFixed(1)).join(' ')}`).join(' ') + ' Z';
    const site = project([monument.longitude, monument.latitude]);
    return { width, height, path, site };
  }, [monument]);

  const percent = load.total ? Math.min(100, Math.round((load.loaded / load.total) * 100)) : 0;
  const status =
    load.stage === 'download'
      ? `Downloading model, ${megabytes(load.loaded)} of ${megabytes(load.total)} MB`
      : 'Preparing geometry';

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-8 bg-[#ebe5d9] px-6 transition-opacity duration-1000 ease-in"
      style={{ opacity: leaving ? 0 : 1, pointerEvents: leaving ? 'none' : 'auto' }}
    >
      <svg
        viewBox={`-8 -8 ${map.width + 16} ${map.height + 16}`}
        className="h-[min(46vh,420px)] w-auto"
        style={{
          transformOrigin: `${((map.site[0] + 8) / (map.width + 16)) * 100}% ${((map.site[1] + 8) / (map.height + 16)) * 100}%`,
          transform: leaving ? 'scale(12)' : 'scale(1)',
          transition: 'transform 1.2s cubic-bezier(0.7, 0, 0.3, 1)',
        }}
        aria-hidden="true"
      >
        <path d={map.path} fill="#e1d9ca" stroke="#8a8178" strokeWidth="0.8" strokeLinejoin="round" />
        <circle cx={map.site[0]} cy={map.site[1]} r="7" fill="none" stroke="#7d5d33" strokeWidth="0.8" />
        <circle cx={map.site[0]} cy={map.site[1]} r="2.4" fill="#7d5d33" />
        <text x={map.site[0] + 11} y={map.site[1] + 3.5} fontSize="10" fill="#1f1b16" fontFamily="Inter, sans-serif">
          Hampi
        </text>
      </svg>

      {error ? (
        <div className="max-w-sm text-center">
          <p className="text-sm text-ink">{error}</p>
          <button type="button" onClick={onRetry} className="mt-3 border border-ink px-4 py-2 text-sm font-medium text-ink hover:bg-ink hover:text-paper">
            Try again
          </button>
        </div>
      ) : (
        <div className="w-64 text-center">
          <div
            role="progressbar"
            aria-label="Model loading"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-px w-full bg-line"
          >
            <div className="h-px bg-accent transition-[width] duration-150" style={{ width: `${percent}%`, height: 2, marginTop: -0.5 }} />
          </div>
          <p className="mt-3 text-xs tabular-nums text-ink-2">
            {status} · {percent}%
          </p>
        </div>
      )}
    </div>
  );
}

function BarButton({ active = false, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`h-10 shrink-0 border-r border-line px-3 text-xs font-medium ${active ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-paper-2 hover:text-ink'} ${className}`}
      {...props}
    />
  );
}

export default function ExplorePage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isWebGLSupported, reducedMotion } = useThreeD();
  const monument = monuments.find((m) => m.id === id);
  const hasData = Boolean(EXPLORE_DATA[id]);

  const [data, setData] = useState(null);
  const [load, setLoad] = useState({ loaded: 0, total: 0, stage: 'download' });
  const [model, setModel] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState('loading'); // loading -> leaving -> ready
  const [labels, setLabels] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);

  const wide = useMediaQuery('(min-width: 1024px)');
  const stageRef = useRef(null);
  const panelRef = useRef(null);
  const stage = useElementSize(stageRef);
  const api = useRef(null);
  const onApi = useCallback((value) => {
    api.current = value;
  }, []);

  useEffect(() => {
    document.title = monument ? `${monument.name.replace(/ \(.*\)$/, '')} in 3D · WalkTime` : 'WalkTime';
  }, [monument]);

  // Component data for this monument only.
  useEffect(() => {
    if (!hasData) return;
    let alive = true;
    EXPLORE_DATA[id]().then((module) => alive && setData(module.default));
    return () => {
      alive = false;
    };
  }, [id, hasData]);

  // The model, with byte-level progress.
  useEffect(() => {
    if (!data || !isWebGLSupported) return;
    let alive = true;
    setError(null);
    loadModel(data.model, { fallbackBytes: data.modelBytes, onProgress: (p) => alive && setLoad(p) }).then(
      (loaded) => alive && setModel(loaded),
      (err) => {
        console.error(err);
        if (alive) setError('The 3D model could not be loaded. The guide still works without it.');
      },
    );
    return () => {
      alive = false;
    };
  }, [data, isWebGLSupported, attempt]);

  // Hand over from the loading map to the 3D view.
  useEffect(() => {
    if (!model || phase !== 'loading') return;
    const timer = setTimeout(() => setPhase('leaving'), 250);
    return () => clearTimeout(timer);
  }, [model, phase]);
  useEffect(() => {
    if (phase !== 'leaving') return;
    const timer = setTimeout(() => setPhase('ready'), 1300);
    return () => clearTimeout(timer);
  }, [phase]);

  const components = useMemo(() => data?.components ?? [], [data]);
  const partParam = searchParams.get('part');
  const selectedIndex = components.findIndex((c) => c.id === partParam);
  const selected = selectedIndex >= 0 ? components[selectedIndex] : null;

  const select = useCallback(
    (partId) => {
      setSearchParams(partId ? { part: partId } : {}, { replace: true });
      if (partId) setPanelOpen(true);
    },
    [setSearchParams],
  );
  const step = useCallback(
    (direction) => {
      if (!components.length) return;
      const next = (Math.max(selectedIndex, 0) + direction + components.length) % components.length;
      select(components[next].id);
    },
    [components, selectedIndex, select],
  );

  useEffect(() => {
    if (panelRef.current) panelRef.current.scrollTop = 0;
  }, [partParam]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.closest?.('input, textarea, select')) return;
      if (!selected) return;
      if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'Escape') select(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected, step, select]);

  if (!monument || !hasData) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="eyebrow">No 3D model yet</p>
        <h1 className="text-3xl">{monument ? monument.name : 'This site'} has not been modelled.</h1>
        <Link to="/dashboard" className="text-accent underline underline-offset-4">
          Back to the sites
        </Link>
      </main>
    );
  }

  const sheetHeight = Math.round(stage.height * 0.48);
  const inset = wide
    ? { right: panelOpen ? PANEL_WIDTH : 0, bottom: 0 }
    : { right: 0, bottom: panelOpen ? sheetHeight : SHEET_HANDLE };
  const lowPower = !wide || (navigator.hardwareConcurrency || 8) <= 4;
  const title = data?.title ?? monument.name.replace(/ \(.*\)$/, '');
  const showScene = model && isWebGLSupported;

  return (
    <div className="fixed inset-0 flex flex-col bg-[#ebe5d9] text-ink">
      <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-line bg-paper px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/dashboard" className="shrink-0 text-sm font-medium text-ink-2 hover:text-ink">
            ← Sites
          </Link>
          <span aria-hidden="true" className="h-4 w-px bg-line" />
          <p className="truncate text-sm">
            <span className="font-display text-base font-medium">{title}</span>
            <span className="ml-2 hidden text-ink-3 sm:inline">{data?.place}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <span className="hidden text-xs text-ink-3 md:inline">Study model, untextured</span>
          {wide && (
            <button
              type="button"
              onClick={() => setPanelOpen((open) => !open)}
              aria-expanded={panelOpen}
              className="border border-line px-3 py-1.5 text-xs font-medium text-ink hover:border-ink"
            >
              {panelOpen ? 'Hide guide' : 'Show guide'}
            </button>
          )}
        </div>
      </header>

      <div ref={stageRef} className="relative min-h-0 flex-1 overflow-hidden">
        {showScene && (
          <Suspense fallback={null}>
            <ExploreScene
              model={model}
              components={components}
              views={data.views}
              selectedId={selected?.id ?? null}
              onSelect={select}
              showLabels={labels}
              inset={inset}
              animate={!reducedMotion}
              started={phase !== 'loading'}
              lowPower={lowPower}
              onApi={onApi}
              label={`3D model of ${title}. Drag to orbit, scroll to zoom, select a building for details.`}
            />
          </Suspense>
        )}

        {!isWebGLSupported && (
          <p className="absolute inset-0 flex items-center justify-center px-8 text-center text-sm text-ink-2">
            This browser cannot display 3D graphics. The guide still lists every part of the temple with its sources.
          </p>
        )}

        {isWebGLSupported && phase !== 'ready' && (
          <LoadingOverlay
            monument={monument}
            load={load}
            leaving={phase === 'leaving'}
            error={error}
            onRetry={() => setAttempt((n) => n + 1)}
          />
        )}

        {showScene && phase === 'ready' && (
          <>
            <div
              className="absolute left-0 right-0 top-0 z-10 flex overflow-x-auto [scrollbar-width:none] border-b border-line bg-paper lg:bottom-0 lg:right-auto lg:top-auto lg:border-b-0 lg:border-r lg:border-t"
              role="toolbar"
              aria-label="Camera"
            >
              {data.views.map((view) => (
                <BarButton key={view.id} onClick={() => api.current?.view(view)}>
                  {view.label}
                </BarButton>
              ))}
              <BarButton
                onClick={() => {
                  select(null);
                  api.current?.view(data.views[0]);
                }}
              >
                Reset
              </BarButton>
              <BarButton active={labels} aria-pressed={labels} onClick={() => setLabels((on) => !on)}>
                Labels
              </BarButton>
              <BarButton aria-label="Zoom out" className="w-10 px-0 text-base" onClick={() => api.current?.zoom(-1)}>
                −
              </BarButton>
              <BarButton aria-label="Zoom in" className="w-10 border-r-0 px-0 text-base" onClick={() => api.current?.zoom(1)}>
                +
              </BarButton>
            </div>
            <p className="pointer-events-none absolute left-4 top-3 hidden text-[11px] text-ink-3 lg:block">
              Drag to orbit · scroll to zoom · right-drag to pan · click a building
            </p>
            <p
              className="absolute bottom-2 hidden text-[11px] text-ink-3 lg:block"
              style={{ right: inset.right + 12 }}
            >
              Layout ©{' '}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                OpenStreetMap contributors
              </a>
            </p>
          </>
        )}

        <aside
          aria-label="Guide"
          className={
            wide
              ? `absolute bottom-0 right-0 top-0 z-30 flex flex-col border-l border-line bg-paper transition-transform duration-300 ${panelOpen ? '' : 'invisible translate-x-full'}`
              : 'absolute inset-x-0 bottom-0 z-30 flex flex-col border-t border-line bg-paper transition-[height] duration-300'
          }
          style={wide ? { width: PANEL_WIDTH } : { height: panelOpen ? sheetHeight : SHEET_HANDLE }}
        >
          {!wide && (
            <button
              type="button"
              onClick={() => setPanelOpen((open) => !open)}
              aria-expanded={panelOpen}
              className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line px-5 text-left"
            >
              <span className="truncate text-sm font-medium">
                {selected ? selected.name : panelOpen ? 'Guide' : 'Tap a building, or open the guide'}
              </span>
              <span className="shrink-0 text-xs text-ink-3">{panelOpen ? 'Close' : 'Open'}</span>
            </button>
          )}
          <div ref={panelRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {!data ? (
              <p className="p-6 text-sm text-ink-3">Loading…</p>
            ) : selected ? (
              <PartPanel
                data={data}
                component={selected}
                index={selectedIndex}
                monument={monument}
                onBack={() => select(null)}
                onPrev={() => step(-1)}
                onNext={() => step(1)}
              />
            ) : (
              <OverviewPanel data={data} onSelect={select} />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
