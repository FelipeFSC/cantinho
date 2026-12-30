import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import {
  ArchiveRestore, ArrowLeft, Bold, BookOpen, Briefcase, CalendarDays, Camera, Check, ChevronRight,
  Code, Coffee, Columns3, Download, Dumbbell, Ellipsis, Flag, Folder, FolderPlus, Gamepad2,
  GraduationCap, Heading1, Heading2, Heart, House, IconNode, Italic, Lightbulb, List, ListChecks,
  ListOrdered, Menu, Moon, Music, NotebookPen, Palette, Pencil, Pin, Plane, Plus, Quote,
  Rocket, Search, ShoppingCart, SquareCheckBig, SquareCode, Star, Strikethrough, Sun, Trash2,
  Upload, Wallet, X,
} from 'lucide';

const ICONS = {
  back: ArrowLeft, bold: Bold, book: BookOpen, briefcase: Briefcase, calendar: CalendarDays,
  camera: Camera, check: Check, chevron: ChevronRight, code: Code, coffee: Coffee,
  codeblock: SquareCode, columns: Columns3, download: Download, gym: Dumbbell, more: Ellipsis,
  flag: Flag, folder: Folder, folderPlus: FolderPlus, game: Gamepad2, graduation: GraduationCap,
  h1: Heading1, h2: Heading2, heart: Heart, home: House, italic: Italic, idea: Lightbulb,
  list: List, checklist: ListChecks, ordered: ListOrdered, menu: Menu, moon: Moon, music: Music,
  note: NotebookPen, palette: Palette, pencil: Pencil, pin: Pin, plane: Plane,
  plus: Plus, quote: Quote, rocket: Rocket, search: Search, cart: ShoppingCart,
  task: SquareCheckBig, star: Star, strike: Strikethrough, sun: Sun, trash: Trash2,
  upload: Upload, wallet: Wallet, x: X, restore: ArchiveRestore,
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;

export const FOLDER_ICONS: IconName[] = [
  'folder', 'book', 'graduation', 'briefcase', 'code', 'idea', 'heart', 'star',
  'rocket', 'palette', 'music', 'game', 'gym', 'wallet', 'cart', 'plane', 'camera', 'coffee',
];

@Component({
  selector: 'app-icon',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[innerHTML]': 'svg()', 'aria-hidden': 'true' },
})
export class Icon {
  private readonly sanitizer = inject(DomSanitizer);
  readonly name = input.required<string>();

  // O SVG é montado só a partir das constantes acima, nunca de dados do usuário.
  readonly svg = computed(() => {
    const node: IconNode = ICONS[this.name() as IconName] ?? Folder;
    const body = node
      .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`)
      .join('');
    return this.sanitizer.bypassSecurityTrustHtml(
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`,
    );
  });
}
