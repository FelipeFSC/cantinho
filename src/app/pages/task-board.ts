import { CdkDrag, CdkDragDrop, CdkDragPlaceholder, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { dueLabel, isoDay } from '../core/dates';
import { COLORS, Column, PRIORITIES, Task } from '../core/models';
import { Store } from '../core/store.service';
import { Ui } from '../core/ui.service';
import { Icon } from '../ui/icon';

type View = 'kanban' | 'lista';

/** Kanban e lista de tarefas, de todas as pastas ou de uma só. */
@Component({
  selector: 'app-task-board',
  imports: [Icon, CdkDropList, CdkDropListGroup, CdkDrag, CdkDragPlaceholder, CdkMenu, CdkMenuItem, CdkMenuTrigger],
  template: `
    <div class="board-bar">
      <div class="segmented" [class.second]="view() === 'lista'">
        <button [class.on]="view() === 'kanban'" (click)="setView('kanban')"><app-icon name="columns" /> Kanban</button>
        <button [class.on]="view() === 'lista'" (click)="setView('lista')"><app-icon name="list" /> Lista</button>
      </div>
      <div class="chips">
        @for (p of priorities.slice(1); track p.value) {
          <button class="chip pick" [attr.data-color]="p.color" [class.on]="priority() === p.value"
            (click)="priority.set(priority() === p.value ? 0 : p.value)"><app-icon name="flag" /> {{ p.label }}</button>
        }
      </div>
      <span class="spacer"></span>
      <button class="btn primary" (click)="ui.newTask({ folderId: folderId() })"><app-icon name="plus" /> Nova tarefa</button>
    </div>

    @if (view() === 'kanban') {
      <div class="kanban" cdkDropListGroup>
        @for (col of board(); track col.column.id) {
          <section class="column" [attr.data-color]="col.column.color">
            <header>
              <i class="dot"></i>
              <h3>{{ col.column.name }}</h3>
              <span class="count">{{ col.tasks.length }}</span>
              <span class="spacer"></span>
              <button class="icon-btn sm" [cdkMenuTriggerFor]="colMenu" [cdkMenuTriggerData]="{ $implicit: col.column }"
                aria-label="Opções da coluna"><app-icon name="more" /></button>
            </header>

            <div class="cards" cdkDropList [cdkDropListData]="col" (cdkDropListDropped)="drop($event)">
              @for (task of col.tasks; track task.id) {
                @let folder = store.folder(task.folderId);
                <article class="card task-card" cdkDrag [cdkDragData]="task" [cdkDragStartDelay]="{ touch: 150, mouse: 0 }"
                  [class.done]="col.column.isDone" tabindex="0" (click)="ui.editTask(task.id)" (keydown.enter)="ui.editTask(task.id)">
                  <div class="drop-slot" *cdkDragPlaceholder></div>
                  <div class="task-main">
                    <button class="check sm" [class.on]="col.column.isDone" (click)="toggle(task, $event)"
                      aria-label="Concluir"><app-icon name="check" /></button>
                    <h4>{{ task.title || 'Sem título' }}</h4>
                  </div>
                  @let p = progress().get(task.id);
                  @if (folder && !folderId() || task.priority || task.due || p) {
                    <footer>
                      @if (folder && folder.id !== folderId()) {
                        <span class="chip" [attr.data-color]="folder.color"><app-icon [name]="folder.icon" />{{ folder.name }}</span>
                      }
                      @if (task.priority) {
                        <span class="chip" [attr.data-color]="priorities[task.priority].color"><app-icon name="flag" />{{ priorities[task.priority].label }}</span>
                      }
                      @if (task.due) {
                        <span class="chip plain" [class.late]="!col.column.isDone && task.due < today"><app-icon name="calendar" />{{ dueLabel(task.due) }}</span>
                      }
                      @if (p) { <span class="chip plain"><app-icon name="checklist" />{{ p.done }}/{{ p.total }}</span> }
                    </footer>
                  }
                </article>
              }
            </div>

            <input class="add-line" placeholder="+ Adicionar tarefa" [attr.aria-label]="'Adicionar em ' + col.column.name"
              (keydown.enter)="quickAdd($any($event.target), col.column.id)" />
          </section>
        }

        <div class="column new-column">
          @if (addingColumn()) {
            <input class="add-line" #colName placeholder="Nome da coluna" (keydown.enter)="addColumn(colName.value)"
              (keydown.escape)="addingColumn.set(false)" (blur)="addColumn(colName.value)" />
          } @else {
            <button class="btn ghost" (click)="addingColumn.set(true)"><app-icon name="plus" /> Coluna</button>
          }
        </div>
      </div>
    } @else {
      <div class="task-list">
        @for (group of groups(); track group.label) {
          <section>
            <h3 [class.late]="group.label === 'Atrasadas'">{{ group.label }} <span class="count">{{ group.tasks.length }}</span></h3>
            <ul>
              @for (task of group.tasks; track task.id) {
                @let folder = store.folder(task.folderId);
                @let done = store.isDone(task);
                <li class="task-row" [class.done]="done">
                  <button class="check" [class.on]="done" (click)="store.toggleTask(task)"
                    [attr.aria-label]="(done ? 'Reabrir ' : 'Concluir ') + task.title"><app-icon name="check" /></button>
                  <button class="row-body" (click)="ui.editTask(task.id)">
                    <span class="title">{{ task.title || 'Sem título' }}</span>
                    @if (task.priority) {
                      <span class="chip" [attr.data-color]="priorities[task.priority].color">{{ priorities[task.priority].label }}</span>
                    }
                    @if (folder && folder.id !== folderId()) {
                      <span class="chip" [attr.data-color]="folder.color"><app-icon [name]="folder.icon" />{{ folder.name }}</span>
                    }
                    @if (task.due) { <span class="chip plain" [class.late]="!done && task.due < today">{{ dueLabel(task.due) }}</span> }
                  </button>
                </li>
              }
            </ul>
          </section>
        } @empty {
          <div class="empty"><app-icon name="task" /><h3>Nada por aqui</h3><p>Crie uma tarefa para começar.</p></div>
        }
      </div>
    }

    <ng-template #colMenu let-column>
      <div class="menu" cdkMenu>
        <label class="menu-field">Nome
          <input [value]="column.name" (keydown)="$event.stopPropagation()" (change)="rename(column, $any($event.target).value)" />
        </label>
        <div class="swatches sm">
          @for (c of colors; track c.id) {
            <button class="swatch" [attr.data-color]="c.id" [class.on]="column.color === c.id" [attr.aria-label]="c.nome"
              (click)="store.updateColumn(column.id, { color: c.id })"></button>
          }
        </div>
        @if (store.canDeleteColumn(column)) {
          <button cdkMenuItem class="danger" (cdkMenuItemTriggered)="removeColumn(column)"><app-icon name="trash" /> Excluir coluna</button>
        }
      </div>
    </ng-template>
  `,
})
export class TaskBoard {
  readonly store = inject(Store);
  readonly ui = inject(Ui);
  readonly folderId = input<string | null>(null);

  readonly priorities = PRIORITIES;
  readonly colors = COLORS;
  readonly today = isoDay();
  readonly dueLabel = dueLabel;

  readonly view = signal<View>((localStorage.getItem('visao') as View) ?? 'kanban');
  readonly priority = signal(0);
  readonly addingColumn = signal(false);
  private readonly columnInput = viewChild<ElementRef<HTMLInputElement>>('colName');

  private readonly tasks = computed(() => {
    const folder = this.folderId();
    const ids = folder ? this.store.subtree(folder) : null;
    return this.store.tasks().filter(
      (t) => (!ids || (t.folderId && ids.has(t.folderId))) && (!this.priority() || t.priority === this.priority()),
    );
  });

  readonly board = computed(() =>
    this.store.columns().map((column) => ({
      column,
      tasks: this.tasks().filter((t) => t.columnId === column.id),
    })),
  );

  readonly groups = computed(() => {
    const open = this.tasks().filter((t) => !this.store.isDone(t));
    const byDue = (a: Task, b: Task) => (a.due ?? '9').localeCompare(b.due ?? '9') || b.priority - a.priority;
    return [
      { label: 'Atrasadas', tasks: open.filter((t) => t.due && t.due < this.today) },
      { label: 'Hoje', tasks: open.filter((t) => t.due === this.today) },
      { label: 'Próximas', tasks: open.filter((t) => t.due && t.due > this.today) },
      { label: 'Sem prazo', tasks: open.filter((t) => !t.due) },
      {
        label: 'Concluídas',
        tasks: this.tasks().filter((t) => this.store.isDone(t)).sort((a, b) => b.completedAt! - a.completedAt!),
      },
    ]
      .filter((g) => g.tasks.length)
      .map((g) => (g.label === 'Concluídas' ? g : { ...g, tasks: [...g.tasks].sort(byDue) }));
  });

  readonly progress = computed(() => {
    const map = new Map<string, { done: number; total: number }>();
    for (const s of this.store.subtasks()) {
      const p = map.get(s.taskId) ?? { done: 0, total: 0 };
      p.total++;
      if (s.done) p.done++;
      map.set(s.taskId, p);
    }
    return map;
  });

  constructor() {
    effect(() => this.columnInput()?.nativeElement.focus());
  }

  setView(view: View): void {
    this.view.set(view);
    localStorage.setItem('visao', view);
  }

  drop(event: CdkDragDrop<{ column: Column; tasks: Task[] }>): void {
    const task = event.item.data as Task;
    const others = event.container.data.tasks.filter((t) => t.id !== task.id);
    this.store.moveTask(task.id, event.container.data.column.id, others[event.currentIndex]?.id ?? null);
  }

  toggle(task: Task, event: Event): void {
    event.stopPropagation();
    this.store.toggleTask(task);
  }

  quickAdd(input: HTMLInputElement, columnId: string): void {
    const title = input.value.trim();
    if (!title) return;
    this.store.addTask({ title, columnId, folderId: this.folderId(), priority: this.priority() });
    input.value = '';
  }

  addColumn(name: string): void {
    if (!this.addingColumn()) return;
    this.addingColumn.set(false);
    if (name.trim()) this.store.addColumn(name.trim(), COLORS[this.store.columns().length % COLORS.length].id);
  }

  rename(column: Column, name: string): void {
    if (name.trim()) this.store.updateColumn(column.id, { name: name.trim() });
  }

  removeColumn(column: Column): void {
    this.ui.confirm(
      { title: `Excluir a coluna “${column.name}”?`, message: 'As tarefas dela vão para a primeira coluna.', action: 'Excluir coluna' },
      () => this.store.deleteColumn(column.id),
    );
  }
}
