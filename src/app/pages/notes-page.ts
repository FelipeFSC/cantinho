import { Component, inject } from '@angular/core';
import { Store } from '../core/store.service';
import { Ui } from '../core/ui.service';
import { Icon } from '../ui/icon';
import { NoteGrid } from './note-grid';

@Component({
  selector: 'app-notes-page',
  imports: [NoteGrid, Icon],
  template: `
    <div class="page">
      <header class="page-head">
        <div><h1>Notas</h1><p class="muted">Todas as suas anotações, das mais recentes para as mais antigas.</p></div>
        <button class="btn primary" (click)="ui.newNote()"><app-icon name="plus" /> Nova nota</button>
      </header>
      @if (store.notes().length) {
        <app-note-grid [notes]="store.notes()" />
      } @else {
        <div class="empty"><app-icon name="note" /><h3>Nenhuma nota ainda</h3><p>Sua primeira ideia começa aqui.</p></div>
      }
    </div>
  `,
})
export class NotesPage {
  readonly store = inject(Store);
  readonly ui = inject(Ui);
}
