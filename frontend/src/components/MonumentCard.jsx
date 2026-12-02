import React from 'react';
import { PHOTOS } from '../data/photos';
import { hasModel } from '../data/models';

const shortName = (m) => m.name.split(',')[0].replace(/ \(.*\)$/, '');

/**
 * A monument in the grid: photo, place, name, one-line summary and distance.
 * Rendered as a real <button> so it works with keyboard and screen readers.
 */
export default function MonumentCard({ monument, onSelect }) {
  const photo = PHOTOS[monument.id];
  return (
    <button
      type="button"
      onClick={() => onSelect(monument)}
      className="group flex flex-col text-left"
    >
      <div className="relative w-full overflow-hidden rounded-sm bg-paper-2">
        <img
          src={photo.src(960)}
          alt={photo.alt}
          loading="lazy"
          className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        {hasModel(monument.id) && (
          <span className="absolute bottom-3 left-3 bg-ink px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-paper">
            3D model
          </span>
        )}
        {monument.formattedDistance && (
          <span className="absolute left-3 top-3 rounded-full bg-card/95 px-2.5 py-1 text-xs font-medium text-ink shadow-sm">
            {monument.formattedDistance === 'At location' ? 'You are here' : `${monument.formattedDistance} away`}
          </span>
        )}
      </div>
      <p className="mt-4 text-xs font-medium uppercase tracking-wider text-ink-3">
        {monument.district} · {monument.period.replace(/\s*\(.*\)/, '')}
      </p>
      <h3 className="mt-1 text-2xl font-medium leading-snug group-hover:text-accent">
        {shortName(monument)}
      </h3>
      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-2">{monument.shortSummary}</p>
    </button>
  );
}
