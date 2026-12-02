import React, { useState, useMemo } from 'react';
import { haversineDistance, formatDistance } from '../utils/geoUtils';
import { PHOTOS } from '../data/photos';
import monuments from '../data/monuments.json';

const RADII = [5, 25, 50, 150];
const shortName = (m) => m.name.split(',')[0].replace(/ \(.*\)$/, '');

/**
 * "Near me": pick a location source (device GPS or a sample town), then see
 * the nearest monument and everything within a chosen radius.
 */
export default function NearbySection({ geolocation, onSelectMonument }) {
  const {
    coords,
    locationName,
    selectedSimId,
    inKarnataka,
    error,
    isLoading,
    selectSimulation,
    simulatedOptions,
  } = geolocation;

  const [radiusKm, setRadiusKm] = useState(150);

  const sorted = useMemo(() => {
    if (!coords) return [];
    return monuments
      .map((m) => {
        const d = haversineDistance(coords.latitude, coords.longitude, m.latitude, m.longitude);
        return { ...m, distanceKm: d, formattedDistance: formatDistance(d) };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [coords]);

  const nearest = sorted[0];
  const within = sorted.filter((m) => m.distanceKm <= radiusKm);

  return (
    <section id="nearby" aria-labelledby="nearby-heading" className="mt-20 scroll-mt-20 border-t border-line pt-14">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <p className="eyebrow">Near me</p>
          <h2 id="nearby-heading" className="mt-2 text-3xl font-medium">What can you reach from here?</h2>
          <p className="mt-2 text-sm text-ink-2">
            Use your device's location, or pick a town to see how far each site is.
          </p>
        </div>

        <div className="flex items-end gap-2">
          <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
            Location
            <select
              value={selectedSimId}
              onChange={(e) => selectSimulation(e.target.value)}
              className="min-w-56 rounded-sm border border-line bg-card px-3 py-2 text-sm text-ink"
            >
              {simulatedOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          {selectedSimId === 'real-gps' && (
            <button
              type="button"
              onClick={() => selectSimulation('real-gps')}
              disabled={isLoading}
              className="rounded-sm border border-line bg-card px-3 py-2 text-sm text-ink-2 hover:text-ink disabled:opacity-60"
            >
              {isLoading ? 'Locating…' : 'Refresh'}
            </button>
          )}
        </div>
      </div>

      <p className="mt-4 text-sm text-ink-3" aria-live="polite">
        {isLoading
          ? 'Finding your location…'
          : `Showing distances from ${locationName}.`}
      </p>

      {error && (
        <p role="status" className="mt-3 rounded-sm border border-accent/30 bg-accent-soft px-4 py-3 text-sm text-accent-2">
          {error}
        </p>
      )}

      {!inKarnataka ? (
        <div className="mt-8 rounded-sm border border-line bg-card p-8 text-center">
          <h3 className="text-2xl font-medium">You're outside Karnataka</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-2">
            WalkTime only covers Karnataka for now. Pick a town in the state to try it out.
          </p>
          <button
            type="button"
            onClick={() => selectSimulation('sim-hampi')}
            className="mt-5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-accent"
          >
            Use Hampi instead
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          {nearest && (
            <button
              type="button"
              onClick={() => onSelectMonument(nearest)}
              className="group grid overflow-hidden rounded-sm border border-line bg-card text-left sm:grid-cols-[1fr_1.1fr]"
            >
              <img
                src={PHOTOS[nearest.id].src(960)}
                alt={PHOTOS[nearest.id].alt}
                loading="lazy"
                className="h-48 w-full object-cover sm:h-full"
              />
              <div className="p-6">
                <p className="eyebrow">Closest to you</p>
                <h3 className="mt-2 text-2xl font-medium group-hover:text-accent">{shortName(nearest)}</h3>
                <p className="mt-1 font-display text-4xl text-ink">
                  {nearest.formattedDistance === 'At location' ? 'You’re here' : nearest.formattedDistance}
                </p>
                <p className="mt-3 line-clamp-3 text-sm text-ink-2">{nearest.shortSummary}</p>
                <span className="mt-4 inline-block text-sm font-semibold text-accent">Open →</span>
              </div>
            </button>
          )}

          <div>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-sans text-sm font-semibold text-ink">
                Within {radiusKm} km <span className="font-normal text-ink-3">({within.length})</span>
              </h3>
              <div className="flex gap-1" role="group" aria-label="Search radius">
                {RADII.map((km) => (
                  <button
                    key={km}
                    type="button"
                    aria-pressed={radiusKm === km}
                    onClick={() => setRadiusKm(km)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      radiusKm === km ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-paper-2'
                    }`}
                  >
                    {km} km
                  </button>
                ))}
              </div>
            </div>

            {within.length > 0 ? (
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {within.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => onSelectMonument(m)}
                      className="flex w-full items-center justify-between gap-4 py-3 text-left hover:text-accent"
                    >
                      <span>
                        <span className="block font-medium">{shortName(m)}</span>
                        <span className="block text-xs text-ink-3">{m.district} district</span>
                      </span>
                      <span className="shrink-0 text-sm tabular-nums text-ink-2">{m.formattedDistance}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 border-y border-line py-6 text-sm text-ink-2">
                Nothing within {radiusKm} km. Try a wider radius.
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
