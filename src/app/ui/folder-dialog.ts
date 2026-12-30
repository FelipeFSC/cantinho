import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { COLORS } from '../core/models';
import { Store } from '../core/store.service';
import { FOLDER_ICONS, Icon } from './icon';

export interface FolderData {
  id?: string;
  parentId?: string | null;
}

@Component({
  selector: 'app-folder-dialog',
  imports: [Icon],
  template: `
    <form class="modal" [attr.data-color]="color()" (submit)="save($event)">
      <header class="modal-head">
        <span class="folder-badge lg"><app-icon [name]="icon()" /></span>
        <h2>{{ data.id ? 'Editar pasta' : 'Nova pasta' }}</h2>
      </header>

      <label class="field">
        <span>Nome</span>
        <input cdkFocusInitial required maxlength="60" placeholder="Ex.: Faculdade"
          [value]="name()" (input)="name.set($any($event.target).value)" />
      </label>

      <div class="field">
        <span>Cor</span>
        <div class="swatches">
          @for (c of colors; track c.id) {
            <button type="button" class="swatch" [attr.data-color]="c.id" [class.on]="color() === c.id"
              [attr.aria-label]="c.nome" [attr.aria-pressed]="color() === c.id" (click)="color.set(c.id)">
              @if (color() === c.id) { <app-icon name="check" /> }
            </button>
          }
        </div>
      </div>

      <div class="field">
        <span>Ícone</span>
        <div class="icon-grid">
          @for (i of icons; track i) {
            <button type="button" [class.on]="icon() === i" [attr.aria-label]="i"
              [attr.aria-pressed]="icon() === i" (click)="icon.set(i)"><app-icon [name]="i" /></button>
          }
        </div>
      </div>

      <label class="field">
        <span>Dentro de</span>
        <select (change)="parentId.set($any($event.target).value || null)">
          <option value="" [selected]="!parentId()">Nenhuma (pasta principal)</option>
          @for (item of parents(); track item.folder.id) {
            <option [value]="item.folder.id" [selected]="parentId() === item.folder.id">
              {{ '— '.repeat(item.depth) }}{{ item.folder.name }}
            </option>
          }
        </select>
      </label>

      <footer class="modal-actions">
        <button type="button" class="btn ghost" (click)="ref.close()">Cancelar</button>
        <button class="btn primary" [disabled]="!name().trim()">{{ data.id ? 'Salvar' : 'Criar pasta' }}</button>
      </footer>
    </form>
  `,
})
export class FolderDialog {
  readonly data = inject<FolderData>(DIALOG_DATA);
  readonly ref = inject(DialogRef);
  private readonly store = inject(Store);
  private readonly router = inject(Router);

  readonly colors = COLORS;
  readonly icons = FOLDER_ICONS;
  private readonly current = this.store.folder(this.data.id);
  readonly name = signal(this.current?.name ?? '');
  readonly color = signal(this.current?.color ?? COLORS[this.store.folders().length % COLORS.length].id);
  readonly icon = signal(this.current?.icon ?? 'folder');
  readonly parentId = signal(this.current ? this.current.parentId : (this.data.parentId ?? null));

  /** Uma pasta não pode ir para dentro dela mesma. */
  readonly parents = computed(() => {
    const blocked = this.data.id ? this.store.subtree(this.data.id) : new Set<string>();
    return this.store.tree().filter((i) => !blocked.has(i.folder.id));
  });

  save(event: Event): void {
    event.preventDefault();
    const name = this.name().trim();
    if (!name) return;
    const values = { name, color: this.color(), icon: this.icon(), parentId: this.parentId() };
    if (this.data.id) {
      this.store.updateFolder(this.data.id, values);
    } else {
      void this.router.navigate(['/pasta', this.store.addFolder(values)]);
    }
    this.ref.close();
  }
}
