import React, { useState, useEffect } from 'react';
import { apiUrl } from '../api';

/**
 * GloryDaysReconstruction Component (Phase 6)
 * 
 * Calls the FastAPI backend endpoint POST /api/reconstruct { monumentId }.
 * Features:
 * - "See it in its glory days" action button
 * - Loading state with animated historical painting indicator
 * - Prominent display of the reconstructed image
 * - Required visible disclaimer: "AI-generated artistic interpretation, not a historical photograph."
 * - Graceful failure recovery with retry option
 */
export default function GloryDaysReconstruction({ monument }) {
  const [imageUrl, setImageUrl] = useState(null);
  const [isCached, setIsCached] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Check if an image is already cached on the server on initial mount / monument change
  useEffect(() => {
    let isMounted = true;
    setImageUrl(null);
    setError(null);

    const checkCache = async () => {
      try {
        // Quick HEAD check to see if the cached static file already exists
        const testUrl = apiUrl(`/generated/${monument.id}.jpg`);
        const res = await fetch(testUrl, { method: 'HEAD' });
        if (res.ok && isMounted) {
          setImageUrl(testUrl);
          setIsCached(true);
        }
      } catch (e) {
        // Silent catch for cache check
      }
    };

    checkCache();
    return () => {
      isMounted = false;
    };
  }, [monument.id]);

  const handleReconstruct = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(apiUrl('/api/reconstruct'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ monumentId: monument.id }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.detail || `Server returned error (${response.status})`
        );
      }

      const data = await response.json();
      setImageUrl(apiUrl(data.imageUrl));
      setIsCached(data.cached);
    } catch (err) {
      console.error('Reconstruction error:', err);
      setError(
        err.message.includes('Failed to fetch')
          ? 'Cannot connect to the backend server. Please ensure the backend is running.'
          : err.message
      );
    } finally {
      setIsLoading(false);
    }
  };

  const name = monument.name.split(',')[0];

  return (
    <section aria-labelledby="reconstruct-heading" className="space-y-4">
      <div>
        <h3 id="reconstruct-heading" className="text-2xl font-medium">Imagine it new</h3>
        <p className="mt-1 text-sm text-ink-2">
          An AI-generated impression of {name} as it might have looked when first built. It's an
          artist's interpretation, not a historical record.
        </p>
      </div>

      {imageUrl ? (
        <figure>
          <img
            src={imageUrl}
            alt={`AI-generated impression of ${monument.name} when new`}
            className="max-h-[460px] w-full rounded-sm object-cover"
          />
          <figcaption className="mt-2 flex items-center justify-between gap-3 text-xs text-ink-3">
            <span>AI-generated image{isCached ? ' (saved)' : ''} · not a photograph</span>
            <a href={imageUrl} target="_blank" rel="noreferrer" className="hover:text-ink hover:underline">
              Full size ↗
            </a>
          </figcaption>
        </figure>
      ) : (
        <button
          type="button"
          onClick={handleReconstruct}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-full border border-ink px-4 py-2 text-sm font-semibold text-ink transition hover:bg-ink hover:text-paper disabled:opacity-60"
        >
          {isLoading && (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          )}
          {isLoading ? 'Generating… (up to 30 seconds)' : 'Generate an impression'}
        </button>
      )}

      {error && (
        <p role="alert" className="flex items-center justify-between gap-3 rounded-sm border border-accent/30 bg-accent-soft px-4 py-3 text-sm text-accent-2">
          <span>{error}</span>
          <button type="button" onClick={handleReconstruct} className="shrink-0 font-semibold underline">
            Try again
          </button>
        </p>
      )}
    </section>
  );
}
