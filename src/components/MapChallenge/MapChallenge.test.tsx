import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { challengeDays, challengeTotals, countedDays, formatCompact } from '../../data/map-challenge-2026';
import { ChallengeChart, ChallengeDay, ChallengeIndex, ChallengeStats } from './MapChallenge';

const publicFile = (url: string) => join('public', url);

it('has every day of the challenge once, in order', () => {
  expect(challengeDays.map((d) => d.day)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
});

it('points at media, posters and thumbnails that exist', () => {
  for (const entry of challengeDays) {
    expect(existsSync(publicFile(entry.media.src)), entry.media.src).toBe(true);
    expect(existsSync(publicFile(entry.thumb)), entry.thumb).toBe(true);
    if (entry.media.kind === 'video') expect(existsSync(publicFile(entry.media.poster)), entry.media.poster).toBe(true);
    if (entry.media.kind === 'image' && entry.media.srcSet) {
      for (const part of entry.media.srcSet.split(', ')) {
        const url = part.split(' ')[0] ?? '';
        expect(existsSync(publicFile(url)), url).toBe(true);
      }
    }
    expect(entry.media.alt.length).toBeGreaterThan(20);
  }
});

it('renders a day with its anchor, theme, numbers and the post text', () => {
  const view = render(
    <ChallengeDay day={4}>
      <p>Five species of birds.</p>
    </ChallengeDay>,
  );
  const heading = view.getByRole('heading', { level: 3 });
  expect(heading.id).toBe('day-4');
  expect(heading.textContent).toBe('Day 4. Bird Migration across Europe and Africa');
  expect(view.container.textContent).toContain('Clusters');
  expect(view.container.textContent).toContain('195,230 impressions');
  expect(view.getByText('Five species of birds.')).toBeTruthy();
  expect(view.getByRole('link', { name: /linkedin post/i }).getAttribute('href')).toContain('linkedin.com');
});

it('mutes a silent video but not one made to be heard', () => {
  const silent = render(<ChallengeDay day={4} />).container.querySelector('video');
  const loud = render(<ChallengeDay day={11} />).container.querySelector('video');
  expect(silent?.muted).toBe(true);
  expect(loud?.muted).toBe(false);
});

it('links every thumbnail and every chart column to its day', () => {
  const index = render(<ChallengeIndex />);
  expect(index.getAllByRole('link')).toHaveLength(challengeDays.length);
  const chart = render(<ChallengeChart />);
  const bars = chart.container.querySelectorAll('a.challenge-chart__bar');
  expect(bars).toHaveLength(countedDays.length);
  expect(bars[0]?.getAttribute('href')).toBe('#day-1');
  expect(chart.container.querySelectorAll('tbody tr')).toHaveLength(countedDays.length);
});

it("credits a post made on someone else's profile and leaves it out of the chart", () => {
  const day = render(<ChallengeDay day={14} />);
  expect(day.container.textContent).toContain('Posted by Maxime Blondeau');
  expect(day.container.textContent).not.toContain('impressions');
  expect(day.container.textContent).not.toContain('Tools');
  const chart = render(<ChallengeChart />);
  expect(chart.container.querySelector('a[href="#day-14"]')).toBeNull();
  expect(chart.container.querySelector('figcaption')?.textContent).toContain("Day 14 went out on Maxime Blondeau's profile");
});

it('labels only the three biggest columns', () => {
  const chart = render(<ChallengeChart />);
  const labels = [...chart.container.querySelectorAll('.challenge-chart__label')].map((el) => el.textContent);
  expect(labels).toEqual(['195K', '136K', '155K']);
});

it('shows the month totals', () => {
  const view = render(<ChallengeStats />);
  expect(view.container.textContent).toContain('1,046,056');
  expect(view.container.textContent).toContain(`${challengeTotals.followers.toLocaleString('en-GB')} in all`);
});

it('compacts numbers the way the axis reads them', () => {
  expect(formatCompact(195230)).toBe('195K');
  expect(formatCompact(9240)).toBe('9.2K');
  expect(formatCompact(50000)).toBe('50K');
  expect(formatCompact(0)).toBe('0');
});
