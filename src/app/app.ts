import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { Store } from './core/store.service';
import { Ui } from './core/ui.service';
import { Icon } from './ui/icon';
import { Sidebar } from './ui/sidebar';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Sidebar, Icon],
  host: { '(document:keydown)': 'shortcut($event)' },
  template: `
    @switch (state()) {
      @case ('ready') {
        <app-sidebar />
        <div class="scrim" [class.open]="ui.menuOpen()" (click)="ui.menuOpen.set(false)"></div>
        <main id="conteudo">
          <header class="mobile-bar">
            <button class="icon-btn" (click)="ui.menuOpen.set(true)" aria-label="Abrir menu"><app-icon name="menu" /></button>
            <strong>Cantinho</strong>
            <button class="icon-btn" (click)="ui.search()" aria-label="Buscar"><app-icon name="search" /></button>
          </header>
          <router-outlet />
        </main>
        @if (ui.toast(); as toast) {
          <div class="toast" role="status">
            {{ toast.message }}
            @if (toast.undo) { <button (click)="toast.undo(); ui.toast.set(null)">Desfazer</button> }
          </div>
        }
        @if (store.db.saveError()) {
          <div class="toast error" role="alert">Não consegui salvar no navegador. Baixe um backup agora.</div>
        }
      }
      @case ('locked') {
        <div class="gate"><h1>O Cantinho já está aberto</h1><p>Feche a outra aba e recarregue esta página. Assim uma não sobrescreve a outra.</p></div>
      }
      @case ('error') {
        <div class="gate"><h1>Não consegui abrir o banco</h1><p>{{ error() }}</p></div>
      }
    }
  `,
})
export class App {
  readonly store = inject(Store);
  readonly ui = inject(Ui);
  readonly state = signal<'loading' | 'ready' | 'locked' | 'error'>('loading');
  readonly error = signal('');

  constructor() {
    this.store.init().then(
      (ok) => this.state.set(ok ? 'ready' : 'locked'),
      (e) => {
        this.error.set(String(e));
        this.state.set('error');
      },
    );
    inject(Router).events.subscribe((e) => {
      if (e instanceof NavigationEnd) document.getElementById('conteudo')?.scrollTo(0, 0);
    });
  }

  shortcut(event: KeyboardEvent): void {
    if (this.state() === 'ready' && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.ui.search();
    }
  }
}
