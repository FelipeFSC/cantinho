import { Component, computed, inject } from '@angular/core';
import { ago } from '../core/dates';
import { Store } from '../core/store.service';
import { Ui } from '../core/ui.service';
import { Icon } from '../ui/icon';

@Component({
  selector: 'app-trash-page',
  imports: [Icon],
  template: `
    <div class="page narrow">
      <header class="page-head">
        <div><h1>Lixeira</h1><p class="muted">O que você excluiu fica aqui até ser apagado de vez.</p></div>
        @if (items().length) { <button class="btn danger" (click)="empty()">Esvaziar</button> }
      </header>
      <ul class="trash-list">
        @for (item of items(); track item.id) {
          <li class="card">
            <app-icon [name]="item.kind" />
            <span class="title">{{ item.title || 'Sem título' }}</span>
            <time class="muted">{{ ago(item.at) }}</time>
            <button class="btn ghost" (click)="item.restore()"><app-icon name="restore" /> Restaurar</button>
            <button class="icon-btn" (click)="purge(item)" aria-label="Apagar de vez"><app-icon name="x" /></button>
          </li>
        } @empty {
          <li class="empty"><app-icon name="trash" /><h3>Lixeira vazia</h3></li>
        }
      </ul>
    </div>
  `,
})
export class TrashPage {
  private readonly store = inject(Store);
  private readonly ui = inject(Ui);
  readonly ago = ago;

  readonly items = computed(() =>
    [
      ...this.store.trashedNotes().map((n) => ({
        id: n.id, kind: 'note', title: n.title, at: n.deletedAt!,
        restore: () => this.store.setNoteMeta(n.id, { deletedAt: null }),
        purge: () => this.store.purgeNote(n.id),
      })),
      ...this.store.trashedTasks().map((t) => ({
        id: t.id, kind: 'task', title: t.title, at: t.deletedAt!,
        restore: () => this.store.restoreTask(t.id),
        purge: () => this.store.purgeTask(t.id),
      })),
    ].sort((a, b) => b.at - a.at),
  );

  purge(item: { title: string; purge: () => void }): void {
    this.ui.confirm(
      { title: 'Apagar de vez?', message: `“${item.title || 'Sem título'}” não poderá ser recuperado.`, action: 'Apagar' },
      item.purge,
    );
  }

  empty(): void {
    this.ui.confirm(
      { title: 'Esvaziar a lixeira?', message: 'Todos os itens dela serão apagados para sempre.', action: 'Esvaziar' },
      () => this.store.emptyTrash(),
    );
  }
}
