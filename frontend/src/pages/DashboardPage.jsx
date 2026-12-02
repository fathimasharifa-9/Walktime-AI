import React, { useEffect, useMemo, Suspense, lazy } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import MonumentCard from '../components/MonumentCard';
import MonumentDetailModal from '../components/MonumentDetailModal';
import NearbySection from '../components/NearbySection';
import { SiteHeader, SiteFooter } from '../components/SiteChrome';
import StaticKarnatakaMapFallback from '../components/3d/map/StaticKarnatakaMapFallback';
import { useThreeD } from '../context/ThreeDContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { haversineDistance, formatDistance } from '../utils/geoUtils';
import monuments from '../data/monuments.json';

// The 3D map is the only WebGL canvas here; load it on demand.
const KarnatakaMap3D = lazy(() => import('../components/3d/map/KarnatakaMap3D'));

function MapViewToggle() {
  const { is3DEnabled, toggle3D, isWebGLSupported, reducedMotion } = useThreeD();
  if (!isWebGLSupported || reducedMotion) return null;
  const option = (active, label) => (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => { if (!active) toggle3D(); }}
      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
        active ? 'bg-ink text-paper' : 'text-ink-2 hover:text-ink'
      }`}
    >
      {label}
    </button>
  );
  return (
    <div className="inline-flex rounded-full border border-line bg-card p-0.5" role="group" aria-label="Map view">
      {option(is3DEnabled, '3D')}
      {option(!is3DEnabled, 'Flat')}
    </div>
  );
}

export default function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { hash } = useLocation();
  const { is3DEnabled } = useThreeD();

  const geolocation = useGeolocation();
  const { coords, inKarnataka } = geolocation;

  const enrichedMonuments = useMemo(() => {
    if (!coords) return monuments;
    return monuments.map((m) => {
      const dist = haversineDistance(coords.latitude, coords.longitude, m.latitude, m.longitude);
      return { ...m, distanceKm: dist, formattedDistance: formatDistance(dist) };
    });
  }, [coords]);

  const nearestMonument = useMemo(
    () => [...enrichedMonuments].sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9))[0] ?? null,
    [enrichedMonuments]
  );

  // The open monument is driven entirely by the ?monument= URL param.
  const selectedId = searchParams.get('monument');
  const selectedMonument = useMemo(
    () => enrichedMonuments.find((m) => m.id === selectedId) ?? null,
    [enrichedMonuments, selectedId]
  );

  // Support /dashboard#nearby links from the landing page.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  const handleSelectMonument = (monument) => setSearchParams({ monument: monument.id });
  const handleCloseModal = () => setSearchParams({});

  const mapProps = {
    userCoords: inKarnataka ? coords : null,
    nearestMonument,
    onSelectMonument: handleSelectMonument,
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="max-w-2xl">
          <p className="eyebrow">The sites</p>
          <h1 className="mt-3 text-4xl font-medium leading-tight sm:text-5xl">
            Five places to stand in Karnataka's history
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink-2 sm:text-lg">
            From 6th-century cave temples to a 20th-century palace. Open any site for its history,
            visiting tips and an AI historian you can question.
          </p>
        </div>

        <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {enrichedMonuments.map((monument) => (
            <MonumentCard key={monument.id} monument={monument} onSelect={handleSelectMonument} />
          ))}
        </div>

        <section aria-labelledby="map-heading" className="mt-20">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">On the map</p>
              <h2 id="map-heading" className="mt-2 text-3xl font-medium">Where they are</h2>
            </div>
            <MapViewToggle />
          </div>
          {is3DEnabled ? (
            <Suspense fallback={<StaticKarnatakaMapFallback {...mapProps} />}>
              <KarnatakaMap3D {...mapProps} />
            </Suspense>
          ) : (
            <StaticKarnatakaMapFallback {...mapProps} />
          )}
        </section>

        <NearbySection geolocation={geolocation} onSelectMonument={handleSelectMonument} />
      </main>

      <SiteFooter />

      <MonumentDetailModal monument={selectedMonument} onClose={handleCloseModal} />
    </div>
  );
}
