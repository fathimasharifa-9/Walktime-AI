import React, { useState, useEffect } from 'react';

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
        const testUrl = `http://127.0.0.1:8000/generated/${monument.id}.jpg`;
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
      const response = await fetch('http://127.0.0.1:8000/api/reconstruct', {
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
      setImageUrl(data.imageUrl);
      setIsCached(data.cached);
    } catch (err) {
      console.error('Reconstruction error:', err);
      setError(
        err.message.includes('Failed to fetch')
          ? 'Cannot connect to backend server at http://127.0.0.1:8000. Please ensure the backend is running.'
          : err.message
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="rounded-3xl border border-amber-500/30 bg-gradient-to-b from-[#18110b]/90 via-[#120d09]/90 to-[#0c0806]/95 p-6 sm:p-8 backdrop-blur-md shadow-2xl shadow-black/80 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-amber-900/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 text-xl">
            🎨
          </div>
          <div>
            <h4 className="text-lg sm:text-xl font-bold font-heritage text-amber-100 gold-text-glow">
              Historical Glory Days Reconstruction
            </h4>
            <p className="text-xs text-amber-300/70">
              AI artistic vision of {monument.name.split(',')[0]} during its imperial prime
            </p>
          </div>
        </div>

        {isCached && imageUrl && (
          <span className="self-start sm:self-auto text-[11px] font-mono px-2.5 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Cached Locally
          </span>
        )}
      </div>

      {/* Reconstructed Image Display */}
      {imageUrl ? (
        <div className="space-y-4 animate-card-entrance">
          <div className="relative group overflow-hidden rounded-2xl border-2 border-amber-500/40 shadow-2xl shadow-amber-950/50">
            <img
              src={imageUrl}
              alt={`Artistic historical reconstruction of ${monument.name}`}
              className="w-full h-auto max-h-[460px] object-cover transition-transform duration-700 group-hover:scale-105"
            />
            {/* Subtle bottom gradient banner */}
            <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 via-black/60 to-transparent flex items-center justify-between">
              <span className="text-xs text-amber-200 font-heritage font-bold">
                {monument.name} &bull; {monument.period}
              </span>
              <a
                href={imageUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-amber-300 hover:text-amber-100 bg-amber-950/80 px-2.5 py-1 rounded border border-amber-500/40 font-mono transition-colors"
              >
                View Full Size ↗
              </a>
            </div>
          </div>

          {/* REQUIRED VISIBLE LABEL */}
          <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-950/40 flex items-center gap-3 text-xs text-amber-200/90 shadow-md">
            <span className="text-lg">ℹ️</span>
            <div className="flex-1 font-medium">
              <span className="font-bold text-amber-300">Important Note: </span>
              AI-generated artistic interpretation, not a historical photograph.
            </div>
          </div>
        </div>
      ) : (
        /* Action Prompt when image is not yet generated */
        <div className="text-center py-6 px-4 space-y-4">
          <p className="text-stone-300 text-xs sm:text-sm max-w-lg mx-auto leading-relaxed font-light">
            Experience how {monument.name.split(',')[0]} appeared in its royal zenith—reconstructed with vibrant courtyards, pristine soapstone/granite facades, and living ceremonial activity.
          </p>

          <div>
            <button
              type="button"
              onClick={handleReconstruct}
              disabled={isLoading}
              className="group relative inline-flex items-center gap-3 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 animate-shimmer text-stone-950 font-bold text-sm tracking-wide shadow-lg shadow-amber-900/40 hover:shadow-amber-500/40 hover:scale-105 active:scale-95 transition-all duration-300 border border-amber-200/60 disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-stone-950 border-t-transparent rounded-full animate-spin" />
                  <span>Reconstructing Historical Era...</span>
                </>
              ) : (
                <>
                  <span>See it in its glory days</span>
                  <svg
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-xl border border-red-500/30 bg-red-950/40 text-red-200 text-xs sm:text-sm flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="text-base">⚠️</span>
            <div>
              <div className="font-semibold">Reconstruction Notice</div>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleReconstruct}
            className="px-3 py-1 rounded-lg bg-red-900/60 hover:bg-red-800 border border-red-500/40 text-red-100 text-xs font-semibold shrink-0"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
