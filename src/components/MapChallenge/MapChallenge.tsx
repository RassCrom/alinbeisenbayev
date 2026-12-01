import { useEffect, useRef, useState, type ReactNode } from 'react';
import Icon from '../Icon/Icon';
import {
  challengeDay,
  challengeDays,
  challengeTotals,
  countedDays,
  formatCompact,
  formatCount,
  formatDayMonth,
  type ChallengeDay as Day,
} from '../../data/map-challenge-2026';

/*
 * The #30DayMapChallenge 2026 post kit: a contact sheet of every day, the
 * month's numbers, impressions per post, and one block per day around the
 * text that went out with the map. Data: src/data/map-challenge-2026.json.
 */

/** A portrait map is shown at most this wide, so a 4:5 post fits a laptop screen. */
const FIGURE_SIZES = '(min-width: 600px) 544px, 100vw';

function DayMedia({ entry }: { entry: Day }) {
  const { media } = entry;
  if (media.kind === 'video') {
    return (
      <video
        src={media.src}
        poster={media.poster}
        width={media.width}
        height={media.height}
        controls
        loop
        playsInline
        muted={!media.sound}
        preload="none"
        aria-label={media.alt}
      />
    );
  }
  return (
    <img
      src={media.src}
      srcSet={media.srcSet}
      sizes={media.srcSet ? FIGURE_SIZES : undefined}
      alt={media.alt}
      width={media.width}
      height={media.height}
      loading="lazy"
      decoding="async"
    />
  );
}

/** One day: its heading, theme and numbers, the map, then the post's own text. */
export function ChallengeDay({ day, children }: { day: number; children?: ReactNode }) {
  const entry = challengeDay(day);
  // A 4:5 post is capped like a story's portrait figure; a 9:16 one narrower still, to keep the same height.
  const ratio = entry.media.width / entry.media.height;
  const shape = ratio > 1 ? '' : ratio < 0.65 ? ' portrait tall' : ' portrait';
  return (
    <section className="challenge-day" aria-labelledby={`day-${day}`}>
      <h3 id={`day-${day}`}>
        Day {day}. {entry.title}
      </h3>
      <p className="challenge-day__meta">
        <span>{entry.theme}</span>
        <span>{formatDayMonth(entry.date)}</span>
        {entry.impressions !== null && <span>{formatCount(entry.impressions)} impressions</span>}
        {entry.postedBy && <span>Posted by {entry.postedBy}</span>}
        <a href={entry.url} target="_blank" rel="noreferrer">
          LinkedIn post
          <Icon name="arrow-up-right" />
        </a>
      </p>
      <figure className={`challenge-day__media${shape}`}>
        <DayMedia entry={entry} />
        {entry.media.kind === 'video' && entry.media.sound && <figcaption>Play with the sound on.</figcaption>}
      </figure>
      {children}
      <dl className="challenge-day__facts">
        {entry.sources && (
          <div>
            <dt>Sources</dt>
            <dd>{entry.sources}</dd>
          </div>
        )}
        {entry.tools && (
          <div>
            <dt>Tools</dt>
            <dd>{entry.tools}</dd>
          </div>
        )}
        {entry.credits && entry.credits.length > 0 && (
          <div>
            <dt>Credits</dt>
            <dd>
              {entry.credits.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

/** Every day's map as a thumbnail that jumps to it. */
export function ChallengeIndex() {
  return (
    <nav className="challenge-index" aria-label="Maps by day">
      <ol>
        {challengeDays.map((entry) => (
          <li key={entry.day}>
            <a href={`#day-${entry.day}`} className="focus-ring">
              <img src={entry.thumb} alt="" width={160} height={200} loading="lazy" decoding="async" />
              <span>
                Day {entry.day}
                <span className="challenge-index__title">{entry.title}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** The account's numbers for the month, from the LinkedIn export. */
export function ChallengeStats() {
  const t = challengeTotals;
  const stats: [string, string][] = [
    [formatCount(t.impressions), 'impressions'],
    [formatCount(t.reached), 'members reached'],
    [formatCount(t.engagements), 'engagements'],
    [formatCount(t.newFollowers), `new followers, ${formatCount(t.followers)} in all`],
  ];
  return (
    <dl className="challenge-stats">
      {stats.map(([value, label]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The plot's margins in CSS pixels; the width is measured, so text is never scaled down. */
const CHART = { height: 300, top: 28, right: 8, bottom: 36, left: 48 };
const TICK_STEP = 50_000;

/** The element's width in CSS pixels, kept current. */
function useWidth(fallback: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

/**
 * Impressions per post, one column per challenge day. The three biggest carry
 * their value; every column shows its numbers on hover or focus and jumps to
 * its map on click. The same numbers sit in a table below for screen readers.
 */
export function ChallengeChart() {
  const [active, setActive] = useState<number | null>(null);
  const { ref, width } = useWidth(720);
  const CHART_W = Math.max(280, width);
  const plotW = CHART_W - CHART.left - CHART.right;
  const plotH = CHART.height - CHART.top - CHART.bottom;
  const max = Math.max(...countedDays.map((d) => d.impressions));
  const top = Math.ceil(max / TICK_STEP) * TICK_STEP;
  const ticks = Array.from({ length: top / TICK_STEP + 1 }, (_, i) => i * TICK_STEP);
  const slot = plotW / 30;
  const barW = Math.min(16, slot - 4);
  const y = (value: number) => CHART.top + plotH - (value / top) * plotH;
  const x = (day: number) => CHART.left + (day - 1) * slot + slot / 2;
  const leaders = [...countedDays].sort((a, b) => b.impressions - a.impressions).slice(0, 3).map((d) => d.day);
  const shown = countedDays.find((entry) => entry.day === active) ?? null;
  const elsewhere = challengeDays.filter((entry) => entry.postedBy);

  return (
    <figure className="challenge-chart">
      <div ref={ref} className="challenge-chart__plot" onMouseLeave={() => setActive(null)}>
        <svg width={CHART_W} height={CHART.height} viewBox={`0 0 ${CHART_W} ${CHART.height}`} role="img" aria-labelledby="challenge-chart-caption">
          {ticks.map((tick) => (
            <g key={tick} className="challenge-chart__tick">
              <line x1={CHART.left} x2={CHART_W - CHART.right} y1={y(tick)} y2={y(tick)} />
              <text x={CHART.left - 8} y={y(tick)} dy="0.35em" textAnchor="end">
                {formatCompact(tick)}
              </text>
            </g>
          ))}
          {[1, 5, 10, 15, 20, 25, 30].map((day) => (
            <text key={day} className="challenge-chart__day" x={x(day)} y={CHART.height - 8} textAnchor="middle">
              {day}
            </text>
          ))}
          {countedDays.map((entry) => {
            const h = Math.max(2, CHART.top + plotH - y(entry.impressions));
            const bx = x(entry.day) - barW / 2;
            const by = CHART.top + plotH - h;
            const r = Math.min(4, barW / 2, h);
            return (
              <a
                key={entry.day}
                href={`#day-${entry.day}`}
                className={active === entry.day ? 'challenge-chart__bar is-active' : 'challenge-chart__bar'}
                aria-label={`Day ${entry.day}, ${entry.title}: ${formatCount(entry.impressions)} impressions`}
                onMouseEnter={() => setActive(entry.day)}
                onFocus={() => setActive(entry.day)}
                onBlur={() => setActive(null)}
              >
                {/* The hit area is the whole column, not just the bar. */}
                <rect x={x(entry.day) - slot / 2} y={CHART.top} width={slot} height={plotH} fill="transparent" />
                <path
                  d={`M${bx},${by + h} V${by + r} Q${bx},${by} ${bx + r},${by} H${bx + barW - r} Q${bx + barW},${by} ${bx + barW},${by + r} V${by + h} Z`}
                />
                {leaders.includes(entry.day) && (
                  <text className="challenge-chart__label" x={x(entry.day)} y={by - 8} textAnchor="middle">
                    {formatCompact(entry.impressions)}
                  </text>
                )}
              </a>
            );
          })}
        </svg>
        {shown && (
          <div
            className="challenge-chart__tip"
            style={{ left: `${x(shown.day)}px` }}
            data-side={shown.day > 20 ? 'left' : 'right'}
            aria-hidden="true"
          >
            <strong>
              Day {shown.day}. {shown.title}
            </strong>
            <span>
              {formatCount(shown.impressions)} impressions, {formatCount(shown.engagements)} engagements
            </span>
          </div>
        )}
      </div>
      <figcaption id="challenge-chart-caption">
        Impressions per post on LinkedIn, counted on {formatDayMonth(challengeTotals.to)}, by challenge day.
        {elsewhere.map((entry) => ` Day ${entry.day} went out on ${entry.postedBy}'s profile, so it has no column.`)}
      </figcaption>
      <details className="challenge-chart__table">
        <summary>Show the numbers as a table</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Map</th>
              <th scope="col">Impressions</th>
              <th scope="col">Engagements</th>
            </tr>
          </thead>
          <tbody>
            {countedDays.map((entry) => (
              <tr key={entry.day}>
                <td>{entry.day}</td>
                <td>{entry.title}</td>
                <td>{formatCount(entry.impressions)}</td>
                <td>{formatCount(entry.engagements)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
