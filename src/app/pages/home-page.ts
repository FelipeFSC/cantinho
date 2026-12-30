import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { dueLabel, isoDay } from '../core/dates';
import { Store } from '../core/store.service';
import { Ui } from '../core/ui.service';
import { Icon } from '../ui/icon';
import { NoteGrid } from './note-grid';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, Icon, NoteGrid],
  template: `
    <div class="page">
      <header class="page-head">
        <div>
          <p class="eyebrow">{{ date }}</p>
          <h1 class="hello">{{ greeting }}! <span>Bora se organizar?</span></h1>
        </div>
        <div class="actions">
          <button class="btn" (click)="ui.newTask({ due: today })"><app-icon name="task" /> Nova tarefa</button>
          <button class="btn primary" (click)="ui.newNote()"><app-icon name="plus" /> Nova nota</button>
        </div>
      </header>

      <div class="home-top">
        <section class="panel">
          <header><h2>Para hoje</h2><a routerLink="/tarefas">Ver tudo</a></header>
          <ul>
            @for (task of todo(); track task.id) {
              @let folder = store.folder(task.folderId);
              <li class="task-row">
                <button class="check" (click)="store.toggleTask(task)" [attr.aria-label]="'Concluir ' + task.title"><app-icon name="check" /></button>
                <button class="row-body" (click)="ui.editTask(task.id)">
                  <span class="title">{{ task.title }}</span>
                  @if (folder) { <span class="chip" [attr.data-color]="folder.color">{{ folder.name }}</span> }
                  @if (task.due! < today) { <span class="chip plain late">{{ dueLabel(task.due!) }}</span> }
                </button>
              </li>
            } @empty {
              <li class="all-done">Tudo em dia por aqui ✨</li>
            }
          </ul>
          <input class="add-line" placeholder="+ O que precisa ser feito hoje?" (keydown.enter)="add($any($event.target))" />
        </section>

        <section class="panel progress-panel">
          <header><h2>Seu progresso</h2></header>
          <div class="ring" [style.--value]="percent()">
            <strong>{{ percent() }}%</strong>
          </div>
          <p class="muted">{{ doneCount() }} de {{ store.tasks().length }} tarefas concluídas</p>
        </section>
      </div>

      <div class="section-head"><h2>Pastas</h2></div>
      <div class="folder-grid">
        @for (f of roots(); track f.folder.id) {
          <a class="folder-card" [routerLink]="['/pasta', f.folder.id]" [attr.data-color]="f.folder.color">
            <span class="folder-badge"><app-icon [name]="f.folder.icon" /></span>
            <strong>{{ f.folder.name }}</strong>
            <small>{{ f.notes }} {{ f.notes === 1 ? 'nota' : 'notas' }} · {{ f.tasks }} {{ f.tasks === 1 ? 'tarefa' : 'tarefas' }}</small>
          </a>
        }
        <button class="folder-card add" (click)="ui.folderDialog()">
          <app-icon name="folderPlus" /> Nova pasta
        </button>
      </div>

      @if (recent().length) {
        <div class="section-head"><h2>Notas recentes</h2><a routerLink="/notas">Ver todas</a></div>
        <app-note-grid [notes]="recent()" />
      }
    </div>
  `,
})
export class HomePage {
  readonly store = inject(Store);
  readonly ui = inject(Ui);
  readonly today = isoDay();
  readonly dueLabel = dueLabel;
  readonly date = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  readonly greeting = (() => {
    const h = new Date().getHours();
    return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  })();

  readonly todo = computed(() =>
    this.store.tasks()
      .filter((t) => t.due && t.due <= this.today && !this.store.isDone(t))
      .sort((a, b) => a.due!.localeCompare(b.due!) || b.priority - a.priority),
  );
  readonly doneCount = computed(() => this.store.tasks().filter((t) => this.store.isDone(t)).length);
  readonly percent = computed(() => Math.round((this.doneCount() / (this.store.tasks().length || 1)) * 100));
  readonly recent = computed(() => this.store.notes().slice(0, 6));
  readonly roots = computed(() =>
    this.store.children(null).map((folder) => {
      const ids = this.store.subtree(folder.id);
      return {
        folder,
        notes: this.store.notes().filter((n) => n.folderId && ids.has(n.folderId)).length,
        tasks: this.store.tasks().filter((t) => t.folderId && ids.has(t.folderId) && !this.store.isDone(t)).length,
      };
    }),
  );

  add(input: HTMLInputElement): void {
    const title = input.value.trim();
    if (!title) return;
    this.store.addTask({ title, due: this.today });
    input.value = '';
  }
}
