import { Routes } from '@angular/router';
import { FolderPage } from './pages/folder-page';
import { HomePage } from './pages/home-page';
import { NoteEditorPage } from './pages/note-editor-page';
import { NotesPage } from './pages/notes-page';
import { TasksPage } from './pages/tasks-page';
import { TrashPage } from './pages/trash-page';

export const routes: Routes = [
  { path: '', component: HomePage, title: 'Início · Cantinho' },
  { path: 'notas', component: NotesPage, title: 'Notas · Cantinho' },
  { path: 'notas/:id', component: NoteEditorPage, title: 'Nota · Cantinho' },
  { path: 'tarefas', component: TasksPage, title: 'Tarefas · Cantinho' },
  { path: 'pasta/:id', component: FolderPage, title: 'Pasta · Cantinho' },
  { path: 'lixeira', component: TrashPage, title: 'Lixeira · Cantinho' },
  { path: '**', redirectTo: '' },
];
