import React from 'react';
import MonumentChatPanel from '../components/MonumentChatPanel';

const FABRIC = {
  original: 'Original fabric',
  restored: 'Restored or repainted',
  damaged: 'Damaged',
  uncertain: 'Date uncertain',
};

const BASIS = {
  measured: 'Footprint measured',
  photo: 'Estimated from photographs',
  inferred: 'Inferred, schematic',
};

const number = (i) => String(i + 1).padStart(2, '0');

const commonsImage = (file, width) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;

function Heading({ children }) {
  return <h3 className="font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3">{children}</h3>;
}

function Section({ title, children }) {
  return (
    <section className="border-t border-line py-5">
      <Heading>{title}</Heading>
      <div className="mt-2 text-sm leading-relaxed text-ink-2">{children}</div>
    </section>
  );
}

function Tag({ children }) {
  return <span className="border border-line px-2 py-0.5 text-[11px] text-ink-2">{children}</span>;
}

function Photo({ image }) {
  const portrait = image.height > image.width;
  return (
    <figure className={portrait ? 'w-2/3' : 'w-full'}>
      <img
        src={commonsImage(image.file, 800)}
        alt={image.caption}
        loading="lazy"
        width={image.width}
        height={image.height}
        className="h-auto w-full bg-paper-2"
        style={{ aspectRatio: `${image.width} / ${image.height}` }}
      />
      <figcaption className="mt-1.5 text-xs leading-snug text-ink-3">
        {image.caption}.{' '}
        <a href={image.page} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:text-ink">
          Photo: {image.author}, {image.licence}
        </a>
      </figcaption>
    </figure>
  );
}

/** Shown when nothing is selected: what the monument is, and the list of its parts. */
export function OverviewPanel({ data, onSelect }) {
  return (
    <div className="px-5 pb-8 pt-6 sm:px-6">
      <p className="eyebrow">{data.place}</p>
      <h1 className="mt-2 text-[28px] font-medium leading-tight">{data.title}</h1>
      <p className="mt-1 text-sm text-ink-3">{data.period}</p>
      <p className="mt-4 text-[15px] leading-relaxed text-ink-2">{data.overview}</p>

      <p className="mt-5 border-l-2 border-accent pl-3 text-xs leading-relaxed text-ink-2">
        <span className="font-semibold text-ink">About this model. </span>
        {data.modelStage}
      </p>

      <div className="mt-7">
        <Heading>Parts of the complex</Heading>
        <ol className="mt-2 border-t border-line">
          {data.components.map((component, index) => (
            <li key={component.id} className="border-b border-line">
              <button
                type="button"
                onClick={() => onSelect(component.id)}
                className="group flex w-full items-baseline gap-3 py-2.5 text-left"
              >
                <span className="w-5 shrink-0 text-xs tabular-nums text-ink-3">{number(index)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink group-hover:text-accent">{component.name}</span>
                  <span className="block truncate text-xs text-ink-3">{component.period}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <p className="mt-6 text-xs leading-relaxed text-ink-3">
        Building outlines ©{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
          OpenStreetMap contributors
        </a>
        . Photographs from Wikimedia Commons, credited with each picture. Every statement about a part lists its sources.
      </p>
    </div>
  );
}

/** One part of the monument, laid out like a museum label with its evidence. */
export function PartPanel({ data, component, index, monument, onBack, onPrev, onNext }) {
  const sources = component.sources.map((key) => data.sources[key]).filter(Boolean);
  return (
    <article className="px-5 pb-8 pt-4 sm:px-6">
      <div className="flex items-center justify-between gap-3 text-xs text-ink-3">
        <button type="button" onClick={onBack} className="font-medium text-ink-2 hover:text-ink">
          ← All parts
        </button>
        <div className="flex items-center gap-1">
          <span className="mr-1 tabular-nums">
            {number(index)} / {data.components.length}
          </span>
          <button type="button" onClick={onPrev} aria-label="Previous part" className="h-8 w-8 border border-line text-ink hover:border-ink">
            ←
          </button>
          <button type="button" onClick={onNext} aria-label="Next part" className="h-8 w-8 border border-line text-ink hover:border-ink">
            →
          </button>
        </div>
      </div>

      <p className="eyebrow mt-5">{component.kind}</p>
      <h2 className="mt-2 text-[26px] font-medium leading-tight">{component.name}</h2>
      <p className="mt-1 text-sm text-ink-3">{component.period}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Tag>{FABRIC[component.fabricStatus] || component.fabricStatus}</Tag>
        <Tag>Model: {BASIS[component.modelBasis] || component.modelBasis}</Tag>
      </div>

      <p className="mt-4 text-[15px] leading-relaxed text-ink">{component.summary}</p>

      {component.images.length > 0 && (
        <div className="mt-5 space-y-4">
          {component.images.map((image) => (
            <Photo key={image.file} image={image} />
          ))}
        </div>
      )}

      <div className="mt-6">
        {component.description && <Section title="Description">{component.description}</Section>}
        {component.style && <Section title="Style and materials">{component.style}</Section>}
        {component.significance && <Section title="History and attribution">{component.significance}</Section>}
        {component.construction && <Section title="Building and repair">{component.construction}</Section>}
        {component.facts.length > 0 && (
          <Section title="Facts">
            <ul className="space-y-1.5">
              {component.facts.map((fact) => (
                <li key={fact} className="flex gap-2">
                  <span aria-hidden="true" className="text-accent">–</span>
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}
        <Section title="In this model">{component.modelNote}</Section>
        <Section title="Sources">
          <ul className="space-y-1.5">
            {sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:text-ink">
                  {source.title}
                </a>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      {monument && (
        <div className="mt-2">
          <MonumentChatPanel key={component.id} monument={monument} component={component} />
        </div>
      )}
    </article>
  );
}
