import { Injectable, computed, inject, signal } from '@angular/core';
import { SqlValue } from 'sql.js';
import { DbService } from './db.service';
import { Column, Folder, Note, Subtask, Task } from './models';
import { seed } from './seed';

type Table = 'folders' | 'notes' | 'columns' | 'tasks' | 'subtasks';

const uid = () => crypto.randomUUID();
const snake = (key: string) => key.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
const value = (v: unknown): SqlValue => (typeof v === 'boolean' ? Number(v) : ((v ?? null) as SqlValue));

@Injectable({ providedIn: 'root' })
export class Store {
  readonly db = inject(DbService);

  readonly folders = signal<Folder[]>([]);
  readonly allNotes = signal<Note[]>([]);
  readonly columns = signal<Column[]>([]);
  readonly allTasks = signal<Task[]>([]);
  readonly subtasks = signal<Subtask[]>([]);

  readonly notes = computed(() => this.allNotes().filter((n) => !n.deletedAt));
  readonly tasks = computed(() => this.allTasks().filter((t) => !t.deletedAt));
  readonly trashedNotes = computed(() => this.allNotes().filter((n) => n.deletedAt));
  readonly trashedTasks = computed(() => this.allTasks().filter((t) => t.deletedAt));
  readonly trashCount = computed(() => this.trashedNotes().length + this.trashedTasks().length);
  readonly doneColumnIds = computed(
    () => new Set(this.columns().filter((c) => c.isDone).map((c) => c.id)),
  );
  private readonly folderMap = computed(() => new Map(this.folders().map((f) => [f.id, f])));

  async init(): Promise<boolean> {
    if (!(await this.db.open())) return false;
    if (this.db.isNew) seed(this);
    this.reload('folders', 'notes', 'columns', 'tasks', 'subtasks');
    return true;
  }

  async restore(file: File): Promise<void> {
    await this.db.restore(new Uint8Array(await file.arrayBuffer()));
    this.reload('folders', 'notes', 'columns', 'tasks', 'subtasks');
  }

  reload(...tables: Table[]): void {
    for (const table of tables) {
      const order = table === 'notes' ? 'pinned DESC, updated_at DESC' : 'position';
      const rows = this.db.query<Record<string, unknown>>(`SELECT * FROM ${table} ORDER BY ${order}`);
      const items = rows.map((row) => {
        const item: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(row)) {
          const key = k.replace(/_(\w)/g, (_, c) => c.toUpperCase());
          item[key] = key === 'pinned' || key === 'done' || key === 'isDone' ? !!v : v;
        }
        return item;
      });
      const target = {
        folders: this.folders,
        notes: this.allNotes,
        columns: this.columns,
        tasks: this.allTasks,
        subtasks: this.subtasks,
      }[table];
      (target.set as (v: unknown) => void)(items);
    }
  }

  insert(table: Table, data: object): void {
    const entries = Object.entries(data);
    this.db.run(
      `INSERT INTO ${table} (${entries.map(([k]) => snake(k)).join(',')}) VALUES (${entries.map(() => '?').join(',')})`,
      entries.map(([, v]) => value(v)),
    );
  }

  private update(table: Table, id: string, patch: object): void {
    const entries = Object.entries(patch);
    if (!entries.length) return;
    this.db.run(
      `UPDATE ${table} SET ${entries.map(([k]) => snake(k) + ' = ?').join(',')} WHERE id = ?`,
      [...entries.map(([, v]) => value(v)), id],
    );
    this.reload(table);
  }

  // ---------- pastas ----------

  folder(id: string | null | undefined): Folder | undefined {
    return id ? this.folderMap().get(id) : undefined;
  }

  children(parentId: string | null): Folder[] {
    return this.folders().filter((f) => f.parentId === parentId);
  }

  /** A pasta e todas as subpastas dela. */
  subtree(id: string): Set<string> {
    const ids = new Set([id]);
    const visit = (parent: string) => {
      for (const child of this.children(parent)) {
        if (!ids.has(child.id)) {
          ids.add(child.id);
          visit(child.id);
        }
      }
    };
    visit(id);
    return ids;
  }

  /** Pastas em ordem de árvore, com a profundidade de cada uma. */
  readonly tree = computed(() => {
    const out: { folder: Folder; depth: number }[] = [];
    const visit = (parent: string | null, depth: number) => {
      for (const folder of this.children(parent)) {
        out.push({ folder, depth });
        visit(folder.id, depth + 1);
      }
    };
    visit(null, 0);
    return out;
  });

  addFolder(data: Pick<Folder, 'name' | 'color' | 'icon' | 'parentId'>): string {
    const id = uid();
    this.insert('folders', { id, ...data, position: Date.now() });
    this.reload('folders');
    return id;
  }

  updateFolder(id: string, patch: Partial<Folder>): void {
    this.update('folders', id, patch);
  }

  /** Apaga só a pasta: o conteúdo sobe para a pasta de cima. */
  deleteFolder(id: string): void {
    const parent = this.folder(id)?.parentId ?? null;
    this.db.run('UPDATE notes SET folder_id = ? WHERE folder_id = ?', [parent, id]);
    this.db.run('UPDATE tasks SET folder_id = ? WHERE folder_id = ?', [parent, id]);
    this.db.run('UPDATE folders SET parent_id = ? WHERE parent_id = ?', [parent, id]);
    this.db.run('DELETE FROM folders WHERE id = ?', [id]);
    this.reload('folders', 'notes', 'tasks');
  }

  // ---------- notas ----------

  addNote(folderId: string | null): string {
    const id = uid();
    const now = Date.now();
    this.insert('notes', {
      id, folderId, title: '', content: '', text: '', pinned: false,
      createdAt: now, updatedAt: now,
    });
    this.reload('notes');
    return id;
  }

  editNote(id: string, patch: Partial<Note>): void {
    this.update('notes', id, { ...patch, updatedAt: Date.now() });
  }

  setNoteMeta(id: string, patch: Pick<Partial<Note>, 'pinned' | 'folderId' | 'deletedAt'>): void {
    this.update('notes', id, patch);
  }

  purgeNote(id: string): void {
    this.db.run('DELETE FROM notes WHERE id = ?', [id]);
    this.reload('notes');
  }

  // ---------- tarefas ----------

  addTask(data: Partial<Task> & { title: string }): string {
    const id = uid();
    const columnId = data.columnId ?? this.columns().find((c) => !c.isDone)!.id;
    this.insert('tasks', {
      folderId: null, description: '', priority: 0, due: null, ...data,
      id, columnId, position: Date.now(), createdAt: Date.now(),
      completedAt: this.doneColumnIds().has(columnId) ? Date.now() : null,
    });
    this.reload('tasks');
    return id;
  }

  updateTask(id: string, patch: Partial<Task>): void {
    if (patch.columnId) {
      const done = this.doneColumnIds().has(patch.columnId);
      const current = this.allTasks().find((t) => t.id === id);
      patch = { ...patch, completedAt: done ? (current?.completedAt ?? Date.now()) : null };
    }
    this.update('tasks', id, patch);
  }

  isDone(task: Task): boolean {
    return this.doneColumnIds().has(task.columnId);
  }

  toggleTask(task: Task): void {
    const target = this.columns().find((c) => c.isDone !== this.isDone(task));
    if (target) this.updateTask(task.id, { columnId: target.id, position: Date.now() });
  }

  /** Move para a coluna, antes da tarefa `beforeId` (ou no fim). */
  moveTask(id: string, columnId: string, beforeId: string | null): void {
    const ids = this.tasks()
      .filter((t) => t.columnId === columnId && t.id !== id)
      .map((t) => t.id);
    const at = beforeId ? ids.indexOf(beforeId) : -1;
    ids.splice(at < 0 ? ids.length : at, 0, id);
    ids.forEach((taskId, i) => this.db.run('UPDATE tasks SET position = ? WHERE id = ?', [i, taskId]));
    this.updateTask(id, { columnId });
  }

  trashTask(id: string): void {
    this.update('tasks', id, { deletedAt: Date.now() });
  }

  restoreTask(id: string): void {
    this.update('tasks', id, { deletedAt: null });
  }

  purgeTask(id: string): void {
    this.db.run('DELETE FROM subtasks WHERE task_id = ?', [id]);
    this.db.run('DELETE FROM tasks WHERE id = ?', [id]);
    this.reload('tasks', 'subtasks');
  }

  emptyTrash(): void {
    this.db.run('DELETE FROM subtasks WHERE task_id IN (SELECT id FROM tasks WHERE deleted_at IS NOT NULL)');
    this.db.run('DELETE FROM tasks WHERE deleted_at IS NOT NULL');
    this.db.run('DELETE FROM notes WHERE deleted_at IS NOT NULL');
    this.reload('tasks', 'notes', 'subtasks');
  }

  // ---------- checklist ----------

  addSubtask(taskId: string, title: string): void {
    this.insert('subtasks', { id: uid(), taskId, title, done: false, position: Date.now() });
    this.reload('subtasks');
  }

  updateSubtask(id: string, patch: Partial<Subtask>): void {
    this.update('subtasks', id, patch);
  }

  deleteSubtask(id: string): void {
    this.db.run('DELETE FROM subtasks WHERE id = ?', [id]);
    this.reload('subtasks');
  }

  // ---------- colunas do kanban ----------

  addColumn(name: string, color: string): void {
    const done = this.columns().find((c) => c.isDone);
    const last = Math.max(0, ...this.columns().filter((c) => !c.isDone).map((c) => c.position));
    this.insert('columns', { id: uid(), name, color, position: last + 1, isDone: false });
    // a coluna de concluídas fica sempre no fim
    if (done) this.db.run('UPDATE columns SET position = ? WHERE id = ?', [last + 2, done.id]);
    this.reload('columns');
  }

  updateColumn(id: string, patch: Partial<Column>): void {
    this.update('columns', id, patch);
  }

  canDeleteColumn(column: Column): boolean {
    return !column.isDone && this.columns().filter((c) => !c.isDone).length > 1;
  }

  deleteColumn(id: string): void {
    const fallback = this.columns().find((c) => c.id !== id && !c.isDone)!;
    this.db.run('UPDATE tasks SET column_id = ? WHERE column_id = ?', [fallback.id, id]);
    this.db.run('DELETE FROM columns WHERE id = ?', [id]);
    this.reload('columns', 'tasks');
  }
}
