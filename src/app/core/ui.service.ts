import { Dialog } from '@angular/cdk/dialog';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ConfirmDialog, ConfirmData } from '../ui/confirm-dialog';
import { FolderDialog, FolderData } from '../ui/folder-dialog';
import { Palette } from '../ui/palette';
import { TaskDrawer } from '../ui/task-drawer';
import { Store } from './store.service';

export interface Toast {
  message: string;
  undo?: () => void;
}

@Injectable({ providedIn: 'root' })
export class Ui {
  private readonly dialog = inject(Dialog);
  private readonly router = inject(Router);
  private readonly store = inject(Store);
  private toastTimer?: ReturnType<typeof setTimeout>;

  readonly theme = signal(document.documentElement.dataset['theme'] ?? 'dark');
  readonly toast = signal<Toast | null>(null);
  readonly menuOpen = signal(false);

  toggleTheme(): void {
    const next = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    document.documentElement.dataset['theme'] = next;
    localStorage.setItem('tema', next);
  }

  notify(message: string, undo?: () => void): void {
    clearTimeout(this.toastTimer);
    this.toast.set({ message, undo });
    this.toastTimer = setTimeout(() => this.toast.set(null), 6000);
  }

  newNote(folderId: string | null = null): void {
    void this.router.navigate(['/notas', this.store.addNote(folderId)]);
  }

  trashNote(id: string): void {
    this.store.setNoteMeta(id, { deletedAt: Date.now() });
    this.notify('Nota movida para a lixeira', () => this.store.setNoteMeta(id, { deletedAt: null }));
  }

  trashTask(id: string): void {
    this.store.trashTask(id);
    this.notify('Tarefa movida para a lixeira', () => this.store.restoreTask(id));
  }

  editTask(taskId: string): void {
    this.dialog.open(TaskDrawer, {
      data: taskId,
      panelClass: 'drawer-panel',
      autoFocus: 'dialog',
      ariaLabel: 'Detalhes da tarefa',
    });
  }

  newTask(data: { folderId?: string | null; columnId?: string; due?: string | null } = {}): void {
    const id = this.store.addTask({ title: '', ...data });
    const ref = this.dialog.open(TaskDrawer, {
      data: id,
      panelClass: 'drawer-panel',
      autoFocus: '.drawer-title',
      ariaLabel: 'Nova tarefa',
    });
    // tarefa fechada sem título é descartada
    ref.closed.subscribe(() => {
      const task = this.store.tasks().find((t) => t.id === id);
      if (task && !task.title.trim()) this.store.purgeTask(id);
    });
  }

  folderDialog(data: FolderData = {}): void {
    this.dialog.open(FolderDialog, { data, ariaLabel: 'Pasta' });
  }

  confirm(data: ConfirmData, action: () => void): void {
    this.dialog
      .open<boolean>(ConfirmDialog, { data, ariaLabel: data.title })
      .closed.subscribe((ok) => ok && action());
  }

  search(): void {
    if (this.dialog.openDialogs.length) return;
    this.dialog.open(Palette, { panelClass: 'palette-panel', ariaLabel: 'Busca rápida' });
  }
}
