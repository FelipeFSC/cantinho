import { isoDay } from './dates';
import type { Store } from './store.service';

/** Conteúdo de exemplo criado só na primeira abertura. Pode apagar à vontade. */
export function seed(store: Store): void {
  const now = Date.now();

  [
    ['todo', 'A fazer', 'azul', 1, false],
    ['doing', 'Fazendo', 'amarelo', 2, false],
    ['done', 'Concluído', 'verde', 3, true],
  ].forEach(([id, name, color, position, isDone]) =>
    store.insert('columns', { id, name, color, position, isDone }),
  );

  [
    ['pessoal', 'Pessoal', 'rosa', 'heart', null, 1],
    ['estudos', 'Estudos', 'lilas', 'graduation', null, 2],
    ['trabalho', 'Trabalho', 'azul', 'briefcase', null, 3],
    ['cursos', 'Cursos', 'ciano', 'book', 'estudos', 4],
  ].forEach(([id, name, color, icon, parentId, position]) =>
    store.insert('folders', { id, name, color, icon, parentId, position }),
  );

  const note = (
    id: string, folderId: string, title: string, content: string, pinned: boolean, age: number,
  ) =>
    store.insert('notes', {
      id, folderId, title, content, pinned,
      text: content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
      createdAt: now - age, updatedAt: now - age,
    });

  note('boas-vindas', 'pessoal', 'Boas-vindas ao seu Cantinho 👋',
    '<p>Aqui você guarda notas, tarefas e ideias, tudo separado por pastas coloridas.</p>' +
    '<h2>Atalhos úteis</h2><ul><li><p><strong>Ctrl + K</strong> busca qualquer coisa</p></li>' +
    '<li><p>No começo da linha, digite <code>#</code> (título), <code>-</code> (lista) ou <code>[ ]</code> (checklist) e dê um espaço</p></li></ul>' +
    '<h2>Primeiros passos</h2><ul data-type="taskList">' +
    '<li data-type="taskItem" data-checked="true"><p>Abrir o app</p></li>' +
    '<li data-type="taskItem" data-checked="false"><p>Criar minha primeira pasta</p></li>' +
    '<li data-type="taskItem" data-checked="false"><p>Fazer um backup no menu lateral</p></li></ul>' +
    '<blockquote><p>Estas notas e tarefas são exemplos, pode apagar.</p></blockquote>',
    true, 60_000);
  note('ideias', 'trabalho', 'Ideias para a próxima semana',
    '<p>Revisar o quadro na segunda de manhã e escolher três prioridades.</p>', false, 3_600_000 * 5);
  note('leituras', 'cursos', 'Resumo: componentes e signals',
    '<p>Signals guardam estado, <em>computed</em> deriva valores e a tela atualiza sozinha.</p>', false, 86_400_000);

  const task = (
    id: string, folderId: string, columnId: string, title: string,
    priority: number, due: string | null, position: number,
  ) =>
    store.insert('tasks', {
      id, folderId, columnId, title, description: '', priority, due, position,
      createdAt: now, completedAt: columnId === 'done' ? now : null,
    });

  task('t1', 'trabalho', 'todo', 'Planejar a semana', 3, isoDay(), 1);
  task('t2', 'pessoal', 'todo', 'Marcar consulta', 2, isoDay(2), 2);
  task('t3', 'estudos', 'todo', 'Separar material de estudo', 1, null, 3);
  task('t4', 'cursos', 'doing', 'Terminar o módulo de Angular', 2, isoDay(), 1);
  task('t5', 'pessoal', 'done', 'Organizar os arquivos', 0, null, 1);

  ['Assistir às aulas', 'Fazer os exercícios', 'Anotar as dúvidas'].forEach((title, i) =>
    store.insert('subtasks', { id: 's' + i, taskId: 't4', title, done: i === 0, position: i }),
  );
}
