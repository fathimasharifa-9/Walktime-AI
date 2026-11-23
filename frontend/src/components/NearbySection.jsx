import React, { useState, useMemo } from 'react';
import Radar3DEffect from './Radar3DEffect';
import { haversineDistance, formatDistance } from '../utils/geoUtils';
import monuments from '../data/monuments.json';

/**
 * NearbySection Component
 * 
 * Features:
 * - Real GPS / Simulated Location dropdown (with outside Karnataka test like Chennai)
 * - Outside Karnataka boundary detection and polite notice
 * - Configurable search radius (default 5 km)
 * - Nearest Monument Highlight Card with pulsing 3D radar ring
 * - List of monuments sorted by proximity
 * - Note clarifying geolocation on localhost
 */
export default function NearbySection({
  geolocation,
  onSelectMonument,
}) {
  const {
    coords,
    locationName,
    isSimulated,
    selectedSimId,
    inKarnataka,
    error,
    isLoading,
    modeLabel,
    selectSimulation,
    simulatedOptions,
  } = geolocation;

  // Configurable radius in kilometers (default 5 km)
  const [radiusKm, setRadiusKm] = useState(5);

  // Calculate distance from current coords to all monuments
  const sortedMonuments = useMemo(() => {
    if (!coords) return [];

    return monuments
      .map((m) => {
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
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [coords]);

  // Nearest monument
  const nearest = sortedMonuments[0];

  // Monuments within the configurable radius
  const nearbyMonuments = useMemo(() => {
    return sortedMonuments.filter((m) => m.distanceKm <= radiusKm);
  }, [sortedMonuments, radiusKm]);

  return (
    <section className="mb-12 rounded-3xl border border-amber-500/25 bg-gradient-to-b from-[#18110b]/90 via-[#120d09]/90 to-[#0e0a07]/90 p-6 sm:p-8 backdrop-blur-md shadow-2xl shadow-black/60">
      {/* Section Header with Simulation Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-amber-900/30">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
            <span className="text-xs font-mono uppercase tracking-widest text-amber-400">
              GPS Proximity Engine
            </span>
            <span
              className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${
                isSimulated
                  ? 'border-amber-500/40 bg-amber-950/60 text-amber-300'
                  : 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
              }`}
            >
              {modeLabel || (isSimulated ? 'Mode: Simulated Location' : 'Mode: Live Device GPS')}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold font-heritage text-amber-100 gold-text-glow mt-1">
            Nearby Heritage Detection
          </h2>
          <p className="text-xs sm:text-sm text-stone-400 mt-1">
            Calculated client-side via Haversine geodesic formula. (Works directly on localhost without HTTPS).
          </p>
        </div>

        {/* Location Simulation Dropdown Control */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex flex-col">
            <label htmlFor="sim-select" className="text-[11px] font-mono text-amber-300/80 mb-1">
              Location Source / Simulator:
            </label>
            <select
              id="sim-select"
              value={selectedSimId}
              onChange={(e) => selectSimulation(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-stone-900/90 border border-amber-500/30 text-amber-200 text-xs sm:text-sm focus:outline-none focus:border-amber-400 transition-colors cursor-pointer"
            >
              {simulatedOptions.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-stone-900 text-amber-100">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Refresh Real GPS button if on device */}
          {selectedSimId === 'real-gps' && (
            <button
              type="button"
              onClick={() => selectSimulation('real-gps')}
              disabled={isLoading}
              className="mt-auto px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
            >
              <svg className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {isLoading ? 'Acquiring...' : 'Refresh GPS'}
            </button>
          )}
        </div>
      </div>

      {/* Error alert if GPS was denied or unavailable */}
      {error && (
        <div className="mt-4 p-4 rounded-xl border border-red-500/30 bg-red-950/40 text-red-200 text-xs sm:text-sm flex items-start gap-3">
          <svg className="w-5 h-5 text-red-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <div className="font-semibold">Location Notice</div>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Current Position Coordinates Badge */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-stone-400 bg-stone-950/40 px-4 py-2.5 rounded-xl border border-amber-900/20">
        <div className="flex items-center gap-2">
          <span className="text-amber-400 font-semibold">Active Coordinates:</span>
          <span>
            {coords ? `${coords.latitude.toFixed(4)}° N, ${coords.longitude.toFixed(4)}° E` : 'Locating...'}
          </span>
          <span className="text-stone-500">({locationName})</span>
        </div>
        <div>
          {isSimulated ? (
            <span className="text-amber-400/80 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-500/20">
              Simulation Active
            </span>
          ) : (
            <span className="text-emerald-400/80 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/20">
              Live Device GPS
            </span>
          )}
        </div>
      </div>

      {/* OUTSIDE KARNATAKA WARNING BANNER */}
      {!inKarnataka ? (
        <div className="mt-6 p-6 rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-950/60 via-stone-900/80 to-amber-950/60 text-center space-y-3">
          <div className="text-3xl">🏛️ ⚠️</div>
          <h3 className="text-lg sm:text-xl font-bold font-heritage text-amber-200">
            WalkTime AI Currently Covers Karnataka Only
          </h3>
          <p className="text-stone-300 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed">
            Your current coordinate ({coords ? `${coords.latitude.toFixed(2)}° N, ${coords.longitude.toFixed(2)}° E` : 'unknown'}) lies outside the historical boundary of Karnataka state.
            WalkTime AI is specialized exclusively for Karnataka's heritage.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => selectSimulation('sim-hampi')}
              className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Switch to Hampi Simulation &rarr;
            </button>
          </div>
        </div>
      ) : (
        /* INSIDE KARNATAKA: NEAREST HIGHLIGHT & NEARBY LIST */
        <div className="mt-6 space-y-6">
          {/* Nearest Monument Highlight Card with 3D Radar */}
          {nearest && (
            <div className="relative overflow-hidden rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-950/40 via-[#1e140d]/60 to-amber-950/30 p-6 sm:p-7 shadow-xl shadow-amber-950/20 flex flex-col md:flex-row items-center justify-between gap-6">
              {/* Left Column: Details */}
              <div className="flex-1 space-y-3 text-center md:text-left">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500 text-stone-950">
                    {nearest.distanceKm <= 5 ? '🎯 In Immediate Vicinity' : '📍 Nearest Destination'}
                  </span>
                  <span className="text-xs font-mono text-amber-300/80">
                    {nearest.district} District &bull; {nearest.dynasty}
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-bold font-heritage text-amber-100">
                  {nearest.name}
                </h3>

                <p className="text-xs sm:text-sm text-stone-300 max-w-xl line-clamp-2">
                  {nearest.shortSummary}
                </p>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1">
                  <div className="text-xs font-mono text-amber-300 bg-amber-950/80 px-3 py-1.5 rounded-lg border border-amber-500/30">
                    Distance: <span className="font-bold text-amber-200">{nearest.formattedDistance}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectMonument(nearest)}
                    className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-stone-950 font-bold text-xs hover:brightness-110 active:scale-95 transition-all shadow-md shadow-amber-500/20 cursor-pointer"
                  >
                    Open Chronicles &rarr;
                  </button>
                </div>
              </div>

              {/* Right Column: Pulsing 3D Radar Ring Visual */}
              <div className="flex flex-col items-center justify-center shrink-0">
                <Radar3DEffect isAtLocation={nearest.distanceKm < 0.1} />
                <span className="text-[10px] font-mono text-amber-400/70 mt-1">
                  {nearest.distanceKm < 0.1 ? '⚡ At Location' : 'Live Tracking'}
                </span>
              </div>
            </div>
          )}

          {/* Configurable Radius Filter Bar */}
          <div className="p-4 rounded-xl border border-amber-900/30 bg-stone-900/40 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <span className="text-xs font-mono text-amber-300 whitespace-nowrap">
                Proximity Radius:
              </span>
              {/* Quick toggle chips */}
              <div className="flex items-center gap-1.5">
                {[5, 25, 50, 150].map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => setRadiusKm(km)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all ${
                      radiusKm === km
                        ? 'bg-amber-500 text-stone-950 font-bold shadow-md shadow-amber-500/30'
                        : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                    }`}
                  >
                    {km} km
                  </button>
                ))}
              </div>
            </div>

            {/* Range Slider for custom radius */}
            <div className="flex items-center gap-3 w-full sm:w-64">
              <input
                type="range"
                min="1"
                max="250"
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <span className="text-xs font-mono font-bold text-amber-300 w-12 text-right">
                {radiusKm} km
              </span>
            </div>
          </div>

          {/* Monuments Within Radius Listing */}
          <div>
            <div className="text-xs font-mono uppercase text-amber-400/80 mb-3 flex items-center justify-between">
              <span>Monuments Within {radiusKm} km ({nearbyMonuments.length})</span>
              <span className="text-stone-500 font-sans normal-case text-[11px]">
                Sorted by distance
              </span>
            </div>

            {nearbyMonuments.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {nearbyMonuments.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => onSelectMonument(m)}
                    className="p-3.5 rounded-xl border border-amber-500/20 bg-stone-900/60 hover:border-amber-400/50 hover:bg-stone-900 transition-all cursor-pointer flex items-center justify-between gap-3 group"
                  >
                    <div className="overflow-hidden">
                      <div className="text-xs font-bold text-amber-200 group-hover:text-amber-300 transition-colors truncate">
                        {m.name}
                      </div>
                      <div className="text-[11px] text-stone-400">
                        {m.district} District
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-mono font-bold text-amber-400">
                        {m.formattedDistance}
                      </div>
                      <div className="text-[10px] text-amber-300/60 group-hover:translate-x-0.5 transition-transform">
                        View &rarr;
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-xl border border-dashed border-amber-900/40 text-center text-stone-400 text-xs">
                No monuments detected within {radiusKm} km of {locationName}.
                <div className="mt-1 text-amber-400/80">
                  Try increasing the proximity radius slider or select a destination from the simulator dropdown above.
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
