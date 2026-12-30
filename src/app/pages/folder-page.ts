import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '../core/store.service';
import { Ui } from '../core/ui.service';
import { Icon } from '../ui/icon';
import { NoteGrid } from './note-grid';
import { TaskBoard } from './task-board';

@Component({
  selector: 'app-folder-page',
  imports: [RouterLink, Icon, NoteGrid, TaskBoard],
  template: `
    @if (folder(); as f) {
      <div class="page wide" [attr.data-color]="f.color">
        <header class="folder-hero">
          <span class="folder-badge xl"><app-icon [name]="f.icon" /></span>
          <div>
            @if (parent(); as p) { <a class="crumb" [routerLink]="['/pasta', p.id]">{{ p.name }} /</a> }
            <h1>{{ f.name }}</h1>
            <p>{{ notes().length }} {{ notes().length === 1 ? 'nota' : 'notas' }} · {{ openTasks() }} {{ openTasks() === 1 ? 'tarefa aberta' : 'tarefas abertas' }}</p>
          </div>
          <span class="spacer"></span>
          <button class="btn" (click)="ui.folderDialog({ id: f.id })"><app-icon name="pencil" /> Editar</button>
          <button class="btn primary" (click)="ui.newNote(f.id)"><app-icon name="plus" /> Nota</button>
        </header>

        <div class="subfolders">
          @for (sub of store.children(f.id); track sub.id) {
            <a class="subfolder" [routerLink]="['/pasta', sub.id]" [attr.data-color]="sub.color">
              <app-icon [name]="sub.icon" /> {{ sub.name }}
            </a>
          }
          <button class="subfolder add" (click)="ui.folderDialog({ parentId: f.id })"><app-icon name="folderPlus" /> Subpasta</button>
        </div>

        <div class="tabs">
          <button [class.on]="tab() === 'notas'" (click)="tab.set('notas')">Notas</button>
          <button [class.on]="tab() === 'tarefas'" (click)="tab.set('tarefas')">Tarefas</button>
        </div>

        @if (tab() === 'tarefas') {
          <app-task-board [folderId]="f.id" />
        } @else if (notes().length) {
          <app-note-grid [notes]="notes()" />
        } @else {
          <div class="empty"><app-icon name="note" /><h3>Pasta sem notas</h3><p>Clique em “Nota” para escrever a primeira.</p></div>
        }
      </div>
    } @else {
      <div class="page"><div class="empty"><h3>Pasta não encontrada</h3><a class="btn" routerLink="/">Voltar ao início</a></div></div>
    }
  `,
})
export class FolderPage {
  readonly store = inject(Store);
  readonly ui = inject(Ui);
  readonly id = input.required<string>();

  readonly folder = computed(() => this.store.folder(this.id()));
  readonly parent = computed(() => this.store.folder(this.folder()?.parentId));
  readonly tab = linkedSignal<string, 'notas' | 'tarefas'>({ source: this.id, computation: () => 'notas' });

  private readonly ids = computed(() => this.store.subtree(this.id()));
  readonly notes = computed(() => this.store.notes().filter((n) => n.folderId && this.ids().has(n.folderId)));
  readonly openTasks = computed(
    () => this.store.tasks().filter((t) => t.folderId && this.ids().has(t.folderId) && !this.store.isDone(t)).length,
  );
}
