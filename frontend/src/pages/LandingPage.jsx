import React from 'react';
import { Link } from 'react-router-dom';
import { SiteHeader, SiteFooter, PhotoCredit } from '../components/SiteChrome';
import { PHOTOS } from '../data/photos';
import monuments from '../data/monuments.json';

// Display order and short labels for the timeline, oldest first.
const TIMELINE = [
  { id: 'badami-caves', year: '6th c.', short: 'Badami' },
  { id: 'belur-chennakeshava', year: '1117', short: 'Belur' },
  { id: 'hampi-virupaksha', year: '14th c.', short: 'Hampi' },
  { id: 'gol-gumbaz', year: '1656', short: 'Gol Gumbaz' },
  { id: 'mysore-palace', year: '1912', short: 'Mysore' },
];

const byId = Object.fromEntries(monuments.map((m) => [m.id, m]));
const shortName = (m) => m.name.split(',')[0].replace(/ \(.*\)$/, '');

function Hero() {
  const hero = PHOTOS['hampi-virupaksha'];
  return (
    <section className="relative isolate flex min-h-[88svh] items-end overflow-hidden bg-ink">
      <img
        src={hero.src(1920)}
        alt={hero.alt}
        className="absolute inset-0 -z-10 h-full w-full object-cover object-[center_75%]"
        fetchPriority="high"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/30 to-black/40" />
      <SiteHeader overlay />

      <div className="mx-auto w-full max-w-6xl px-4 pb-14 pt-32 sm:px-6 sm:pb-20">
        <div className="max-w-2xl animate-fade-up text-white">
          <p className="mb-4 text-sm font-medium text-white/80">Karnataka, India</p>
          <h1 className="text-4xl font-medium leading-[1.05] sm:text-6xl">
            Five monuments, fourteen centuries of history.
          </h1>
          <p className="mt-5 max-w-xl text-base text-white/85 sm:text-lg">
            Cave temples, a palace, a great dome. Read their stories, find the ones near you,
            and ask a historian when you're standing in front of them.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/dashboard"
              className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-paper"
            >
              Explore the sites
            </Link>
            <a
              href="/dashboard#nearby"
              className="rounded-full border border-white/50 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              What's near me?
            </a>
          </div>
        </div>
      </div>
      <PhotoCredit id="hampi-virupaksha" className="absolute bottom-3 right-4 text-white/60" />
    </section>
  );
}

function Timeline() {
  return (
    <section aria-labelledby="timeline-heading" className="border-b border-line">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 id="timeline-heading" className="eyebrow mb-6 font-sans">
          Through time
        </h2>
        <ol className="relative grid grid-cols-5 gap-2 before:absolute before:inset-x-0 before:top-[7px] before:h-px before:bg-line">
          {TIMELINE.map((t) => (
            <li key={t.id} className="relative">
              <a href={`#${t.id}`} className="group block">
                <span className="block h-[15px] w-[15px] rounded-full border-2 border-accent bg-paper transition group-hover:bg-accent" />
                <span className="mt-3 block font-display text-lg text-ink sm:text-2xl">{t.year}</span>
                <span className="block text-xs text-ink-2 sm:text-sm">{t.short}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function SiteRow({ monument, index }) {
  const photo = PHOTOS[monument.id];
  const flip = index % 2 === 1;
  return (
    <article
      id={monument.id}
      className="grid scroll-mt-20 items-center gap-8 md:grid-cols-2 md:gap-14"
    >
      <figure className={`relative ${flip ? 'md:order-2' : ''}`}>
        <img
          src={photo.src(1280)}
          alt={photo.alt}
          loading="lazy"
          className="aspect-[4/3] w-full rounded-sm object-cover"
        />
        <figcaption className="mt-2 text-ink-3">
          <PhotoCredit id={monument.id} />
        </figcaption>
      </figure>

      <div className={flip ? 'md:order-1' : ''}>
        <p className="eyebrow">
          {monument.district} · {monument.dynasty}
        </p>
        <h3 className="mt-3 text-3xl font-medium leading-tight sm:text-4xl">{shortName(monument)}</h3>
        <p className="mt-1 text-sm text-ink-3">{monument.period.replace(/\s*\(.*\)/, '')}</p>
        <p className="mt-5 text-base leading-relaxed text-ink-2 sm:text-lg">{monument.shortSummary}</p>
        <p className="mt-5 border-l-2 border-accent pl-4 text-sm leading-relaxed text-ink-2">
          {monument.facts[0]}
        </p>
        <Link
          to={`/dashboard?monument=${monument.id}`}
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:text-accent-2"
        >
          Read the full story
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}

const FEATURES = [
  {
    title: 'The history, told plainly',
    body: 'Who built each site, why it matters and what to look for, with a Wikipedia summary alongside.',
  },
  {
    title: 'Ask the historian',
    body: 'An AI guide that sticks to Karnataka’s heritage. Ask about a carving, a king or the best time to visit.',
  },
  {
    title: 'What’s near you',
    body: 'Share your location (or pick a town) to see which monuments are within reach.',
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Hero />
      <Timeline />

      <main className="mx-auto w-full max-w-6xl space-y-24 px-4 py-20 sm:px-6">
        {TIMELINE.map((t, i) => (
          <SiteRow key={t.id} monument={byId[t.id]} index={i} />
        ))}
      </main>

      <section className="border-t border-line bg-paper-2/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title}>
              <h3 className="text-xl font-medium">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{f.body}</p>
            </div>
          ))}
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <Link
            to="/dashboard"
            className="inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-paper transition hover:bg-accent"
          >
            Start exploring
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
