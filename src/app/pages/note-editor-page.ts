import {
  Component, DestroyRef, ElementRef, ViewEncapsulation, computed, effect, inject, input, signal, untracked,
  viewChild,
} from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { Editor } from '@tiptap/core';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';
import StarterKit from '@tiptap/starter-kit';
import { ago } from '../core/dates';
import { Store } from '../core/store.service';
import { Ui } from '../core/ui.service';
import { Icon } from '../ui/icon';

interface Tool {
  icon: string;
  label: string;
  mark: string;
  attrs?: Record<string, unknown>;
  run: (editor: Editor) => void;
}

const chain = (e: Editor) => e.chain().focus();

const TOOLS: Tool[] = [
  { icon: 'h1', label: 'Título', mark: 'heading', attrs: { level: 1 }, run: (e) => chain(e).toggleHeading({ level: 1 }).run() },
  { icon: 'h2', label: 'Subtítulo', mark: 'heading', attrs: { level: 2 }, run: (e) => chain(e).toggleHeading({ level: 2 }).run() },
  { icon: 'bold', label: 'Negrito (Ctrl+B)', mark: 'bold', run: (e) => chain(e).toggleBold().run() },
  { icon: 'italic', label: 'Itálico (Ctrl+I)', mark: 'italic', run: (e) => chain(e).toggleItalic().run() },
  { icon: 'strike', label: 'Tachado', mark: 'strike', run: (e) => chain(e).toggleStrike().run() },
  { icon: 'list', label: 'Lista', mark: 'bulletList', run: (e) => chain(e).toggleBulletList().run() },
  { icon: 'ordered', label: 'Lista numerada', mark: 'orderedList', run: (e) => chain(e).toggleOrderedList().run() },
  { icon: 'checklist', label: 'Checklist', mark: 'taskList', run: (e) => chain(e).toggleTaskList().run() },
  { icon: 'quote', label: 'Citação', mark: 'blockquote', run: (e) => chain(e).toggleBlockquote().run() },
  { icon: 'codeblock', label: 'Bloco de código', mark: 'codeBlock', run: (e) => chain(e).toggleCodeBlock().run() },
];

@Component({
  selector: 'app-note-editor-page',
  imports: [Icon, RouterLink],
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (note(); as n) {
      @let folder = store.folder(n.folderId);
      <div class="page narrow" [attr.data-color]="folder?.color ?? null">
        <header class="editor-top">
          <a class="btn ghost" [routerLink]="folder ? ['/pasta', folder.id] : ['/notas']">
            <app-icon name="back" /> {{ folder?.name ?? 'Notas' }}
          </a>
          <span class="spacer"></span>
          <span class="saved muted"><app-icon name="check" /> Salvo {{ ago(n.updatedAt) }}</span>
          <select aria-label="Pasta da nota" (change)="store.setNoteMeta(n.id, { folderId: $any($event.target).value || null })">
            <option value="" [selected]="!n.folderId">Sem pasta</option>
            @for (item of store.tree(); track item.folder.id) {
              <option [value]="item.folder.id" [selected]="n.folderId === item.folder.id">
                {{ '— '.repeat(item.depth) }}{{ item.folder.name }}
              </option>
            }
          </select>
          <button class="icon-btn" [class.on]="n.pinned" (click)="store.setNoteMeta(n.id, { pinned: !n.pinned })"
            [attr.aria-label]="n.pinned ? 'Desafixar' : 'Fixar'"><app-icon name="pin" /></button>
          <button class="icon-btn" (click)="remove(n.id)" aria-label="Mover para a lixeira"><app-icon name="trash" /></button>
        </header>

        <input class="note-title" placeholder="Sem título" [value]="n.title"
          (input)="store.editNote(n.id, { title: $any($event.target).value })" (keydown.enter)="focusBody($event)" />
      </div>
    }
    <div class="page narrow editor-wrap" [hidden]="!note()">
      <div class="toolbar" role="toolbar" aria-label="Formatação">
        @for (tool of tools; track tool.icon) {
          <button type="button" [title]="tool.label" [attr.aria-label]="tool.label" [class.on]="isActive(tool)"
            (mousedown)="$event.preventDefault()" (click)="apply(tool)"><app-icon [name]="tool.icon" /></button>
        }
      </div>
      <div class="editor" #host></div>
    </div>
    @if (!note()) {
      <div class="page"><div class="empty"><h3>Nota não encontrada</h3><a class="btn" routerLink="/notas">Ver notas</a></div></div>
    }
  `,
})
export class NoteEditorPage {
  readonly store = inject(Store);
  private readonly ui = inject(Ui);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  readonly note = computed(() => this.store.notes().find((n) => n.id === this.id()));
  readonly tools = TOOLS;
  readonly ago = ago;

  private editor?: Editor;
  private readonly revision = signal(0);

  constructor() {
    // recria o editor quando troca de nota (histórico de desfazer é por nota)
    effect((onCleanup) => {
      const id = this.id();
      const element = this.host().nativeElement;
      untracked(() => this.mount(id, element));
      onCleanup(() => untracked(() => this.unmount(id)));
    });
    inject(DestroyRef).onDestroy(() => this.editor?.destroy());
  }

  private mount(id: string, element: HTMLElement): void {
    this.editor = new Editor({
      element,
      extensions: [
        StarterKit.configure({ link: { openOnClick: false }, heading: { levels: [1, 2, 3] } }),
        TaskList,
        TaskItem.configure({ nested: true }),
        Placeholder.configure({ placeholder: 'Escreva aqui… digite # para título ou [ ] para checklist' }),
      ],
      content: this.note()?.content ?? '',
      editorProps: { attributes: { 'aria-label': 'Conteúdo da nota', class: 'prose' } },
      onUpdate: ({ editor }) =>
        this.store.editNote(id, { content: editor.getHTML(), text: editor.getText({ blockSeparator: ' ' }) }),
      onTransaction: () => this.revision.update((v) => v + 1),
    });
  }

  private unmount(id: string): void {
    this.editor?.destroy();
    this.editor = undefined;
    // nota abandonada em branco não fica ocupando espaço
    const note = this.store.notes().find((n) => n.id === id);
    if (note && !note.title.trim() && !note.text.trim()) this.store.purgeNote(id);
  }

  isActive(tool: Tool): boolean {
    this.revision();
    return this.editor?.isActive(tool.mark, tool.attrs) ?? false;
  }

  apply(tool: Tool): void {
    if (this.editor) tool.run(this.editor);
  }

  focusBody(event: Event): void {
    event.preventDefault();
    this.editor?.commands.focus('start');
  }

  remove(id: string): void {
    this.ui.trashNote(id);
    void this.router.navigate(['/notas']);
  }
}
