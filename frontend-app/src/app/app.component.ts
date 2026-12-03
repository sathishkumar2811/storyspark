import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

interface Idea {
  id: string; genre: string; tone: string; toneTip: string; setting: string;
  cast: { name: string; role: string }[]; goal: string; obstacle: string;
  twist: string | null; text: string;
}

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  template: `
  <main>
    <h1>StorySpark</h1>
    <p class="sub">Pick your ingredients, or leave them on "surprise me", and get a story idea to write today.</p>

    <section class="controls">
      <label>Genre
        <select [(ngModel)]="form.genre">
          <option value="">Surprise me</option>
          @for (g of genres(); track g) { <option [value]="g">{{ g }}</option> }
        </select>
      </label>
      <label>Tone
        <select [(ngModel)]="form.tone">
          <option value="">Surprise me</option>
          @for (t of tones(); track t) { <option [value]="t">{{ t }}</option> }
        </select>
      </label>
      <label>Characters: {{ form.characters }}
        <input type="range" min="1" max="3" [(ngModel)]="form.characters" />
      </label>
      <label class="check"><input type="checkbox" [(ngModel)]="form.twist" /> Add a twist</label>
      <button class="go" (click)="generate()">Spark an idea</button>
    </section>

    @if (idea(); as i) {
      <article class="card">
        <h2>{{ i.genre }} · {{ i.tone }}</h2>
        <p class="story">{{ i.text }}</p>
        <p class="tip">Writing tip: {{ i.toneTip }}</p>
        <div class="row">
          <button (click)="save(i)">Save idea</button>
          <button class="ghost" (click)="copy(i)">{{ copied() ? 'Copied' : 'Copy text' }}</button>
          <button class="ghost" (click)="generate()">Try another</button>
        </div>
      </article>
    } @else {
      <p class="empty">No idea yet. Press "Spark an idea".</p>
    }

    <h3>Saved ideas ({{ favs().length }})</h3>
    @for (f of favs(); track f.id) {
      <div class="fav">
        <span><b>{{ f.genre }}:</b> {{ f.text }}</span>
        <button class="ghost" (click)="remove(f.id)">Remove</button>
      </div>
    } @empty {
      <p class="empty">Saved ideas will show up here.</p>
    }
  </main>`,
  styles: [`
    :host { display:block; min-height:100vh; background:#e6edf3; color:#14213d;
            font-family: Georgia, 'Times New Roman', serif; }
    main { max-width:720px; margin:0 auto; padding:32px 20px 60px; }
    h1 { font-size:3rem; margin:0; letter-spacing:-1px; }
    .sub { margin:4px 0 24px; opacity:.8; }
    .controls { display:grid; grid-template-columns:1fr 1fr; gap:14px; background:#fff;
                padding:18px; border-radius:6px; border:2px solid #14213d; }
    label { display:flex; flex-direction:column; gap:4px; font-size:.95rem; }
    .check { flex-direction:row; align-items:center; }
    select, input[type=range] { padding:6px; font:inherit; }
    button { font:inherit; padding:9px 16px; border:2px solid #14213d; background:#14213d; color:#fff;
             border-radius:4px; cursor:pointer; }
    button:hover { background:#e4572e; border-color:#e4572e; }
    button:focus-visible, select:focus-visible, input:focus-visible { outline:3px solid #e4572e; outline-offset:2px; }
    button.ghost { background:transparent; color:#14213d; }
    button.ghost:hover { background:#14213d; color:#fff; border-color:#14213d; }
    .go { grid-column:1 / -1; font-size:1.1rem; background:#e4572e; border-color:#e4572e; }
    .go:hover { background:#14213d; border-color:#14213d; }
    .card { margin-top:24px; background:#fff; padding:22px; border-left:10px solid #e4572e; border-radius:4px; }
    .card h2 { margin:0 0 8px; text-transform:capitalize; font-size:1.1rem; }
    .story { font-size:1.35rem; line-height:1.6; margin:0 0 12px; }
    .tip { font-style:italic; opacity:.75; }
    .row { display:flex; gap:10px; flex-wrap:wrap; }
    .fav { display:flex; justify-content:space-between; gap:12px; align-items:center; padding:10px 0;
           border-bottom:1px solid #b8c4d0; line-height:1.4; }
    .empty { opacity:.6; margin-top:20px; }
    @media (max-width:560px) { .controls { grid-template-columns:1fr; } }
  `],
})
export class AppComponent implements OnInit {
  private http = inject(HttpClient);

  genres = signal<string[]>([]);
  tones = signal<string[]>([]);
  idea = signal<Idea | null>(null);
  favs = signal<Idea[]>([]);
  copied = signal(false);
  form = { genre: '', tone: '', characters: 1, twist: true };

  ngOnInit() {
    this.http.get<{ genres: string[]; tones: string[] }>('/api/options').subscribe(o => {
      this.genres.set(o.genres);
      this.tones.set(o.tones);
    });
    this.http.get<Idea[]>('/api/favorites').subscribe(f => this.favs.set(f));
  }

  generate() {
    this.copied.set(false);
    this.http.post<Idea>('/api/generate', { ...this.form, characters: +this.form.characters })
      .subscribe(i => this.idea.set(i));
  }

  save(i: Idea) { this.http.post<Idea[]>('/api/favorites', i).subscribe(f => this.favs.set(f)); }
  remove(id: string) { this.http.delete<Idea[]>(`/api/favorites/${id}`).subscribe(f => this.favs.set(f)); }

  copy(i: Idea) {
    navigator.clipboard.writeText(i.text).then(() => this.copied.set(true));
  }
}