import React, { useState, useRef, useEffect, Suspense, lazy } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useThreeD } from '../context/ThreeDContext';
import StaticFallback from '../components/3d/StaticFallback';
import Header3DToggle from '../components/Header3DToggle';

// Lazy-load the 3D canvas so initial bundle is nimble
const LandingScene = lazy(() => import('../components/3d/LandingScene'));

// 5 Sovereign Sanctuaries
const DESTINATIONS = [
  {
    step: '01',
    name: 'Virupaksha Temple, Hampi',
    dynasty: 'Vijayanagara Empire • 15th Century',
    tagline: 'The living spiritual heart of Vijayanagara rising beside the boulder-strewn Tungabhadra river.',
    theme: 'Golden Sunset & Sacred River',
    coordinates: '15.3350° N, 76.4600° E',
  },
  {
    step: '02',
    name: 'Badami Cave Temples',
    dynasty: 'Early Chalukyas of Vatapi • 6th Century',
    tagline: 'Four monolithic rock-cut cave sanctuaries carved deep into dramatic red sandstone cliffs.',
    theme: 'Crimson Ravine Dusk',
    coordinates: '15.9189° N, 75.6841° E',
  },
  {
    step: '03',
    name: 'Chennakeshava Temple, Belur',
    dynasty: 'Hoysala Empire • 1117 CE',
    tagline: 'Soapstone poetry sculpted on a star-shaped stellate plinth with celestial dancing bracket figures.',
    theme: 'Twilight Starlight',
    coordinates: '13.1627° N, 75.8647° E',
  },
  {
    step: '04',
    name: 'Mysore Palace (Amba Vilas)',
    dynasty: 'Wadiyar Dynasty • 1912 CE',
    tagline: 'The magnificent royal citadel illuminated by nearly one hundred thousand incandescent bulbs at night.',
    theme: 'Midnight Illumination',
    coordinates: '12.3052° N, 76.6552° E',
  },
  {
    step: '05',
    name: 'Gol Gumbaz, Vijayapura',
    dynasty: 'Adil Shahi Dynasty • 1656 CE',
    tagline: 'The colossal whispering dome resting unsupported above the Deccan twilight.',
    theme: 'Indigo Dusk',
    coordinates: '16.8312° N, 75.7363° E',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { is3DEnabled } = useThreeD();
  const [isTransitioning, setIsTransitioning] = useState(false);

  const mouseRef = useRef({ x: 0, y: 0 });
  const scrollProgressRef = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      scrollProgressRef.current = maxScroll > 0 ? window.scrollY / maxScroll : 0;
    };

    const handleMouseMove = (e) => {
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    // Initial check
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  const handleStartTransition = () => {
    setIsTransitioning(true);
    setTimeout(() => {
      navigate('/dashboard');
    }, 1100);
  };

  const handleTransitionComplete = () => {
    navigate('/dashboard');
  };

  return (
    <div className="relative min-h-screen bg-[#070504] text-amber-100 select-none">
      {/* Top Floating Header with 3D Toggle */}
      <header className="fixed top-0 left-0 right-0 z-50 px-6 py-5 flex items-center justify-between pointer-events-auto bg-gradient-to-b from-[#070504]/90 via-[#070504]/60 to-transparent backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span className="text-base font-bold tracking-widest uppercase text-amber-200 font-heritage drop-shadow">
            WalkTime AI
          </span>
          <span className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-amber-400" />
          <span className="hidden sm:inline-block text-[11px] font-mono tracking-widest text-amber-300/70 uppercase">
            5 Sovereign Sanctuaries
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <Header3DToggle />
          <Link
            to="/dashboard"
            className="text-xs sm:text-sm font-semibold text-stone-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 px-3.5 py-1.5 rounded-xl shadow-md hover:scale-105 active:scale-95 transition-all duration-200 flex items-center gap-1.5 cursor-pointer"
          >
            <span>Dashboard</span>
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </Link>
        </div>
      </header>

      {/* Fixed 3D WebGL Canvas Layer (driven by native window scroll) */}
      {is3DEnabled && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          <Suspense fallback={<StaticFallback isHero={true} />}>
            <LandingScene
              mouseRef={mouseRef}
              scrollProgressRef={scrollProgressRef}
              isTransitioning={isTransitioning}
              onTransitionComplete={handleTransitionComplete}
            />
          </Suspense>
        </div>
      )}

      {/* Real Native Scroll Content Flow (100% Reliable Native Scroll on Windows & Mac) */}
      {is3DEnabled ? (
        <div className="relative z-10 w-full pointer-events-none">
          {/* Section 01: Hero + Hampi */}
          <section className="min-h-screen w-full flex flex-col justify-between p-6 sm:p-12 md:p-16">
            <div className="pt-20 sm:pt-16 max-w-2xl pointer-events-auto">
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-amber-500/30 bg-stone-950/70 backdrop-blur-md text-amber-300 text-xs tracking-widest uppercase mb-4 shadow-xl">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                Karnataka Architectural Odyssey
              </div>
              <h1 className="text-4xl sm:text-6xl md:text-7xl font-black font-heritage tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-amber-100 via-amber-200 to-amber-500 gold-text-glow-lg leading-tight mb-2">
                WalkTime AI
              </h1>
              <p className="text-xs sm:text-sm text-amber-200/80 font-light max-w-lg leading-relaxed drop-shadow">
                Experience the sovereign architectural heritage of Karnataka through photorealistic 3D models and archival depth reconstructions.
              </p>
            </div>

            <div className="w-full flex flex-col md:flex-row items-end justify-between gap-6 pb-6 pt-12">
              <div className="w-full max-w-md p-6 rounded-3xl border border-amber-500/30 bg-stone-950/80 backdrop-blur-xl shadow-2xl shadow-black/90 space-y-2.5 pointer-events-auto">
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold font-heritage text-amber-400">
                    01
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  <span className="text-[11px] font-mono uppercase tracking-widest text-amber-300/80">
                    {DESTINATIONS[0].dynasty}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold font-heritage text-amber-100 gold-text-glow leading-snug">
                  {DESTINATIONS[0].name}
                </h2>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed font-light">
                  {DESTINATIONS[0].tagline}
                </p>
                <div className="pt-2 flex flex-col gap-1.5 border-t border-amber-900/30 text-[11px] font-mono">
                  <div className="flex items-center justify-between text-amber-400/70">
                    <span>Atmosphere: {DESTINATIONS[0].theme}</span>
                    <span className="text-amber-500 font-semibold">{DESTINATIONS[0].coordinates}</span>
                  </div>
                  <div className="flex items-center gap-2 text-amber-300/60 text-[10px] bg-amber-950/40 px-2.5 py-1 rounded-lg border border-amber-500/15">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                    <span>Real GLB Pipeline: Auto-activates when hampi.glb is in /public/models</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 px-5 py-2.5 rounded-full border border-amber-500/20 bg-stone-950/60 backdrop-blur-md pointer-events-auto shadow-lg animate-bounce self-center md:self-end">
                <span className="text-xs font-mono tracking-widest uppercase text-amber-300/90">
                  Scroll Down to Explore
                </span>
                <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                </svg>
              </div>
            </div>
          </section>

          {/* Sections 02 to 05 */}
          {DESTINATIONS.slice(1).map((dest, idx) => {
            const isLast = idx === DESTINATIONS.length - 2;
            return (
              <section key={dest.step} className="min-h-screen w-full flex flex-col justify-center px-8 sm:px-16 md:px-24 py-16">
                <div className="max-w-xl p-8 rounded-3xl border border-amber-500/25 bg-stone-950/85 backdrop-blur-xl shadow-2xl shadow-black/80 space-y-3 pointer-events-auto">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl font-bold font-heritage text-amber-400">
                      {dest.step}
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    <span className="text-xs font-mono uppercase tracking-widest text-amber-300/80">
                      {dest.dynasty}
                    </span>
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-bold font-heritage text-amber-100 gold-text-glow">
                    {dest.name}
                  </h2>
                  <p className="text-sm sm:text-base text-stone-300 leading-relaxed font-light">
                    {dest.tagline}
                  </p>
                  <div className="pt-2 text-[11px] font-mono text-amber-400/60">
                    Atmosphere: {dest.theme} • {dest.coordinates}
                  </div>

                  {isLast && (
                    <div className="pt-5 mt-2 border-t border-amber-900/40 flex flex-col gap-3">
                      <p className="text-xs text-amber-200/70 font-light">
                        You have arrived at the fifth sovereign sanctuary. Enter the Karnataka Heritage Dashboard to detect your nearest site, ask the AI Historian, and view glory days reconstructions.
                      </p>
                      <div>
                        <button
                          type="button"
                          onClick={handleStartTransition}
                          disabled={isTransitioning}
                          className="group relative inline-flex items-center gap-3.5 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 animate-shimmer text-stone-950 font-bold text-base tracking-wide shadow-[0_0_35px_rgba(245,158,11,0.5)] hover:shadow-[0_0_55px_rgba(245,158,11,0.8)] hover:scale-105 active:scale-95 transition-all duration-300 border border-amber-200/60 cursor-pointer pointer-events-auto"
                        >
                          <span>{isTransitioning ? 'Entering Dashboard...' : 'Enter Karnataka Dashboard'}</span>
                          <svg
                            className={`w-5 h-5 transition-transform duration-300 ${
                              isTransitioning ? 'translate-x-3' : 'group-hover:translate-x-1.5'
                            }`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth="2.5"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* Flat Fallback Scrollable View when 3D is toggled off */
        <div className="relative z-10 w-full pt-28 pb-16 px-6 max-w-4xl mx-auto space-y-12">
          <div className="text-center space-y-4">
            <h1 className="text-5xl font-black font-heritage text-amber-200 gold-text-glow">
              WalkTime AI
            </h1>
            <p className="text-stone-300 max-w-lg mx-auto text-sm sm:text-base">
              Journey across five centuries of Karnataka's architectural wonders.
            </p>
          </div>

          <div className="space-y-6">
            {DESTINATIONS.map((dest, idx) => (
              <div
                key={idx}
                className="p-6 rounded-2xl border border-amber-500/25 bg-[#120d09]/80 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-amber-400 font-bold text-sm">{dest.step}</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    <span className="text-xs font-mono text-amber-300/80 uppercase">{dest.dynasty}</span>
                  </div>
                  <h3 className="text-xl font-bold font-heritage text-amber-100">{dest.name}</h3>
                  <p className="text-xs sm:text-sm text-stone-300 max-w-xl">{dest.tagline}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center pt-8">
            <button
              type="button"
              onClick={handleStartTransition}
              className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 text-stone-950 font-bold hover:scale-105 active:scale-95 transition-all shadow-lg"
            >
              Enter Karnataka Dashboard →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
