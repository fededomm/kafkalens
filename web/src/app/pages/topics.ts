import { Component, computed, effect, ElementRef, inject, input, linkedSignal, resource, signal, untracked, viewChild, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api, Confirm, Favorites, Folders, Toasts, TopicRow } from '../api';
import { NumPipe, SegsPipe } from '../fmt';
import { Icon } from '../icon';
import { CreateTopicDialog } from './create-topic-dialog';
import { SAMPLE_MS, Samples, Spark } from '../spark';

type SortKey = 'name' | 'partitions' | 'replicationFactor' | 'messages';

// rows rendered per step: building thousands of table rows at once costs seconds
const PAGE = 200;

@Component({
  selector: 'app-topics',
  imports: [FormsModule, RouterLink, NumPipe, SegsPipe, Icon, CreateTopicDialog, Spark],
  template: `
<div class="page">
  <header class="page-head">
    <div>
      <h1>Topics</h1>
      <p class="sub figures">
        <span><b>{{ visible().length | num }}</b> of {{ (topics() ?? []).length | num }} topics</span>
        <span><b>{{ totals().partitions | num }}</b> partitions</span>
        <span><b>{{ totals().messages | num: 'compact' }}</b> messages</span>
        <span [class.bad-fig]="totals().unhealthy > 0"><b>{{ totals().unhealthy | num }}</b> unhealthy</span>
      </p>
    </div>
    <div class="row">
      @if (selected().length) {
        <button class="btn danger" (click)="truncate(selected(), selected().length + ' topics')" [disabled]="readOnly() || busy()"
          title="Delete all messages of the checked topics, keep the topics and their configuration">
          <app-icon name="trash" /> Delete messages ({{ selected().length | num }})
        </button>
      }
      <button class="btn" (click)="res.reload()" [disabled]="res.isLoading()" aria-label="Refresh">
        @if (res.isLoading()) { <span class="spin"></span> } @else { <app-icon name="refresh" /> }
      </button>
      <button class="btn primary" (click)="create.open()" [disabled]="readOnly()"><app-icon name="plus" /> Create topic</button>
    </div>
  </header>

  <section class="card">
    <div class="card-head">
      <div class="search grow">
        <app-icon name="search" />
        <input class="input" placeholder="Filter topics…  (regex allowed)" [(ngModel)]="q" aria-label="Filter topics" />
      </div>
      <div class="row toggles">
        <div class="row">
          @if (folderNames().length) {
            <select class="input folder-sel" [(ngModel)]="folder" aria-label="Folder">
              <option value="">All folders</option>
              @for (f of folderNames(); track f) { <option [value]="f">{{ f }}</option> }
            </select>
            @if (folder()) {
              <button class="btn ghost sm" (click)="openEdit()" title="Add or remove topics of this folder"><app-icon name="edit" /> Edit</button>
              <button class="btn ghost sm" (click)="truncate(folderTopics(), folder())" [disabled]="readOnly() || busy() || !folderTopics().length"
                title="Delete all messages of every topic in this folder, keep the topics">Delete messages</button>
              <button class="btn ghost icon sm" (click)="dropFolder()" title="Delete folder" [attr.aria-label]="'Delete folder ' + folder()"><app-icon name="trash" /></button>
            }
          }
          <button class="btn ghost sm" (click)="openPrefixFolder()"><app-icon name="folder" /> New folder</button>
        </div>
        <label class="check"><input type="checkbox" [(ngModel)]="favOnly" /> Favorites only</label>
        <label class="check"><input type="checkbox" [(ngModel)]="showInternal" /> Show internal</label>
      </div>
    </div>

    @if (res.error(); as e) { <div class="alert err m"><app-icon name="alert" /> {{ e.message }}</div> }
    <p class="sample-note">Change, msgs / min and trend: read every 30 s since this page opened · red means behind or broken</p>

    <div class="table-wrap">
      <table class="t">
        <thead>
          <tr>
            <th class="sel"><label class="check"><input type="checkbox" [checked]="allSel()" (change)="mark(sel, selectable(), $any($event.target).checked)"
              [disabled]="readOnly() || !selectable().length" aria-label="Check all topics shown" /></label></th>
            <th class="fav"></th>
            <th class="sortable" [attr.aria-sort]="ariaSort('name')"><button type="button" (click)="sortBy('name')">Name<span class="arrow">{{ arrow('name') }}</span></button></th>
            <th class="sortable num" [attr.aria-sort]="ariaSort('partitions')"><button type="button" (click)="sortBy('partitions')">Partitions<span class="arrow">{{ arrow('partitions') }}</span></button></th>
            <th class="sortable num rf" [attr.aria-sort]="ariaSort('replicationFactor')"><button type="button" (click)="sortBy('replicationFactor')">Replicas<span class="arrow">{{ arrow('replicationFactor') }}</span></button></th>
            <th class="sortable num" [attr.aria-sort]="ariaSort('messages')"><button type="button" (click)="sortBy('messages')">Messages<span class="arrow">{{ arrow('messages') }}</span></button></th>
            <th class="num" title="Change of the message count since the previous read (every 30 s while this page is open)">Change</th>
            <th class="num" title="Net change of the message count per minute since this page was opened (produced minus removed by retention)">Msgs / min</th>
            <th class="trend" title="Message count since this page was opened">Trend</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          @for (t of shown(); track t.name) {
            <tr class="clickable" [class.bad]="!!t.error || t.underReplicated > 0" (click)="open(t)">
              <td class="sel" (click)="$event.stopPropagation()">
                <label class="check"><input type="checkbox" [checked]="sel().has(t.name)" (change)="mark(sel, [t.name])" [disabled]="readOnly() || t.internal"
                  [attr.aria-label]="'Check ' + t.name" /></label>
              </td>
              <td class="fav">
                <button class="btn ghost icon sm star" [class.on]="fav.has(id(), t.name)" (click)="$event.stopPropagation(); fav.toggle(id(), t.name)"
                  [attr.aria-pressed]="fav.has(id(), t.name)" [attr.aria-label]="'Favorite ' + t.name"><app-icon name="star" /></button>
              </td>
              <td class="name">
                <a [routerLink]="[t.name]" (click)="$event.stopPropagation()">@for (s of t.name | segs; track $index) {{{ s }}<wbr />}</a>
                @if (t.internal) { <span class="badge sm-badge">internal</span> }
                <!-- health shows only when something is wrong: colour marks the exception -->
                @if (t.error) { <span class="badge err sm-badge" [title]="t.error">Error</span> }
                @else if (t.underReplicated) { <span class="badge err sm-badge">{{ t.underReplicated }} under-replicated</span> }
              </td>
              <td class="num">{{ t.partitions | num }}</td>
              <td class="num rf">{{ t.replicationFactor | num }}</td>
              <td class="num" [title]="t.messages | num">{{ t.messages | num: 'compact' }}</td>
              @let tr = trend(t.name);
              <td class="num" [class.chg-flat]="!tr.change">{{ signed(tr.change) }}</td>
              <td class="num" [class.chg-flat]="!tr.perMin || !round(tr.perMin)">{{ tr.perMin === null ? '—' : signed(round(tr.perMin)) }}</td>
              <td class="trend"><app-spark [values]="tr.values" [class.err]="!!t.error || t.underReplicated > 0" /></td>
              <td class="acts">
                <button class="btn ghost icon sm row-act" [class.on]="inAnyFolder(t.name)" (click)="$event.stopPropagation(); openFolders(t)"
                  title="Folders" [attr.aria-label]="'Folders of ' + t.name"><app-icon name="folder" /></button>
                <button class="btn ghost icon sm row-act" (click)="$event.stopPropagation(); askDelete(t)" [disabled]="readOnly() || t.internal"
                  [attr.aria-label]="'Delete ' + t.name"><app-icon name="trash" /></button>
              </td>
            </tr>
          } @empty {
            @if (res.isLoading() && !topics()) {
              @for (i of [1, 2, 3, 4, 5]; track i) { <tr><td colspan="10"><div class="skeleton"></div></td></tr> }
            } @else {
              <tr><td colspan="10"><div class="empty"><app-icon name="inbox" /><strong>No topics</strong><span>Nothing matches the current filter.</span></div></td></tr>
            }
          }
          @if (shown().length < visible().length) {
            <tr class="more"><td colspan="10">
              <button class="btn ghost sm" (click)="limit.set(limit() + PAGE * 5)">
                Show more <span class="dim">({{ shown().length | num }} of {{ visible().length | num }})</span>
              </button>
            </td></tr>
          }
        </tbody>
      </table>
    </div>
  </section>
</div>

<app-create-topic-dialog #create [id]="id()" (created)="res.reload()" />

<dialog #folderDlg class="dlg">
  <div class="dlg-head">
    <div><h2>Folders</h2><p>Group <b class="mono">{{ folderTopic() }}</b> with other topics. Saved in this browser.</p></div>
    <button type="button" class="btn ghost icon sm" (click)="folderDlg.close()" aria-label="Close"><app-icon name="x" /></button>
  </div>
  <div class="dlg-body">
    @for (f of folderNames(); track f) {
      @let rule = folders.rule(id(), f, folderTopic());
      <label class="check" [title]="rule ? 'Every topic starting with ' + rule.slice(0, -1) + ' is in this folder' : ''">
        <input type="checkbox" [ngModel]="folders.has(id(), f, folderTopic())" (ngModelChange)="folders.put(id(), f, [folderTopic()], $event)" [disabled]="!!rule" />
        {{ f }} @if (rule) { <span class="mono dim">{{ rule }}</span> }
      </label>
    }
    <form class="row" (ngSubmit)="addFolder()">
      <input class="input grow" name="folder" [(ngModel)]="newFolder" placeholder="New folder" aria-label="New folder name" autocomplete="off" />
      <button class="btn" [disabled]="!newFolder.trim()"><app-icon name="plus" /> Add</button>
    </form>
  </div>
</dialog>

<dialog #editDlg class="dlg edit" (close)="closedEdit()">
  <div class="dlg-head">
    <div><h2>{{ editing() }}</h2><p>Check the topics to keep in this folder. Saved in this browser.</p></div>
    <button type="button" class="btn ghost icon sm" (click)="editDlg.close()" aria-label="Close"><app-icon name="x" /></button>
  </div>
  <div class="dlg-body">
    @for (r of editRules(); track r) {
      <div class="row rule">
        <span>Every topic starting with <b class="mono">{{ r.slice(0, -1) }}</b></span>
        <button type="button" class="btn ghost icon sm" (click)="folders.put(id(), editing(), [r], false)" title="Remove rule" [attr.aria-label]="'Remove rule ' + r"><app-icon name="x" /></button>
      </div>
    }
    <div class="pick-list">
      <input class="input" [(ngModel)]="pickQ" placeholder="Filter…" aria-label="Filter topics" autocomplete="off" />
      @if (editFree().length) {
        <label class="check all"><input type="checkbox" [checked]="editAll()" (change)="folders.put(id(), editing(), editFree(), $any($event.target).checked)" /> Select all ({{ editFree().length | num }})</label>
      }
      @for (t of editMatching().slice(0, PAGE); track t) {
        @let rule = folders.rule(id(), editing(), t);
        <label class="check" [title]="rule ? 'Held by the rule ' + rule : ''">
          <input type="checkbox" [checked]="folders.has(id(), editing(), t)" (change)="folders.put(id(), editing(), [t], $any($event.target).checked)" [disabled]="!!rule" />
          <span class="mono">{{ t }}</span>
        </label>
      } @empty { <span class="hint">No topics match</span> }
      @if (editMatching().length > PAGE) { <span class="hint">First {{ PAGE }} shown, filter to find more</span> }
    </div>
  </div>
</dialog>

<dialog #prefixDlg class="dlg">
  <form (ngSubmit)="createPrefixFolder()" #pf="ngForm">
    <div class="dlg-head">
      <div><h2>New folder</h2><p>Holds every topic starting with the prefix, including topics created later, or just the ones you choose.</p></div>
      <button type="button" class="btn ghost icon sm" (click)="prefixDlg.close()" aria-label="Close"><app-icon name="x" /></button>
    </div>
    <div class="dlg-body">
      <label class="field"><span>Topics starting with</span>
        <input class="input mono" name="prefix" pattern="[a-zA-Z0-9._-]+" [(ngModel)]="prefix" autofocus autocomplete="off" placeholder="orders." />
        <span class="hint">{{ prefixMatches() | num }} topics match now, ignoring case. Choosing topics below saves only those.</span>
      </label>
      <div class="field"><span>Topics</span>
        <details class="pick">
          <summary class="input">{{ chosen().length ? (chosen().length | num) + ' selected' : 'Choose topics…' }} <app-icon name="chevron" class="dim" /></summary>
          <div class="pick-list">
            <input class="input" [(ngModel)]="pickQ" [ngModelOptions]="{ standalone: true }" (keydown.enter)="$event.preventDefault()"
              placeholder="Filter…" aria-label="Filter topics to add" autocomplete="off" />
            @if (matching().length) {
              <label class="check all"><input type="checkbox" [checked]="allPicked()" (change)="mark(picked, matching(), $any($event.target).checked)" /> Select all ({{ matching().length | num }})</label>
            }
            @for (t of pickable(); track t) {
              <label class="check"><input type="checkbox" [checked]="picked().has(t)" (change)="mark(picked, [t])" /> <span class="mono">{{ t }}</span></label>
            } @empty { <span class="hint">No topics match</span> }
            @if (matching().length > PAGE) { <span class="hint">First {{ PAGE }} shown, filter to find more</span> }
          </div>
        </details>
      </div>
      <label class="field"><span>Name</span>
        <input class="input" name="name" [(ngModel)]="prefixName" autocomplete="off" [placeholder]="prefix() || 'orders'" />
        <span class="hint">Defaults to the prefix. An existing name adds to that folder.</span>
      </label>
    </div>
    <div class="dlg-foot">
      <button type="button" class="btn ghost" (click)="prefixDlg.close()">Cancel</button>
      <button class="btn primary" [disabled]="!pf.valid || !(prefix().trim() || (chosen().length && prefixName.trim()))">Create</button>
    </div>
  </form>
</dialog>

`,
  styles: `
.grow { flex: 1; max-width: 420px; }
.figures { display: flex; flex-wrap: wrap; gap: 4px 14px; }
.figures b { color: var(--text); font-weight: 600; font-variant-numeric: tabular-nums; }
.figures .bad-fig, .figures .bad-fig b { color: var(--err); }
.sample-note { margin: 0; padding: 8px 16px; font-size: 12px; color: var(--text-2); border-bottom: 1px solid var(--border-faint); }

/* figures take only their width, so the name column gets all the slack and wraps only when it must */
.t th.num, .t td.num, .t .trend { width: 1%; white-space: nowrap; }
/* narrow windows: replicas give way and the trend line narrows, change and trend stay */
@media (max-width: 1240px) { .rf { display: none; } .trend { --spark-w: 52px; } }
.sm-badge { margin-left: 8px; height: 18px; font-size: 10.5px; }
.acts, .fav, .sel { width: 1%; white-space: nowrap; } /* row actions side by side: stacked they doubled every row's height */
td.fav, .sel { padding-right: 0; }
.more td { text-align: center; padding: 10px; }
.toggles { gap: 18px; }
.folder-sel { width: auto; max-width: 200px; }
tr .row-act.on { opacity: 1; color: var(--accent); }
.pick summary { display: flex; align-items: center; justify-content: space-between; cursor: pointer; list-style: none; }
.pick summary::-webkit-details-marker { display: none; }
.pick-list { margin-top: 6px; padding: 8px; display: grid; gap: 6px; max-height: 240px; overflow: auto; border: 1px solid var(--border); border-radius: var(--radius-sm); }
.pick-list .all { padding-bottom: 6px; border-bottom: 1px solid var(--border); font-weight: 500; }
.rule { justify-content: space-between; }
.edit .pick-list { max-height: 50vh; }
`,
})
export class TopicsPage {
  readonly id = input.required<string>();
  private readonly api = inject(Api);
  protected readonly fav = inject(Favorites);
  protected readonly folders = inject(Folders);
  private readonly toasts = inject(Toasts);
  private readonly confirm = inject(Confirm);
  private readonly router = inject(Router);
  private readonly folderDlg = viewChild.required<ElementRef<HTMLDialogElement>>('folderDlg');
  private readonly prefixDlg = viewChild.required<ElementRef<HTMLDialogElement>>('prefixDlg');
  private readonly editDlg = viewChild.required<ElementRef<HTMLDialogElement>>('editDlg');

  protected readonly res = resource({ params: () => this.id(), loader: ({ params }) => this.api.get<TopicRow[]>(`/c/${params}/topics`) });
  protected readonly topics = computed(() => (this.res.hasValue() ? this.res.value() : null));
  protected readonly q = signal('');
  protected readonly showInternal = signal(false);
  protected readonly favOnly = signal(false);
  protected readonly sort = signal<{ key: SortKey; dir: 1 | -1 }>({ key: 'name', dir: 1 });
  protected readonly folderNames = computed(() => this.folders.names(this.id()));
  // back to all topics when the chosen folder disappears (emptied, deleted, other cluster)
  protected readonly folder = linkedSignal<string[], string>({
    source: this.folderNames,
    computation: (names, prev) => (prev && names.includes(prev.value) ? prev.value : ''),
  });
  protected readonly folderTopic = signal('');
  protected newFolder = '';
  protected readonly prefix = signal('');
  protected prefixName = '';
  protected readonly prefixMatches = computed(() => {
    const p = this.prefix().trim();
    return p ? (this.topics() ?? []).filter((t) => Folders.startsWith(t.name, p)).length : 0;
  });
  protected readonly picked = signal(new Set<string>());
  protected readonly pickQ = signal('');
  // checked topics still under the prefix: editing it after picking drops the ones it no longer covers
  protected readonly chosen = computed(() => [...this.picked()].filter((t) => Folders.startsWith(t, this.prefix().trim())));
  protected readonly matching = computed(() => {
    const p = this.prefix().trim();
    const q = this.pickQ().trim().toLowerCase();
    return (this.topics() ?? [])
      .filter((t) => (this.showInternal() || !t.internal) && Folders.startsWith(t.name, p) && t.name.toLowerCase().includes(q))
      .map((t) => t.name).sort((a, b) => a.localeCompare(b));
  });
  protected readonly pickable = computed(() => this.matching().slice(0, PAGE));
  protected readonly allPicked = computed(() => this.matching().every((t) => this.picked().has(t)));
  // topics checked for bulk deletes; checks outside the filter stay, the confirmation lists them
  protected readonly sel = linkedSignal(() => (this.id(), new Set<string>()));
  // checked topics still listed: a reload or a delete drops the others
  protected readonly selected = computed(() => (this.topics() ?? []).filter((t) => this.sel().has(t.name)));
  protected readonly selectable = computed(() => this.visible().filter((t) => !t.internal).map((t) => t.name));
  protected readonly allSel = computed(() => this.selectable().length > 0 && this.selectable().every((t) => this.sel().has(t)));
  // the whole folder, whatever the search and favorites filters
  protected readonly folderTopics = computed(() => (this.topics() ?? []).filter((t) => !t.internal && this.folders.has(this.id(), this.folder(), t.name)));
  // the folder edited in its dialog: unchecking its last topic drops it from folder()
  protected readonly editing = signal('');
  // its topics when the dialog opened come first, so rows don't jump while checking
  private readonly editFirst = signal(new Set<string>());
  protected readonly editRules = computed(() => this.folders.rules(this.id(), this.editing()));
  protected readonly editMatching = computed(() => {
    const q = this.pickQ().trim().toLowerCase(), first = this.editFirst();
    return (this.topics() ?? [])
      .filter((t) => (this.showInternal() || !t.internal) && t.name.toLowerCase().includes(q)).map((t) => t.name)
      .sort((a, b) => Number(first.has(b)) - Number(first.has(a)) || a.localeCompare(b));
  });
  // topics a prefix rule holds can't be taken out one by one
  protected readonly editFree = computed(() => this.editMatching().filter((t) => !this.folders.rule(this.id(), this.editing(), t)));
  protected readonly editAll = computed(() => this.editFree().length > 0 && this.editFree().every((t) => this.folders.has(this.id(), this.editing(), t)));
  protected readonly busy = signal(false);
  protected readonly readOnly = computed(() => this.api.clusters().find((c) => c.id === this.id())?.readOnly ?? false);

  protected readonly visible = computed(() => {
    const q = this.q().trim();
    let re: RegExp | null = null;
    try { re = q ? new RegExp(q, 'i') : null; } catch { re = null; }
    const { key, dir } = this.sort();
    const favs = this.fav.set(this.id());
    const fav = (t: TopicRow) => favs.has(t.name);
    const folder = this.folder();
    return (this.topics() ?? [])
      .filter((t) => (this.showInternal() || !t.internal) && (!this.favOnly() || fav(t)) && (!folder || this.folders.has(this.id(), folder, t.name)) && (!q || (re ? re.test(t.name) : t.name.includes(q))))
      // favorites stay pinned on top, each group in the chosen order
      .sort((a, b) => Number(fav(b)) - Number(fav(a)) || (a[key] < b[key] ? -dir : a[key] > b[key] ? dir : 0));
  });

  // back to the first page when the filters or the order change, not on a star or folder edit
  protected readonly limit = linkedSignal(() => (this.id(), this.q(), this.folder(), this.favOnly(), this.showInternal(), this.sort(), PAGE));
  protected readonly shown = computed(() => this.visible().slice(0, this.limit()));
  protected readonly PAGE = PAGE;

  private readonly samples = inject(Samples);
  private readonly sampled = signal(0);
  protected readonly totals = computed(() => {
    const ts = (this.topics() ?? []).filter((t) => this.showInternal() || !t.internal);
    return {
      partitions: ts.reduce((s, t) => s + t.partitions, 0),
      messages: ts.reduce((s, t) => s + Math.max(t.messages, 0), 0),
      unhealthy: ts.filter((t) => t.error || t.underReplicated > 0).length,
    };
  });

  constructor() {
    // every read of the list is a sample for the change and trend columns
    effect(() => {
      const ts = this.topics();
      if (!ts) return;
      untracked(() => {
        for (const t of ts) if (t.messages >= 0) this.samples.record(`${this.id()}/topic/${t.name}`, t.messages);
        this.sampled.update((n) => n + 1);
      });
    });
    effect((onCleanup) => {
      this.id();
      const timer = setInterval(() => document.visibilityState === 'visible' && !this.res.isLoading() && this.res.reload(), SAMPLE_MS);
      onCleanup(() => clearInterval(timer));
    });
  }

  protected trend(name: string) {
    this.sampled();
    return this.samples.stats(`${this.id()}/topic/${name}`);
  }
  protected signed(n: number | null) { return n === null ? '—' : n === 0 ? '0' : (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString(); }
  protected round(n: number) { return Math.round(n); }

  sortBy(key: SortKey) {
    this.sort.update((s) => ({ key, dir: s.key === key ? (-s.dir as 1 | -1) : key === 'name' ? 1 : -1 }));
  }
  arrow(key: SortKey) {
    const s = this.sort();
    return s.key === key ? (s.dir === 1 ? '↑' : '↓') : '';
  }
  ariaSort(key: SortKey) {
    const s = this.sort();
    return s.key === key ? (s.dir === 1 ? 'ascending' : 'descending') : null;
  }

  open(t: TopicRow) { this.router.navigate(['/c', this.id(), 'topics', t.name]); }

  inAnyFolder(topic: string) { return this.folderNames().some((f) => this.folders.has(this.id(), f, topic)); }

  openFolders(t: TopicRow) {
    this.folderTopic.set(t.name);
    this.newFolder = '';
    this.folderDlg().nativeElement.showModal();
  }

  addFolder() {
    const name = this.newFolder.trim();
    if (!name) return;
    this.folders.put(this.id(), name, [this.folderTopic()], true);
    this.newFolder = '';
  }

  openPrefixFolder() {
    const q = this.q().trim();
    this.prefix.set(/^[\w.-]+$/.test(q) ? q : ''); // start from the search box when it holds a plain name
    this.prefixName = '';
    this.picked.set(new Set());
    this.pickQ.set('');
    this.prefixDlg().nativeElement.showModal();
  }

  /** Checks (on) or unchecks topics in a set of checked ones, beyond the rows shown; without on, flips each. */
  mark(s: WritableSignal<Set<string>>, topics: string[], on?: boolean) {
    s.update((x) => { const n = new Set(x); for (const t of topics) if (on ?? !n.has(t)) n.add(t); else n.delete(t); return n; });
  }

  createPrefixFolder() {
    const p = this.prefix().trim();
    const name = this.prefixName.trim() || p;
    const chosen = this.chosen();
    if (!name || !(p || chosen.length)) return;
    // the prefix only narrows the list once topics are chosen
    this.folders.put(this.id(), name, chosen.length ? chosen : [p + '*'], true);
    this.folder.set(name);
    this.prefixDlg().nativeElement.close();
  }

  openEdit() {
    this.editing.set(this.folder());
    this.editFirst.set(new Set(this.folderTopics().map((t) => t.name)));
    this.pickQ.set('');
    this.editDlg().nativeElement.showModal();
  }

  // back in the selector when the folder was emptied and filled again
  closedEdit() { if (this.folderNames().includes(this.editing())) this.folder.set(this.editing()); }

  async dropFolder() {
    const f = this.folder();
    if (await this.confirm.ask('Delete folder', `Delete the folder "${f}"? Its topics are not touched.`, 'Delete folder')) this.folders.remove(this.id(), f);
  }

  /** Deletes every message of the topics in one call, keeping the topics; typed is what the user types to confirm. */
  async truncate(list: TopicRow[], typed: string) {
    const n = list.reduce((sum, t) => sum + t.messages, 0);
    const names = list.slice(0, 5).map((t) => t.name).join(', ') + (list.length > 5 ? ` and ${list.length - 5} more` : '');
    const text = `This permanently deletes about ${n.toLocaleString()} messages of ${list.length} topics: ${names}. The topics and their configuration stay.`;
    if (!(await this.confirm.ask('Delete messages', text, 'Delete messages', typed))) return;
    return this.toasts.guard(async () => {
      try {
        const res = await this.api.post<Record<string, string>>(`/c/${this.id()}/truncate`, { topics: list.map((t) => t.name) });
        const failed = Object.entries(res);
        if (!failed.length) this.toasts.ok(`Deleted the messages of ${list.length} topics`);
        // compacted topics land here: Kafka refuses DeleteRecords without cleanup.policy delete
        else this.toasts.err(`${failed.length} of ${list.length} topics not emptied: ${failed.slice(0, 3).map(([t, e]) => `${t} (${e})`).join(', ')}${failed.length > 3 ? '…' : ''}`);
        this.mark(this.sel, list.map((t) => t.name).filter((t) => !(t in res)), false); // failed ones stay checked for a retry
      } finally {
        this.res.reload(); // message counts, also after a partial failure
      }
    }, this.busy);
  }

  async askDelete(t: TopicRow) {
    if (!(await this.confirm.ask('Delete topic', `This permanently deletes ${t.name} and all of its messages.`, 'Delete topic', t.name))) return;
    return this.toasts.guard(async () => {
      await this.api.del(`/c/${this.id()}/topics/${Api.seg(t.name)}`);
      this.toasts.ok(`Deleted ${t.name}`);
      // not while another cluster loads: set() would cancel that load
      if (this.res.hasValue()) this.res.value.update((l) => l?.filter((x) => x.name !== t.name));
    });
  }
}
