import { Component, computed, Injectable, input } from '@angular/core';

/** How often list pages re-read their counts to feed the change and trend columns. */
export const SAMPLE_MS = 30_000;
const WINDOW_MS = 10 * 60_000;

type Point = { t: number; v: number };

/**
 * Numbers sampled over time in this browser session (message counts, lag). The backend keeps no
 * history, so a trend starts when a page is first opened and is labelled that way in the UI.
 */
@Injectable({ providedIn: 'root' })
export class Samples {
  private readonly data = new Map<string, Point[]>();

  record(key: string, v: number, t = Date.now()) {
    const s = this.data.get(key) ?? [];
    // two reads close together (a manual refresh right after an automatic one) count as one sample
    if (s.length && t - s[s.length - 1].t < 2000) s[s.length - 1] = { t, v };
    else s.push({ t, v });
    while (s.length > 2 && t - s[0].t > WINDOW_MS) s.shift();
    this.data.set(key, s);
  }

  /** Change since the previous sample, net change per minute over the window, and the values to draw. */
  stats(key: string): { change: number | null; perMin: number | null; values: number[] } {
    const s = this.data.get(key) ?? [];
    if (s.length < 2) return { change: null, perMin: null, values: s.map((p) => p.v) };
    const first = s[0], last = s[s.length - 1];
    const mins = (last.t - first.t) / 60_000;
    return { change: last.v - s[s.length - 2].v, perMin: mins > 0 ? (last.v - first.v) / mins : null, values: s.map((p) => p.v) };
  }
}

/** A small trend line; ink by default, red with class "err". Draws nothing until there are two points. */
@Component({
  selector: 'app-spark',
  template: `@if (points(); as p) {
    <svg viewBox="0 0 96 20" preserveAspectRatio="none" aria-hidden="true"><polyline [attr.points]="p" [class.flat]="flat()" /></svg>
  } @else { <span class="wait">collecting…</span> }`,
  styles: `
:host { display: inline-flex; vertical-align: middle; }
svg { width: var(--spark-w, 96px); height: 20px; }
/* an unchanged series is drawn pale, so the lines that moved stand out */
polyline.flat { stroke: var(--border-strong); }
polyline { fill: none; stroke: var(--text-2); stroke-width: 1.4; stroke-linejoin: round; vector-effect: non-scaling-stroke; }

:host(.err) polyline { stroke: var(--err); } /* after .flat: an unhealthy series stays red even when it does not move */
.wait { font-size: 11.5px; color: var(--text-3); }
`,
})
export class Spark {
  readonly values = input<number[]>([]);
  protected readonly flat = computed(() => { const v = this.values(); return v.every((x) => x === v[0]); });
  protected readonly points = computed(() => {
    const v = this.values();
    if (v.length < 2) return null;
    const lo = Math.min(...v), hi = Math.max(...v), span = hi - lo || 1;
    // a flat series sits low, like an idle line on a listing
    return v.map((x, i) => `${((i / (v.length - 1)) * 96).toFixed(1)},${hi === lo ? 17 : (18 - ((x - lo) / span) * 16).toFixed(1)}`).join(' ');
  });
}
