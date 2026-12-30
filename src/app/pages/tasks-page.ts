import { Component } from '@angular/core';
import { TaskBoard } from './task-board';

@Component({
  selector: 'app-tasks-page',
  imports: [TaskBoard],
  template: `
    <div class="page wide">
      <header class="page-head">
        <div><h1>Tarefas</h1><p class="muted">Arraste os cartões entre as colunas ou mude para a visão de lista.</p></div>
      </header>
      <app-task-board />
    </div>
  `,
})
export class TasksPage {}
