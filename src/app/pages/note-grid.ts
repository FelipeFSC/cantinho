import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ago } from '../core/dates';
import { Note } from '../core/models';
import { Store } from '../core/store.service';
import { Icon } from '../ui/icon';

@Component({
  selector: 'app-note-grid',
  imports: [RouterLink, Icon],
  template: `
    <div class="note-grid">
      @for (note of notes(); track note.id) {
        @let folder = store.folder(note.folderId);
        <a class="card note-card" [routerLink]="['/notas', note.id]" [attr.data-color]="folder?.color ?? null">
          <header>
            <h3>{{ note.title || 'Sem título' }}</h3>
            @if (note.pinned) { <app-icon class="pinned" name="pin" /> }
          </header>
          <p>{{ note.text.slice(0, 220) || 'Nota vazia' }}</p>
          <footer>
            @if (folder) { <span class="chip"><app-icon [name]="folder.icon" />{{ folder.name }}</span> }
            <time>{{ ago(note.updatedAt) }}</time>
          </footer>
        </a>
      }
    </div>
  `,
})
export class NoteGrid {
  readonly store = inject(Store);
  readonly notes = input.required<Note[]>();
  readonly ago = ago;
}
