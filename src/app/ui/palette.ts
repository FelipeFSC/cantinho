import { DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Store } from '../core/store.service';
import { Ui } from '../core/ui.service';
import { Icon } from './icon';

interface Result {
  key: string;
  icon: string;
  label: string;
  hint: string;
  color?: string;
  run: () => void;
}

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

@Component({
  selector: 'app-palette',
  imports: [Icon],
  template: `
    <div class="palette">
      <div class="palette-input">
        <app-icon name="search" />
        <input cdkFocusInitial placeholder="Buscar notas, tarefas, pastas…" (input)="search($any($event.target).value)"
          (keydown.arrowdown)="move(1, $event)" (keydown.arrowup)="move(-1, $event)" (keydown.enter)="pick(results()[active()])" />
        <kbd>Esc</kbd>
      </div>
      <ul>
        @for (r of results(); track r.key; let i = $index) {
          <li>
            <button [class.on]="i === active()" (mousemove)="active.set(i)" (click)="pick(r)">
              <span class="tint" [attr.data-color]="r.color ?? null"><app-icon [name]="r.icon" /></span>
              <span class="label">{{ r.label }}</span>
              <span class="muted">{{ r.hint }}</span>
            </button>
          </li>
        } @empty {
          <li class="palette-empty muted">Nada encontrado.</li>
        }
      </ul>
    </div>
  `,
})
export class Palette {
  private readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly ui = inject(Ui);
  private readonly ref = inject(DialogRef);

  readonly query = signal('');
  readonly active = signal(0);

  readonly results = computed<Result[]>(() => {
    const q = plain(this.query().trim());
    const go = (...path: string[]) => () => void this.router.navigate(path);
    const actions: Result[] = [
      { key: 'a1', icon: 'note', label: 'Nova nota', hint: 'Ação', run: () => this.ui.newNote() },
      { key: 'a2', icon: 'task', label: 'Nova tarefa', hint: 'Ação', run: () => this.ui.newTask() },
      { key: 'a3', icon: 'folderPlus', label: 'Nova pasta', hint: 'Ação', run: () => this.ui.folderDialog() },
      { key: 'a4', icon: 'moon', label: 'Alternar tema claro/escuro', hint: 'Ação', run: () => this.ui.toggleTheme() },
    ];
    const folders: Result[] = this.store.folders().map((f) => ({
      key: f.id, icon: f.icon, color: f.color, label: f.name, hint: 'Pasta', run: go('/pasta', f.id),
    }));
    if (!q) return [...actions, ...folders.slice(0, 5)];

    const match = (...texts: string[]) => texts.some((t) => plain(t).includes(q));
    const notes: Result[] = this.store.notes().filter((n) => match(n.title, n.text)).map((n) => ({
      key: n.id, icon: 'note', color: this.store.folder(n.folderId)?.color,
      label: n.title || 'Sem título', hint: 'Nota', run: go('/notas', n.id),
    }));
    const tasks: Result[] = this.store.tasks().filter((t) => match(t.title, t.description)).map((t) => ({
      key: t.id, icon: 'task', color: this.store.folder(t.folderId)?.color,
      label: t.title, hint: 'Tarefa', run: () => this.ui.editTask(t.id),
    }));
    return [
      ...folders.filter((r) => match(r.label)),
      ...notes,
      ...tasks,
      ...actions.filter((r) => match(r.label)),
    ].slice(0, 20);
  });

  search(value: string): void {
    this.query.set(value);
    this.active.set(0);
  }

  move(step: number, event: Event): void {
    event.preventDefault();
    const n = this.results().length;
    if (n) this.active.set((this.active() + step + n) % n);
    queueMicrotask(() => document.querySelector('.palette button.on')?.scrollIntoView({ block: 'nearest' }));
  }

  pick(result: Result | undefined): void {
    if (!result) return;
    this.ref.close();
    // espera a busca fechar antes de abrir outro diálogo
    setTimeout(result.run);
  }
}
