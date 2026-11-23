import React, { useEffect, useState, useCallback } from 'react';
import MonumentEmblem3D from './MonumentEmblem3D';
import MonumentArtwork from './MonumentArtwork';
import MonumentChatPanel from './MonumentChatPanel';
import GloryDaysReconstruction from './GloryDaysReconstruction';
import { useThreeD } from '../context/ThreeDContext';

/**
 * MonumentDetailModal Component (Stage 4 Polish)
 * 
 * Features:
 * - Panoramic Hero section with procedural artwork and rotating 3D emblem
 * - Smooth 3D zoom + blur entrance transition
 * - Verified historical chronicles and animated fact cards
 * - Real-time Wikipedia summary and external article link
 * - Embedded Gemini AI Historian chat panel
 * - Traveler advisory and coordinates notice
 */
export default function MonumentDetailModal({ monument, onClose }) {
  const { is3DEnabled } = useThreeD();

  // Wikipedia state
  const [wikiData, setWikiData] = useState(null);
  const [wikiLoading, setWikiLoading] = useState(false);
  const [wikiError, setWikiError] = useState(null);

  const fetchWiki = useCallback(async () => {
    if (!monument?.id) return;
    setWikiLoading(true);
    setWikiError(null);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/wiki/${monument.id}`);
      if (!res.ok) {
        throw new Error(`Wikipedia request returned status ${res.status}`);
      }
      const data = await res.json();
      setWikiData(data);
    } catch (err) {
      console.warn('Failed to fetch Wikipedia summary:', err);
      setWikiError('Unable to load Wikipedia details at this time.');
    } finally {
      setWikiLoading(false);
    }
  }, [monument?.id]);

  useEffect(() => {
    setWikiData(null);
    if (monument?.id) {
      fetchWiki();
    }
  }, [monument?.id, fetchWiki]);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!monument) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      {/* Dark blur backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/85 backdrop-blur-md transition-opacity duration-300"
      />

      {/* Modal Container with 3D Zoom entrance */}
      <div
        className={`relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl border border-amber-500/35 bg-gradient-to-b from-[#18110b] via-[#120d09] to-[#0c0806] shadow-2xl shadow-amber-950/60 z-10 text-amber-100 ${
          is3DEnabled ? 'animate-modal-3d' : ''
        }`}
      >
        {/* Floating Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-11 h-11 rounded-full border border-amber-400/40 bg-[#0e0a07]/80 hover:bg-amber-950/80 text-amber-300 hover:text-amber-100 flex items-center justify-center transition-all duration-200 z-30 shadow-xl backdrop-blur-md cursor-pointer hover:scale-105"
          aria-label="Close modal"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* 1. Hero Section with Procedural Visual Backdrop */}
        <div className="relative w-full h-56 sm:h-64 overflow-hidden rounded-t-3xl border-b border-amber-900/40">
          <MonumentArtwork monumentId={monument.id} className="w-full h-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#18110b] via-[#18110b]/50 to-transparent" />

          {/* Floating Hero Content */}
          <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4 z-20">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-amber-950/80 border border-amber-500/40 text-amber-300 backdrop-blur-md">
                  {monument.district} District
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-stone-900/80 border border-amber-500/20 text-amber-400">
                  {monument.dynasty}
                </span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-black font-heritage text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-amber-200 to-amber-400 gold-text-glow">
                {monument.name}
              </h2>
            </div>

            {/* Rotating 3D Emblem in Hero */}
            <div className="hidden sm:block shrink-0">
              <MonumentEmblem3D />
            </div>
          </div>
        </div>

        {/* Modal Inner Body */}
        <div className="p-6 sm:p-10 space-y-8">
          {/* Coordinates & Era Advisory Bar */}
          <div className="p-4 rounded-2xl border border-amber-500/20 bg-amber-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-300/80">
            <div className="flex items-center gap-2.5">
              <span className="text-base">📍</span>
              <div>
                <span className="font-semibold text-amber-300">Coordinates: </span>
                {monument.latitude}° N, {monument.longitude}° E &bull;{' '}
                <span className="italic">{monument.coordinatesNote}</span>
              </div>
            </div>
            <div className="shrink-0 font-mono text-amber-400 font-bold bg-stone-900/60 px-3 py-1 rounded-lg border border-amber-900/40 self-start sm:self-auto">
              Era: {monument.period}
            </div>
          </div>

          {/* Short Summary */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-2 font-mono">
              Overview
            </h4>
            <p className="text-base sm:text-lg text-amber-100/95 leading-relaxed font-light">
              {monument.shortSummary}
            </p>
          </div>

          {/* From Wikipedia Section */}
          <div className="rounded-3xl border border-amber-500/25 bg-gradient-to-b from-[#18110b]/90 via-[#120d09]/90 to-[#0e0a07]/95 p-5 sm:p-6 backdrop-blur-md shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-amber-900/30">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 font-serif font-black text-lg shadow-sm">
                  W
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-bold font-heritage text-amber-100 gold-text-glow">
                    From Wikipedia
                  </h4>
                  <p className="text-[10px] text-amber-300/70 font-mono">
                    Free Encyclopedia &bull; Real-time Historical Summary
                  </p>
                </div>
              </div>

              {wikiData?.page_url && (
                <a
                  href={wikiData.page_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-amber-400 hover:text-amber-200 flex items-center gap-1 font-mono transition-colors"
                >
                  <span>Read more</span>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              )}
            </div>

            {wikiLoading ? (
              <div className="py-5 flex items-center justify-center gap-2.5 text-xs text-amber-300/80 font-mono">
                <span className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                <span>Consulting Wikipedia archives...</span>
              </div>
            ) : wikiError ? (
              <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-950/40 text-red-200 text-xs flex items-center justify-between gap-3">
                <span>{wikiError}</span>
                <button
                  type="button"
                  onClick={fetchWiki}
                  className="px-2.5 py-1 rounded-lg bg-red-900/60 hover:bg-red-800 border border-red-500/40 text-red-100 text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : wikiData ? (
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                {wikiData.thumbnail && (
                  <div className="w-full sm:w-44 shrink-0 rounded-2xl overflow-hidden border border-amber-500/30 shadow-md">
                    <img
                      src={wikiData.thumbnail}
                      alt={wikiData.title}
                      className="w-full h-36 sm:h-28 object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                )}
                <div className="space-y-3 flex-1">
                  <p className="text-xs sm:text-sm text-stone-200 leading-relaxed font-light">
                    {wikiData.extract}
                  </p>
                  <div>
                    <a
                      href={wikiData.page_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-amber-300 hover:text-amber-100 bg-amber-950/60 px-3 py-1.5 rounded-lg border border-amber-500/30 hover:border-amber-400 transition-all font-mono"
                    >
                      <span>Read full article on Wikipedia &rarr;</span>
                    </a>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {/* Detailed History Chronicles */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-3 font-mono">
              Historical Chronicles &amp; Sovereign Legacy
            </h4>
            <div className="space-y-4 text-sm sm:text-base text-stone-300 leading-relaxed font-light">
              {monument.history.map((paragraph, idx) => (
                <p key={idx} className="border-l-2 border-amber-500/40 pl-4 py-0.5">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>

          {/* Animated Verified Fact Cards */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-3 font-mono">
              Verified Architectural Marvels
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {monument.facts.map((fact, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl border border-amber-500/20 bg-stone-900/50 hover:border-amber-400/50 hover:bg-stone-900/80 transition-all text-xs sm:text-sm text-stone-200/90 flex items-start gap-3.5 shadow-md"
                >
                  <span className="w-6 h-6 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{fact}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Visiting Tip Highlight */}
          <div className="p-5 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-950/40 via-amber-900/20 to-amber-950/40 text-amber-200 flex items-start gap-4 shadow-lg">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 text-2xl shrink-0">
              💡
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
                Traveler &amp; Visiting Advisory
              </div>
              <div className="text-sm text-amber-100/95 mt-1 leading-relaxed">
                {monument.visitingTip}
              </div>
            </div>
          </div>

          {/* AI Historical Glory Days Reconstruction (Phase 6) */}
          <div>
            <GloryDaysReconstruction monument={monument} />
          </div>

          {/* Embedded AI Historical Chatbot */}
          <div>
            <MonumentChatPanel monument={monument} />
          </div>

          {/* Modal Footer */}
          <div className="pt-4 border-t border-amber-900/30 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500">
            <span className="italic">WalkTime AI &bull; Karnataka Heritage Exploration</span>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-md bg-amber-950/50 border border-amber-500/30 text-amber-300">
                AI Chatbot Active
              </span>
              <span className="px-3 py-1 rounded-md bg-stone-900/80 border border-stone-800 text-stone-400">
                Glory Days Ready (Phase 6)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
