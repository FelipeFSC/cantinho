import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { isoDay } from '../core/dates';
import { Folder } from '../core/models';
import { Store } from '../core/store.service';
import { Ui } from '../core/ui.service';
import { Icon } from './icon';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, Icon, CdkMenu, CdkMenuItem, CdkMenuTrigger],
  host: { class: 'sidebar', '[class.open]': 'ui.menuOpen()', '(click)': 'closeOnNavigate($event)' },
  template: `
    <a class="brand" routerLink="/">
      <span class="logo"><app-icon name="folder" /></span>
      Cantinho
    </a>

    <button class="search-btn" (click)="ui.search()">
      <app-icon name="search" /> Buscar <kbd>Ctrl K</kbd>
    </button>

    <nav>
      <a class="nav-item" routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
        <app-icon name="home" /> Início
      </a>
      <a class="nav-item" routerLink="/notas" routerLinkActive="active">
        <app-icon name="note" /> Notas <span class="count">{{ store.notes().length }}</span>
      </a>
      <a class="nav-item" routerLink="/tarefas" routerLinkActive="active">
        <app-icon name="task" /> Tarefas
        @if (pending()) { <span class="count hot" title="Para hoje ou atrasadas">{{ pending() }}</span> }
      </a>
    </nav>

    <div class="side-head">
      <span>Pastas</span>
      <button class="icon-btn sm" (click)="ui.folderDialog()" aria-label="Nova pasta"><app-icon name="plus" /></button>
    </div>

    <nav class="folders">
      @for (item of visible(); track item.folder.id) {
        <div class="folder-row" [attr.data-color]="item.folder.color" [style.--depth]="item.depth">
          <button class="twisty" [class.open]="!collapsed().has(item.folder.id)" [class.hidden]="!item.hasChildren"
            (click)="toggle(item.folder.id)" aria-label="Expandir ou recolher"><app-icon name="chevron" /></button>
          <a class="nav-item" [routerLink]="['/pasta', item.folder.id]" routerLinkActive="active">
            <app-icon class="folder-icon" [name]="item.folder.icon" />
            <span class="label">{{ item.folder.name }}</span>
          </a>
          <button class="icon-btn sm reveal" [cdkMenuTriggerFor]="menu" [cdkMenuTriggerData]="{ $implicit: item.folder }"
            aria-label="Opções da pasta"><app-icon name="more" /></button>
        </div>
      } @empty {
        <button class="nav-item muted" (click)="ui.folderDialog()"><app-icon name="folderPlus" /> Criar primeira pasta</button>
      }
    </nav>

    <ng-template #menu let-folder>
      <div class="menu" cdkMenu>
        <button cdkMenuItem (cdkMenuItemTriggered)="ui.folderDialog({ id: folder.id })"><app-icon name="pencil" /> Editar</button>
        <button cdkMenuItem (cdkMenuItemTriggered)="ui.folderDialog({ parentId: folder.id })"><app-icon name="folderPlus" /> Nova subpasta</button>
        <button cdkMenuItem class="danger" (cdkMenuItemTriggered)="remove(folder)"><app-icon name="trash" /> Excluir</button>
      </div>
    </ng-template>

    <div class="side-foot">
      <a class="nav-item" routerLink="/lixeira" routerLinkActive="active">
        <app-icon name="trash" /> Lixeira
        @if (store.trashCount()) { <span class="count">{{ store.trashCount() }}</span> }
      </a>
      <button class="nav-item" [cdkMenuTriggerFor]="backup"><app-icon name="download" /> Backup</button>
      <button class="nav-item" (click)="ui.toggleTheme()">
        <app-icon [name]="ui.theme() === 'dark' ? 'sun' : 'moon'" />
        {{ ui.theme() === 'dark' ? 'Tema claro' : 'Tema escuro' }}
      </button>
    </div>

    <ng-template #backup>
      <div class="menu" cdkMenu>
        <button cdkMenuItem (cdkMenuItemTriggered)="download()"><app-icon name="download" /> Baixar backup (.sqlite)</button>
        <button cdkMenuItem (cdkMenuItemTriggered)="file.click()"><app-icon name="upload" /> Restaurar backup</button>
      </div>
    </ng-template>
    <input #file type="file" accept=".sqlite,.db" hidden (change)="restore($any($event.target))" />
  `,
})
export class Sidebar {
  readonly store = inject(Store);
  readonly ui = inject(Ui);

  readonly collapsed = signal<Set<string>>(new Set(JSON.parse(localStorage.getItem('recolhidas') ?? '[]')));

  readonly visible = computed(() => {
    const hidden = new Set<string>();
    const out: { folder: Folder; depth: number; hasChildren: boolean }[] = [];
    for (const { folder, depth } of this.store.tree()) {
      const parent = folder.parentId;
      if (parent && (hidden.has(parent) || this.collapsed().has(parent))) {
        hidden.add(folder.id);
        continue;
      }
      out.push({ folder, depth, hasChildren: this.store.children(folder.id).length > 0 });
    }
    return out;
  });

  readonly pending = computed(() => {
    const today = isoDay();
    return this.store.tasks().filter((t) => t.due && t.due <= today && !this.store.isDone(t)).length;
  });

  toggle(id: string): void {
    const next = new Set(this.collapsed());
    if (!next.delete(id)) next.add(id);
    this.collapsed.set(next);
    localStorage.setItem('recolhidas', JSON.stringify([...next]));
  }

  closeOnNavigate(event: Event): void {
    if ((event.target as HTMLElement).closest('a')) this.ui.menuOpen.set(false);
  }

  remove(folder: Folder): void {
    this.ui.confirm(
      {
        title: `Excluir “${folder.name}”?`,
        message: 'As notas, tarefas e subpastas não são apagadas: elas sobem para o nível de cima.',
        action: 'Excluir pasta',
      },
      () => this.store.deleteFolder(folder.id),
    );
  }

  download(): void {
    const url = URL.createObjectURL(new Blob([this.store.db.export() as BlobPart], { type: 'application/x-sqlite3' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `cantinho-${isoDay()}.sqlite`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  restore(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.ui.confirm(
      {
        title: 'Restaurar este backup?',
        message: `Tudo o que está no app agora será substituído pelo conteúdo de ${file.name}.`,
        action: 'Restaurar',
      },
      () =>
        this.store.restore(file).then(
          () => this.ui.notify('Backup restaurado'),
          () => this.ui.notify('Esse arquivo não é um backup válido. Nada foi alterado.'),
        ),
    );
  }
}
