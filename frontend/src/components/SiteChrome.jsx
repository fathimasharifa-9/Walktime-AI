import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { PHOTOS } from '../data/photos';
import monuments from '../data/monuments.json';

export function Wordmark({ light = false }) {
  return (
    <Link
      to="/"
      className={`font-display text-xl font-semibold tracking-tight ${light ? 'text-white' : 'text-ink'}`}
    >
      WalkTime
      <span className={light ? 'text-white/70' : 'text-accent'}>.</span>
    </Link>
  );
}

/**
 * Top navigation. `overlay` renders it transparently on top of a hero photo.
 */
export function SiteHeader({ overlay = false, right = null }) {
  const linkBase = overlay
    ? 'text-white/85 hover:text-white'
    : 'text-ink-2 hover:text-ink';

  return (
    <header
      className={
        overlay
          ? 'absolute inset-x-0 top-0 z-20'
          : 'sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur'
      }
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Wordmark light={overlay} />
        <nav className="flex items-center gap-4 text-sm font-medium sm:gap-6">
          <NavLink to="/dashboard" className={linkBase}>
            Sites
          </NavLink>
          <a href="/dashboard#nearby" className={`hidden sm:inline ${linkBase}`}>
            Near me
          </a>
          {right}
        </nav>
      </div>
    </header>
  );
}

export function PhotoCredit({ id, className = '' }) {
  const p = PHOTOS[id];
  if (!p) return null;
  return (
    <a
      href={p.page}
      target="_blank"
      rel="noopener noreferrer"
      className={`text-[11px] leading-none hover:underline ${className}`}
    >
      Photo: {p.author} · {p.license}
    </a>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-paper-2/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-ink-2 sm:px-6 md:grid-cols-[1fr_2fr]">
        <div className="space-y-2">
          <Wordmark />
          <p className="max-w-xs">
            A guide to five of Karnataka's great monuments, from the Chalukyan caves to the Wadiyar palace.
          </p>
        </div>
        <div>
          <p className="mb-2 font-medium text-ink">Photographs</p>
          <ul className="grid gap-1 text-xs sm:grid-cols-2">
            {monuments.map((m) => (
              <li key={m.id}>
                {m.name.split(',')[0]} — <PhotoCredit id={m.id} className="text-ink-2" />
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-3">
            From Wikimedia Commons. History summaries from Wikipedia. AI answers can be wrong — check before you rely on them.
          </p>
        </div>
      </div>
    </footer>
  );
}
