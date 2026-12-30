export interface Folder {
  id: string;
  name: string;
  color: string;
  icon: string;
  parentId: string | null;
  position: number;
}

export interface Note {
  id: string;
  folderId: string | null;
  title: string;
  content: string;
  text: string;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export interface Column {
  id: string;
  name: string;
  color: string;
  position: number;
  isDone: boolean;
}

export interface Subtask {
  id: string;
  taskId: string;
  title: string;
  done: boolean;
  position: number;
}

export interface Task {
  id: string;
  folderId: string | null;
  columnId: string;
  title: string;
  description: string;
  priority: number;
  due: string | null;
  position: number;
  createdAt: number;
  completedAt: number | null;
  deletedAt: number | null;
}

export const COLORS = [
  { id: 'azul', nome: 'Azul' },
  { id: 'ciano', nome: 'Ciano' },
  { id: 'verde', nome: 'Verde' },
  { id: 'lima', nome: 'Lima' },
  { id: 'amarelo', nome: 'Amarelo' },
  { id: 'laranja', nome: 'Laranja' },
  { id: 'rosa', nome: 'Rosa' },
  { id: 'lilas', nome: 'Lilás' },
];

export const PRIORITIES = [
  { value: 0, label: 'Sem prioridade', color: '' },
  { value: 1, label: 'Baixa', color: 'verde' },
  { value: 2, label: 'Média', color: 'amarelo' },
  { value: 3, label: 'Alta', color: 'rosa' },
];
