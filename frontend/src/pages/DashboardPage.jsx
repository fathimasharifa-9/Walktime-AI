import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header3DToggle from '../components/Header3DToggle';
import MonumentCard from '../components/MonumentCard';
import MonumentDetailModal from '../components/MonumentDetailModal';
import NearbySection from '../components/NearbySection';
import StaticKarnatakaMapFallback from '../components/3d/map/StaticKarnatakaMapFallback';
import { useThreeD } from '../context/ThreeDContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { haversineDistance, formatDistance } from '../utils/geoUtils';
import monuments from '../data/monuments.json';

// Lazy-load the single 3D Map Canvas for optimal initial load
const KarnatakaMap3D = lazy(() => import('../components/3d/map/KarnatakaMap3D'));

/**
 * DashboardPage Component (Stage 3 Upgrade)
 * 
 * Signature feature:
 * - Stylised 3D extruded map of Karnataka with beveled edges, soft glow,
 *   subtle animated grid, 5 interactive pins, and live GPS connector line.
 * - This is the SINGLE WebGL Canvas mounted on the dashboard (strictly adheres to performance rules).
 * - Full responsive grid of monument cards with 3D tilt.
 * - GPS nearby engine and interactive detail modal.
 */
export default function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedMonument, setSelectedMonument] = useState(null);
  const { is3DEnabled } = useThreeD();

  // Initialize Geolocation hook (browser GPS + simulator)
  const geolocation = useGeolocation();
  const { coords, inKarnataka } = geolocation;

  // Enrich monuments with live distances based on current coordinates
  const enrichedMonuments = useMemo(() => {
    if (!coords) return monuments;

    return monuments.map((m) => {
      const dist = haversineDistance(
        coords.latitude,
        coords.longitude,
        m.latitude,
        m.longitude
      );
      return {
        ...m,
        distanceKm: dist,
        formattedDistance: formatDistance(dist),
      };
    });
  }, [coords]);

  // Find nearest monument
  const nearestMonument = useMemo(() => {
    if (!enrichedMonuments.length) return null;
    return [...enrichedMonuments].sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999))[0];
  }, [enrichedMonuments]);

  // Sync selected monument with URL search param
  useEffect(() => {
    const monumentId = searchParams.get('monument');
    if (monumentId) {
      const found = enrichedMonuments.find((m) => m.id === monumentId);
      if (found) {
        setSelectedMonument(found);
      }
    } else {
      setSelectedMonument(null);
    }
  }, [searchParams, enrichedMonuments]);

  const handleSelectMonument = (monument) => {
    setSelectedMonument(monument);
    setSearchParams({ monument: monument.id });

    // Smooth scroll down to card if desired
    const cardEl = document.getElementById(`card-${monument.id}`);
    if (cardEl) {
      cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleCloseModal = () => {
    setSelectedMonument(null);
    setSearchParams({});
  };

  return (
    <div className="relative min-h-screen bg-[#070504] text-amber-100 flex flex-col overflow-x-hidden selection:bg-amber-500/30 selection:text-amber-200">
      {/* Background radial gradient dusk atmosphere */}
      <div 
        aria-hidden="true" 
        className="fixed inset-0 bg-gradient-to-b from-[#140e0a] via-[#090705] to-[#040302] pointer-events-none z-0" 
      />
      <div 
        aria-hidden="true" 
        className="fixed top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-amber-600/10 rounded-full blur-[140px] pointer-events-none z-0" 
      />

      {/* Header */}
      <header className="relative z-20 border-b border-amber-900/40 bg-[#120d09]/85 backdrop-blur-md sticky top-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-xl sm:text-2xl font-bold font-heritage text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-300 to-amber-500 hover:opacity-90 transition-opacity"
            >
              WalkTime AI
            </Link>
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-full border border-amber-500/30 bg-amber-950/50 text-amber-300 uppercase tracking-widest font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              Karnataka Heritage
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <Header3DToggle />

            <Link
              to="/"
              className="text-xs sm:text-sm font-medium text-amber-300/80 hover:text-amber-100 flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-amber-500/20 hover:border-amber-500/40 bg-amber-950/20 transition-all duration-200"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              <span>Landing</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="animate-page-enter relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-10">
        {/* Karnataka-Only Scope Notice */}
        <div className="p-4 sm:p-5 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-950/50 via-[#18100a]/80 to-amber-950/50 backdrop-blur-md shadow-lg shadow-black/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0 text-lg">
              📍
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold font-heritage text-amber-200">
                  Karnataka Exclusive Heritage Scope
                </h2>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Official Notice
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-300/80 mt-0.5 leading-relaxed">
                WalkTime AI is specialized exclusively for Karnataka, India. Discover five sovereign architectural marvels spanning from the 6th to 20th century.
              </p>
            </div>
          </div>
          <div className="shrink-0 text-xs text-amber-400/80 font-mono bg-stone-900/60 px-3 py-1.5 rounded-lg border border-amber-900/40 self-start sm:self-auto">
            5 Sovereign Monuments
          </div>
        </div>

        {/* SIGNATURE 3D EXTRUDED MAP OF KARNATAKA (THE ONLY CANVAS ON DASHBOARD) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-amber-400">
                Signature Feature &bull; Spatial Heritage Navigator
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-heritage text-amber-100 gold-text-glow">
                3D Extruded Map of Karnataka
              </h2>
            </div>
            <span className="hidden sm:inline-block text-xs font-mono text-amber-400/60">
              Drag to orbit • Hover pins for details
            </span>
          </div>

          {/* Render 3D Canvas or 2D Fallback */}
          {is3DEnabled ? (
            <Suspense
              fallback={
                <StaticKarnatakaMapFallback
                  userCoords={inKarnataka ? coords : null}
                  nearestMonument={nearestMonument}
                  onSelectMonument={handleSelectMonument}
                />
              }
            >
              <KarnatakaMap3D
                userCoords={inKarnataka ? coords : null}
                nearestMonument={nearestMonument}
                onSelectMonument={handleSelectMonument}
              />
            </Suspense>
          ) : (
            <StaticKarnatakaMapFallback
              userCoords={inKarnataka ? coords : null}
              nearestMonument={nearestMonument}
              onSelectMonument={handleSelectMonument}
            />
          )}
        </section>

        {/* GPS Nearby Detection Section */}
        <NearbySection
          geolocation={geolocation}
          onSelectMonument={handleSelectMonument}
        />

        {/* Section Heading for All Monuments */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase font-mono tracking-widest text-amber-400 mb-1">
              Curated Architectural Sanctuaries
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-heritage text-amber-100 gold-text-glow">
              All Karnataka Monuments
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-amber-200/60 max-w-md">
            Hover over cards for 3D perspective tilt. Distances dynamically update based on your active GPS or simulated point.
          </p>
        </div>

        {/* Responsive Grid of Monument Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {enrichedMonuments.map((monument, index) => (
            <div key={monument.id} id={`card-${monument.id}`}>
              <MonumentCard
                monument={monument}
                index={index}
                onSelect={handleSelectMonument}
              />
            </div>
          ))}
        </div>
      </main>

      {/* Interactive Detail Modal */}
      <MonumentDetailModal
        monument={selectedMonument}
        onClose={handleCloseModal}
      />

      {/* Footer */}
      <footer className="relative z-10 border-t border-amber-900/30 py-8 text-center text-xs text-stone-500 bg-[#0c0806]/90 backdrop-blur-md">
        <p className="text-stone-400 font-medium">WalkTime AI &bull; Karnataka Heritage Exploration Prototype</p>
        <p className="text-stone-600 text-[11px] mt-1">
          Hampi (Vijayanagara) &bull; Badami (Bagalkote) &bull; Belur (Hassan) &bull; Mysore Palace (Mysuru) &bull; Gol Gumbaz (Vijayapura)
        </p>
      </footer>
    </div>
  );
}
