import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiUrl } from '../api';
import { hasModel } from '../data/models';
import { PHOTOS } from '../data/photos';
import { PhotoCredit } from './SiteChrome';
import MonumentChatPanel from './MonumentChatPanel';
import GloryDaysReconstruction from './GloryDaysReconstruction';

/** Wikipedia summary for a monument; aborts stale requests when the monument changes. */
function useWikiSummary(monumentId) {
  const [state, setState] = useState({ data: null, loading: false, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!monumentId) return;
    const controller = new AbortController();
    setState({ data: null, loading: true, error: null });
    fetch(apiUrl(`/api/wiki/${monumentId}`), { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Wikipedia request returned status ${res.status}`);
        return res.json();
      })
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        console.warn('Failed to fetch Wikipedia summary:', err);
        setState({ data: null, loading: false, error: 'Couldn’t load the Wikipedia summary.' });
      });
    return () => controller.abort();
  }, [monumentId, attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}

export default function MonumentDetailModal({ monument, onClose }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const wiki = useWikiSummary(monument?.id);
  const isOpen = Boolean(monument);

  // Escape to close, focus trap, body scroll lock, and focus restore on close.
  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!monument) return null;
  const photo = PHOTOS[monument.id];
  const title = monument.name.replace(/ \(.*\)$/, '');

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center sm:items-center sm:p-6">
      <div aria-hidden="true" onClick={onClose} className="fixed inset-0 bg-ink/60 backdrop-blur-[2px]" />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="monument-title"
        className="animate-dialog-in relative z-10 w-full max-w-3xl overflow-y-auto bg-paper shadow-2xl sm:max-h-[92vh] sm:rounded-sm"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-paper/90 text-ink shadow hover:bg-paper"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <figure className="relative">
          <img src={photo.src(1280)} alt={photo.alt} className="aspect-[16/9] w-full object-cover" />
          <PhotoCredit id={monument.id} className="absolute bottom-2 right-3 rounded bg-black/40 px-1.5 py-1 text-white/85" />
        </figure>

        <div className="space-y-12 px-5 py-8 sm:px-10 sm:py-10">
          <header>
            <p className="eyebrow">
              {monument.district} district · {monument.dynasty}
            </p>
            <h2 id="monument-title" className="mt-3 text-3xl font-medium leading-tight sm:text-4xl">
              {title}
            </h2>
            <p className="mt-1 text-sm text-ink-3">{monument.period}</p>
            <p className="mt-5 text-lg leading-relaxed text-ink-2">{monument.shortSummary}</p>
            {hasModel(monument.id) && (
              <Link
                to={`/explore/${monument.id}`}
                className="mt-6 inline-flex items-center gap-2 bg-ink px-5 py-3 text-sm font-semibold text-paper hover:bg-accent"
              >
                Explore the 3D model <span aria-hidden="true">→</span>
              </Link>
            )}
          </header>

          <section aria-labelledby="history-heading">
            <h3 id="history-heading" className="text-2xl font-medium">History</h3>
            <div className="mt-4 space-y-4 text-base leading-relaxed text-ink-2">
              {monument.history.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </section>

          <section aria-labelledby="facts-heading">
            <h3 id="facts-heading" className="text-2xl font-medium">What to look for</h3>
            <ol className="mt-4 divide-y divide-line border-y border-line">
              {monument.facts.map((fact, idx) => (
                <li key={idx} className="flex gap-4 py-4 text-sm leading-relaxed text-ink-2">
                  <span className="font-display text-lg leading-none text-accent">{idx + 1}</span>
                  <span>{fact}</span>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="visit-heading" className="rounded-sm bg-paper-2 p-5">
            <h3 id="visit-heading" className="font-sans text-sm font-semibold text-ink">Visiting tip</h3>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">{monument.visitingTip}</p>
            <p className="mt-3 text-xs text-ink-3">
              {monument.latitude}° N, {monument.longitude}° E · {monument.coordinatesNote}
            </p>
          </section>

          <section aria-labelledby="wiki-heading">
            <div className="flex items-baseline justify-between gap-3">
              <h3 id="wiki-heading" className="text-2xl font-medium">From Wikipedia</h3>
              {wiki.data?.page_url && (
                <a
                  href={wiki.data.page_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-accent hover:underline"
                >
                  Full article ↗
                </a>
              )}
            </div>
            {wiki.loading && <p className="mt-3 text-sm text-ink-3">Loading…</p>}
            {wiki.error && (
              <p className="mt-3 text-sm text-ink-2">
                {wiki.error}{' '}
                <button type="button" onClick={wiki.retry} className="font-semibold text-accent underline">
                  Try again
                </button>
              </p>
            )}
            {wiki.data && (
              <p className="mt-3 text-sm leading-relaxed text-ink-2">{wiki.data.extract}</p>
            )}
          </section>

          <MonumentChatPanel key={`chat-${monument.id}`} monument={monument} />

          <GloryDaysReconstruction key={`image-${monument.id}`} monument={monument} />
        </div>
      </div>
    </div>
  );
}
