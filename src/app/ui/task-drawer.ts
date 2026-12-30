import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject } from '@angular/core';
import { isoDay } from '../core/dates';
import { PRIORITIES, Task } from '../core/models';
import { Store } from '../core/store.service';
import { Ui } from '../core/ui.service';
import { Icon } from './icon';

@Component({
  selector: 'app-task-drawer',
  imports: [Icon],
  template: `
    @if (task(); as t) {
      <aside class="drawer">
        <header class="drawer-head">
          <button class="check" [class.on]="store.isDone(t)" (click)="store.toggleTask(t)"
            [attr.aria-label]="store.isDone(t) ? 'Reabrir tarefa' : 'Concluir tarefa'"><app-icon name="check" /></button>
          <span class="muted">{{ store.isDone(t) ? 'Concluída' : 'Em aberto' }}</span>
          <span class="spacer"></span>
          <button class="icon-btn" (click)="remove(t)" aria-label="Mover para a lixeira"><app-icon name="trash" /></button>
          <button class="icon-btn" (click)="ref.close()" aria-label="Fechar"><app-icon name="x" /></button>
        </header>

        <input class="drawer-title" placeholder="Nome da tarefa" [value]="t.title"
          (input)="patch({ title: $any($event.target).value })" (keydown.enter)="ref.close()" />

        <div class="props">
          <span>Coluna</span>
          <div class="chips">
            @for (c of store.columns(); track c.id) {
              <button class="chip pick" [attr.data-color]="c.color" [class.on]="t.columnId === c.id"
                (click)="patch({ columnId: c.id })">{{ c.name }}</button>
            }
          </div>

          <span>Prioridade</span>
          <div class="chips">
            @for (p of priorities; track p.value) {
              <button class="chip pick" [attr.data-color]="p.color || null" [class.on]="t.priority === p.value"
                (click)="patch({ priority: p.value })">{{ p.value ? p.label : 'Nenhuma' }}</button>
            }
          </div>

          <span>Prazo</span>
          <div class="chips">
            <input type="date" [value]="t.due ?? ''" (change)="patch({ due: $any($event.target).value || null })" />
            <button class="chip pick" [class.on]="t.due === today" (click)="patch({ due: today })">Hoje</button>
            <button class="chip pick" [class.on]="t.due === tomorrow" (click)="patch({ due: tomorrow })">Amanhã</button>
            @if (t.due) { <button class="chip pick" (click)="patch({ due: null })">Limpar</button> }
          </div>

          <span>Pasta</span>
          <select (change)="patch({ folderId: $any($event.target).value || null })">
            <option value="" [selected]="!t.folderId">Sem pasta</option>
            @for (item of store.tree(); track item.folder.id) {
              <option [value]="item.folder.id" [selected]="t.folderId === item.folder.id">
                {{ '— '.repeat(item.depth) }}{{ item.folder.name }}
              </option>
            }
          </select>
        </div>

        <label class="field">
          <span>Descrição</span>
          <textarea rows="4" placeholder="Detalhes, links, contexto…" [value]="t.description"
            (input)="patch({ description: $any($event.target).value })"></textarea>
        </label>

        <div class="field">
          <span>Checklist @if (items().length) { · {{ doneCount() }}/{{ items().length }} }</span>
          @if (items().length) {
            <div class="progress"><i [style.width.%]="(doneCount() / items().length) * 100"></i></div>
          }
          <ul class="subtasks">
            @for (s of items(); track s.id) {
              <li>
                <button class="check sm" [class.on]="s.done" (click)="store.updateSubtask(s.id, { done: !s.done })"
                  [attr.aria-label]="'Marcar ' + s.title"><app-icon name="check" /></button>
                <input [class.done]="s.done" [value]="s.title"
                  (change)="store.updateSubtask(s.id, { title: $any($event.target).value })" />
                <button class="icon-btn sm reveal" (click)="store.deleteSubtask(s.id)" aria-label="Remover item"><app-icon name="x" /></button>
              </li>
            }
          </ul>
          <input class="add-line" placeholder="+ Adicionar item e pressionar Enter"
            (keydown.enter)="addItem($any($event.target))" />
        </div>
      </aside>
    }
  `,
})
export class TaskDrawer {
  readonly store = inject(Store);
  readonly ref = inject(DialogRef);
  private readonly ui = inject(Ui);
  private readonly id = inject<string>(DIALOG_DATA);

  readonly priorities = PRIORITIES;
  readonly today = isoDay();
  readonly tomorrow = isoDay(1);
  readonly task = computed(() => this.store.tasks().find((t) => t.id === this.id));
  readonly items = computed(() => this.store.subtasks().filter((s) => s.taskId === this.id));
  readonly doneCount = computed(() => this.items().filter((s) => s.done).length);

  patch(patch: Partial<Task>): void {
    this.store.updateTask(this.id, patch);
  }

  addItem(input: HTMLInputElement): void {
    const title = input.value.trim();
    if (!title) return;
    this.store.addSubtask(this.id, title);
    input.value = '';
  }

  remove(task: Task): void {
    this.ref.close();
    this.ui.trashTask(task.id);
  }
}
