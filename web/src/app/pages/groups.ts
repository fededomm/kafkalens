import { Component, computed, effect, inject, input, resource, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api, GroupRow } from '../api';
import { NumPipe, SegsPipe, stateClass } from '../fmt';
import { Icon } from '../icon';
import { SAMPLE_MS, Samples, Spark } from '../spark';

@Component({
  selector: 'app-groups',
  imports: [FormsModule, RouterLink, NumPipe, SegsPipe, Icon, Spark],
  template: `
<div class="page">
  <header class="page-head">
    <div>
      <h1>Consumer groups</h1>
      <p class="sub">{{ visible().length | num }} groups · total lag <b class="fig" [class.chg-up]="(lagTrend().change ?? 0) > 0">{{ totalLag() | num }}</b>@if (lagTrend().change) { <span [class.chg-up]="lagTrend().change! > 0" [class.chg-down]="lagTrend().change! < 0"> ({{ signed(lagTrend().change) }})</span> }</p>
    </div>
    <div class="row">
      <label class="check"><input type="checkbox" [(ngModel)]="auto" /> Auto-refresh 5s</label>
      <button class="btn" (click)="res.reload()" [disabled]="res.isLoading()" aria-label="Refresh">
        @if (res.isLoading()) { <span class="spin"></span> } @else { <app-icon name="refresh" /> }
      </button>
    </div>
  </header>

  <section class="card">
    <div class="card-head">
      <div class="search grow">
        <app-icon name="search" />
        <input class="input" placeholder="Filter by group or topic…" [(ngModel)]="q" aria-label="Filter groups" />
      </div>
      <div class="seg" role="group" aria-label="State filter">
        @for (s of states; track s) {
          <button type="button" [class.on]="state() === s" (click)="state.set(s)">{{ s }}</button>
        }
      </div>
    </div>
    @if (res.error(); as e) { <div class="alert err m"><app-icon name="alert" /> {{ e.message }}</div> }
    <p class="sample-note">Change and trend of the lag: read every 30 s since this page opened (every 5 s with auto-refresh) · red growing, green shrinking</p>
    <div class="table-wrap">
      <table class="t">
        <thead><tr><th>Group</th><th>State</th><th class="num">Members</th><th>Topics</th><th class="num">Lag</th><th class="num" title="Change of the lag since the previous read: red when it grows, green when it shrinks">Change</th><th class="trend" title="Lag since this page was opened">Trend</th><th class="num coord">Coordinator</th></tr></thead>
        <tbody>
          @for (g of visible(); track g.group) {
            <tr class="clickable" [class.bad]="!!g.error" (click)="open(g)">
              <td class="name"><a [routerLink]="['/c', id(), 'groups', g.group]" (click)="$event.stopPropagation()">@for (s of g.group | segs; track $index) {{{ s }}<wbr />}</a></td>
              <td>@if (g.error) { <span class="badge err" [title]="g.error">Error</span> } @else { <span class="badge {{ cls(g.state) }}"><span class="dot"></span>{{ g.state || 'Unknown' }}</span> }</td>
              <td class="num">{{ g.members }}</td>
              <td><div class="chips stack">
                @for (t of g.topics.slice(0, 3); track t) { <span class="badge mono topic-chip" [title]="t">{{ t }}</span> }
                @if (g.topics.length > 3) { <span class="dim">+{{ g.topics.length - 3 }}</span> }
              </div></td>
              <td class="num" [class.dim]="g.lag === 0" [class.lag-on]="g.lag > 0" [class.lag-hot]="g.lag > 1000">{{ g.lag | num }}</td>
              @let tr = trend(g.group);
              <td class="num" [class.chg-up]="(tr.change ?? 0) > 0" [class.chg-down]="(tr.change ?? 0) < 0" [class.chg-flat]="!tr.change">{{ signed(tr.change) }}</td>
              <td class="trend"><app-spark [values]="tr.values" [class.err]="(tr.change ?? 0) > 0" /></td>
              <td class="num mono dim coord">{{ g.coordinator }}</td>
            </tr>
          } @empty {
            @if (res.isLoading() && !res.hasValue()) {
              @for (i of [1, 2, 3, 4]; track i) { <tr><td colspan="8"><div class="skeleton"></div></td></tr> }
            } @else {
              <tr><td colspan="8"><div class="empty"><app-icon name="groups" /><strong>No consumer groups</strong><span>Groups appear once a consumer commits offsets.</span></div></td></tr>
            }
          }
        </tbody>
      </table>
    </div>
  </section>
</div>
`,
  styles: `
.grow { flex: 1; max-width: 420px; }
.fig { color: var(--text); font-weight: 600; font-variant-numeric: tabular-nums; }
.sample-note { margin: 0; padding: 8px 16px; font-size: 12px; color: var(--text-2); border-bottom: 1px solid var(--border-faint); }
@media (max-width: 1240px) { .coord { display: none; } .trend { --spark-w: 56px; } }
/* long topic names must not widen the table: cut them, full name on hover */
.chips.stack { flex-direction: column; align-items: flex-start; } /* one chip per line: keeps the column's width to one chip */
.topic-chip { display: inline-block; max-width: min(36ch, 20vw); overflow: hidden; text-overflow: ellipsis; line-height: 18px; }
`,
})
export class GroupsPage {
  readonly id = input.required<string>();
  private readonly api = inject(Api);
  private readonly router = inject(Router);

  protected readonly states = ['All', 'Stable', 'Empty', 'Rebalancing'];
  protected readonly res = resource({ params: () => this.id(), loader: ({ params }) => this.api.get<GroupRow[]>(`/c/${params}/groups`) });
  protected readonly q = signal('');
  protected readonly state = signal('All');
  protected readonly auto = signal(false);

  protected readonly visible = computed(() => {
    const q = this.q().toLowerCase();
    const st = this.state();
    return (this.res.hasValue() ? this.res.value() : []).filter(
      (g) =>
        (st === 'All' || (st === 'Rebalancing' ? g.state.includes('Rebalanc') : g.state === st)) &&
        (!q || g.group.toLowerCase().includes(q) || g.topics.some((t) => t.toLowerCase().includes(q))),
    );
  });
  protected readonly totalLag = computed(() => this.visible().reduce((s, g) => s + Math.max(g.lag, 0), 0));

  protected cls = stateClass;

  private readonly samples = inject(Samples);
  private readonly sampled = signal(0);

  constructor() {
    effect((onCleanup) => {
      // auto-refresh every 5 s; otherwise a quiet read every 30 s keeps the change and trend columns fed
      const ms = this.auto() ? 5000 : SAMPLE_MS;
      const t = setInterval(() => document.visibilityState === 'visible' && !this.res.isLoading() && this.res.reload(), ms);
      onCleanup(() => clearInterval(t));
    });
    effect(() => {
      const gs = this.res.hasValue() ? this.res.value() : null;
      if (!gs) return;
      untracked(() => {
        for (const g of gs) if (!g.error) this.samples.record(`${this.id()}/group/${g.group}`, Math.max(g.lag, 0));
        this.samples.record(`${this.id()}/groups-total`, gs.reduce((s, g) => s + Math.max(g.lag, 0), 0));
        this.sampled.update((n) => n + 1);
      });
    });
  }

  protected readonly lagTrend = computed(() => (this.sampled(), this.samples.stats(`${this.id()}/groups-total`)));
  protected trend(group: string) {
    this.sampled();
    return this.samples.stats(`${this.id()}/group/${group}`);
  }
  protected signed(n: number | null) { return n === null ? '—' : n === 0 ? '0' : (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString(); }

  open(g: GroupRow) { this.router.navigate(['/c', this.id(), 'groups', g.group]); }
}
