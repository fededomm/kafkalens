import { Component, computed, effect, ElementRef, inject, input, resource, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api, Confirm, GroupDetail, Toasts } from '../api';
import { NumPipe, stateClass } from '../fmt';
import { DateTime } from '../datetime';
import { Icon } from '../icon';
import { Samples, Spark } from '../spark';

@Component({
  selector: 'app-group',
  imports: [FormsModule, RouterLink, NumPipe, Icon, DateTime, Spark],
  template: `
<div class="page">
  <header class="page-head">
    <div class="page-title">
      <nav class="crumbs dim"><a [routerLink]="['/c', id(), 'groups']">Consumer groups</a> <app-icon name="chevron-right" /></nav>
      <h1 class="mono">{{ group() }}</h1>
      @if (d(); as g) {
        <div class="row wrap">
          <span class="badge {{ cls(g.state) }}"><span class="dot"></span>{{ g.state }}</span>
          <span class="badge">{{ g.members.length }} members</span>
          @if (g.protocol) { <span class="badge">{{ g.protocol }}</span> }
          <span class="badge">coordinator {{ g.coordinator }}</span>
        </div>
      }
    </div>
    <div class="row">
      <label class="check"><input type="checkbox" [(ngModel)]="auto" /> Auto-refresh</label>
      <button class="btn" (click)="res.reload()" aria-label="Refresh"><app-icon name="refresh" /></button>
      <button class="btn" (click)="openReset()" [disabled]="readOnly() || !d()?.partitions?.length"><app-icon name="rewind" /> Reset offsets</button>
      <button class="btn danger icon" (click)="remove()" [disabled]="readOnly()" aria-label="Delete group" title="Delete group"><app-icon name="trash" /></button>
    </div>
  </header>

  @if (res.error(); as e) { <div class="alert err"><app-icon name="alert" /> {{ e.message }}</div> }

  <div class="grid-stats">
    <div class="card stat"><span class="label">Total lag</span>
      <span class="lag-line"><span class="value" [class.err]="(d()?.lag ?? 0) > 0" [class.ok]="d()?.lag === 0">{{ d()?.lag | num }}</span>
        @if (lagTrend().change) { <span class="chg" [class.chg-up]="lagTrend().change! > 0" [class.chg-down]="lagTrend().change! < 0">{{ signed(lagTrend().change) }}</span> }
        <app-spark [values]="lagTrend().values" [class.err]="(lagTrend().change ?? 0) > 0" title="Lag since this page was opened" />
      </span></div>
    <div class="card stat"><span class="label">Topics</span><span class="value">{{ byTopic().length }}</span></div>
    <div class="card stat"><span class="label">Partitions</span><span class="value">{{ d()?.partitions?.length ?? '—' }}</span></div>
    <div class="card stat"><span class="label">Members</span><span class="value">{{ d()?.members?.length ?? '—' }}</span></div>
  </div>

  @for (t of byTopic(); track t.topic) {
    <section class="card">
      <div class="card-head">
        <h2><a class="mono" [routerLink]="['/c', id(), 'topics', t.topic]">{{ t.topic }}</a></h2>
        <span class="muted">lag <b [class.lag-on]="t.lag > 0" [class.lag-hot]="t.lag > 1000">{{ t.lag | num }}</b></span>
      </div>
      <div class="table-wrap">
        <table class="t">
          <thead><tr><th class="part">Partition</th><th class="num">Committed</th><th class="num">End offset</th><th class="num">Lag</th><th>Progress</th><th>Consumer</th></tr></thead>
          <tbody>
            @for (p of t.parts; track p.partition) {
              <tr>
                <td class="mono part">{{ p.partition }}</td>
                <td class="num mono">{{ p.committed | num }}</td>
                <td class="num mono">{{ p.end | num }}</td>
                <td class="num" [class.dim]="p.lag === 0" [class.lag-on]="p.lag > 0" [class.lag-hot]="p.lag > 1000">{{ p.lag | num }}</td>
                <td><div class="bar" [class.err]="p.lag > 0" [title]="p.lag > 0 ? p.lag + ' behind' : 'caught up'"><i [style.width.%]="p.end > 0 && p.committed >= 0 ? (p.committed / p.end) * 100 : 100"></i></div></td>
                <td class="mono dim">{{ p.member ?? '—' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  }

  <section class="card">
    <div class="card-head"><h2>Members</h2></div>
    <div class="table-wrap">
      <table class="t">
        <thead><tr><th>Client ID</th><th>Host</th><th>Member ID</th><th>Assigned partitions</th></tr></thead>
        <tbody>
          @for (m of d()?.members ?? []; track m.id) {
            <tr>
              <td class="mono">{{ m.clientId }}</td>
              <td class="mono dim">{{ m.host }}</td>
              <td class="mono dim trunc member">{{ m.instanceId ?? m.id }}</td>
              <td class="chips">@for (a of m.assigned; track a) { <span class="badge mono">{{ a }}</span> }</td>
            </tr>
          } @empty {
            <tr><td colspan="4"><div class="empty"><app-icon name="groups" /><span>No active members — the group is idle, so offsets can be reset.</span></div></td></tr>
          }
        </tbody>
      </table>
    </div>
  </section>
</div>

<dialog #resetDlg class="dlg wide">
  <form #rf="ngForm" (ngSubmit)="reset()">
    <div class="dlg-head">
      <div><h2>Reset offsets</h2><p>Moves where <b class="mono">{{ group() }}</b> resumes reading. Consumers pick up the new position when they restart.</p></div>
      <button type="button" class="btn ghost icon sm" (click)="resetDlg.close()" aria-label="Close"><app-icon name="x" /></button>
    </div>
    <div class="dlg-body">
      @if (connected(); as n) {
        <div class="alert warn"><app-icon name="alert" /> {{ n === 1 ? '1 consumer is' : n + ' consumers are' }} still connected. Stop {{ n === 1 ? 'it' : 'them' }} to reset; the preview shows what would change.</div>
      }
      <div class="form-grid">
        <label class="field full"><span>Topic</span>
          <select class="input mono" name="topic" [(ngModel)]="rs.topic" (ngModelChange)="rs.partition = null; schedulePreview()">
            @for (t of byTopic(); track t.topic) { <option [value]="t.topic">{{ t.topic }}</option> }
          </select>
        </label>
        <label class="field"><span>Partition</span>
          <select class="input" name="part" [(ngModel)]="rs.partition" (ngModelChange)="schedulePreview()">
            <option [ngValue]="null">All partitions</option>
            @for (p of partsOf(rs.topic); track p) { <option [ngValue]="p">Partition {{ p }}</option> }
          </select>
        </label>
        <div class="field"><span>Move to</span>
          <div class="seg">
            @for (o of targets; track o.v) {
              <button type="button" [attr.aria-pressed]="rs.to === o.v" [class.on]="rs.to === o.v" (click)="rs.to = o.v; schedulePreview()">{{ o.l }}</button>
            }
          </div>
        </div>
        @if (rs.to === 'offset') {
          <label class="field full"><span>Offset</span><input class="input mono" type="number" min="0" required name="off" [(ngModel)]="rs.offset" (ngModelChange)="schedulePreview()" />
            <small class="dim">Clamped to each partition's first and last offset.</small></label>
        }
        @if (rs.to === 'timestamp') {
          <div class="field full"><span>Date & time</span><app-datetime name="ts" label="Date & time" [(ngModel)]="rs.time" (ngModelChange)="schedulePreview()" />
            <small class="dim">Each partition moves to its first message at or after this time.</small></div>
        }
      </div>

      <div class="preview" aria-live="polite">
        <div class="preview-head"><h3>Preview</h3>
          @if (preview()) { <span class="dim small">lag after reset <b class="lag-after" [class.lag-hot]="lagAfter() > 1000">{{ lagAfter() | num }}</b></span> }
        </div>
        @if (previewErr(); as e) {
          <div class="alert err"><app-icon name="alert" /> {{ e }}</div>
        } @else if (preview(); as pv) {
          <div class="table-wrap preview-table">
            <table class="t">
              <thead><tr><th>Partition</th><th class="num">Committed now</th><th class="num">After reset</th><th class="num">Lag after</th></tr></thead>
              <tbody>
                @for (r of pv; track r.partition) {
                  <tr>
                    <td class="mono">{{ r.partition }}</td>
                    <td class="num mono dim">{{ r.committed | num }}</td>
                    <td class="num mono" [class.moved]="r.to !== r.committed">{{ r.to | num }}</td>
                    <td class="num" [class.dim]="r.end - r.to === 0" [class.lag-on]="r.end - r.to > 0">{{ r.end - r.to | num }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <p class="dim small">{{ previewHint() }}</p>
        }
      </div>
    </div>
    <div class="dlg-foot">
      <button type="button" class="btn ghost" (click)="resetDlg.close()">Cancel</button>
      <button class="btn danger solid" [disabled]="busy() || !preview() || (rs.to === 'offset' && rf.invalid) || (rs.to === 'timestamp' && !rs.time) || connected() > 0">
        @if (busy()) { <span class="spin"></span> } {{ resetLabel() }}
      </button>
    </div>
  </form>
</dialog>
`,
  styles: `
.part { width: 90px; }
.bar { max-width: 200px; }
.member { max-width: 260px; }
.lag-line { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.lag-line app-spark { align-self: center; }
.chg { font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
.preview { display: grid; gap: 8px; }
.preview-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.preview-table { max-height: 240px; border: 1px solid var(--border); border-radius: var(--radius-sm); }
.preview-table .t th { background: var(--surface-2); }
.moved { color: var(--text); font-weight: 600; }
.lag-after { color: var(--text); }
.field small { font-size: 12px; }
`,
})
export class GroupPage {
  readonly id = input.required<string>();
  readonly group = input.required<string>();
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);
  private readonly confirm = inject(Confirm);
  private readonly router = inject(Router);
  private readonly resetDlg = viewChild.required<ElementRef<HTMLDialogElement>>('resetDlg');

  protected readonly res = resource({
    params: () => ({ id: this.id(), group: this.group() }),
    loader: ({ params }) => this.api.get<GroupDetail>(`/c/${params.id}/groups/${Api.seg(params.group)}`),
  });
  protected readonly d = computed(() => (this.res.hasValue() ? this.res.value() : null));
  protected readonly busy = signal(false);
  protected readonly auto = signal(false);
  protected readonly readOnly = computed(() => this.api.clusters().find((c) => c.id === this.id())?.readOnly ?? false);

  protected readonly byTopic = computed(() => {
    const m = new Map<string, { topic: string; lag: number; parts: GroupDetail['partitions'] }>();
    for (const p of this.d()?.partitions ?? []) {
      const t = m.get(p.topic) ?? { topic: p.topic, lag: 0, parts: [] };
      t.lag += Math.max(p.lag, 0);
      t.parts.push(p);
      m.set(p.topic, t);
    }
    return [...m.values()];
  });

  protected readonly targets = [
    { v: 'earliest', l: 'Earliest' }, { v: 'latest', l: 'Latest' }, { v: 'timestamp', l: 'Time' }, { v: 'offset', l: 'Offset' },
  ];
  protected rs = { topic: '', partition: null as number | null, to: 'earliest', offset: 0, time: '' };
  protected readonly connected = computed(() => this.d()?.members?.length ?? 0);
  /** What a reset with the current choices would commit, from the server's dry run; null while unknown. */
  protected readonly preview = signal<{ partition: number; committed: number; end: number; to: number }[] | null>(null);
  protected readonly previewErr = signal('');
  protected readonly lagAfter = computed(() => (this.preview() ?? []).reduce((s, r) => s + Math.max(r.end - r.to, 0), 0));
  private previewSeq = 0;
  private previewTimer?: ReturnType<typeof setTimeout>;
  protected cls = stateClass;

  private readonly samples = inject(Samples);
  private readonly sampled = signal(0);
  protected readonly lagTrend = computed(() => (this.sampled(), this.samples.stats(`${this.id()}/group/${this.group()}`)));
  protected signed(n: number | null) { return n === null ? '—' : n === 0 ? '0' : (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString(); }

  constructor() {
    // same key as the groups list, so the trend carries over when drilling in
    effect(() => {
      const g = this.d();
      if (!g) return;
      untracked(() => { this.samples.record(`${this.id()}/group/${this.group()}`, Math.max(g.lag, 0)); this.sampled.update((n) => n + 1); });
    });
    effect((onCleanup) => {
      if (!this.auto()) return;
      const t = setInterval(() => this.res.reload(), 3000);
      onCleanup(() => clearInterval(t));
    });
  }

  partsOf(topic: string) {
    return this.byTopic().find((t) => t.topic === topic)?.parts.map((p) => p.partition) ?? [];
  }

  openReset() {
    this.rs = { topic: this.byTopic()[0]?.topic ?? '', partition: null, to: 'earliest', offset: 0, time: '' };
    this.resetDlg().nativeElement.showModal();
    this.schedulePreview();
  }

  private resetBody(dryRun: boolean) {
    return {
      topic: this.rs.topic, to: this.rs.to, partition: this.rs.partition, offset: this.rs.offset,
      timestamp: this.rs.time ? new Date(this.rs.time).getTime() : 0, dryRun,
    };
  }

  /** Debounced: runs after ngModel has written the new value, and once per burst of typing. */
  schedulePreview() {
    this.preview.set(null);
    this.previewErr.set('');
    clearTimeout(this.previewTimer);
    this.previewTimer = setTimeout(() => this.loadPreview(), 150);
  }

  private async loadPreview() {
    const seq = ++this.previewSeq;
    if (!this.rs.topic || (this.rs.to === 'offset' && !(this.rs.offset >= 0)) || (this.rs.to === 'timestamp' && !this.rs.time)) return;
    const parts = this.byTopic().find((t) => t.topic === this.rs.topic)?.parts ?? [];
    try {
      const r = await this.api.post<{ partition: number; offset: number }[]>(`/c/${this.id()}/groups/${Api.seg(this.group())}/reset`, this.resetBody(true));
      if (seq !== this.previewSeq) return; // a newer choice is in flight
      this.preview.set(r.map((o) => {
        const p = parts.find((x) => x.partition === o.partition);
        return { partition: o.partition, committed: p?.committed ?? -1, end: p?.end ?? -1, to: o.offset };
      }));
    } catch (e) {
      if (seq === this.previewSeq) this.previewErr.set(e instanceof Error ? e.message : String(e));
    }
  }

  protected previewHint() {
    if (this.rs.to === 'offset' && !(this.rs.offset >= 0)) return 'Enter an offset to see the new positions.';
    if (this.rs.to === 'timestamp' && !this.rs.time) return 'Pick a date and time to see the new positions.';
    return 'Computing the new positions…';
  }

  private where() {
    return this.rs.to === 'offset' ? `offset ${this.rs.offset}` : this.rs.to === 'timestamp' ? 'the chosen time' : this.rs.to;
  }

  protected resetLabel() {
    const n = this.preview()?.length ?? (this.rs.partition === null ? this.partsOf(this.rs.topic).length : 1);
    return `Reset ${n === 1 ? '1 partition' : n + ' partitions'} to ${this.where()}`;
  }

  reset() {
    const n = this.preview()?.length ?? 0;
    const lag = this.lagAfter();
    return this.toasts.guard(async () => {
      await this.api.post(`/c/${this.id()}/groups/${Api.seg(this.group())}/reset`, this.resetBody(false));
      this.resetDlg().nativeElement.close();
      this.toasts.ok(`${this.rs.topic}: ${n === 1 ? '1 partition' : n + ' partitions'} moved to ${this.where()}, lag ${lag.toLocaleString()}`);
      this.res.reload();
    }, this.busy);
  }

  async remove() {
    const text = `This deletes the group and its committed offsets. A consumer that joins with this group ID again starts from its auto.offset.reset position.`;
    if (!(await this.confirm.ask('Delete consumer group', text, 'Delete group', this.group()))) return;
    await this.toasts.guard(async () => {
      await this.api.del(`/c/${this.id()}/groups/${Api.seg(this.group())}`);
      this.toasts.ok(`Deleted consumer group ${this.group()}`);
      this.router.navigate(['/c', this.id(), 'groups']);
    });
  }
}
