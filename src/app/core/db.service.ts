import { Injectable, signal } from '@angular/core';
import initSqlJs, { Database, SqlJsStatic, SqlValue } from 'sql.js';

const IDB_NAME = 'cantinho';
const IDB_STORE = 'arquivo';
const IDB_KEY = 'banco.sqlite';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS folders (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, color TEXT NOT NULL, icon TEXT NOT NULL,
  parent_id TEXT, position REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY, folder_id TEXT, title TEXT NOT NULL, content TEXT NOT NULL,
  text TEXT NOT NULL, pinned INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);
CREATE TABLE IF NOT EXISTS columns (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, color TEXT NOT NULL,
  position REAL NOT NULL, is_done INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY, folder_id TEXT, column_id TEXT NOT NULL, title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '', priority INTEGER NOT NULL DEFAULT 0, due TEXT,
  position REAL NOT NULL, created_at INTEGER NOT NULL, completed_at INTEGER, deleted_at INTEGER
);
CREATE TABLE IF NOT EXISTS subtasks (
  id TEXT PRIMARY KEY, task_id TEXT NOT NULL, title TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0, position REAL NOT NULL
);
`;

/**
 * SQLite (compilado para WebAssembly) rodando no navegador.
 * O arquivo do banco é gravado no IndexedDB após cada alteração.
 */
@Injectable({ providedIn: 'root' })
export class DbService {
  private sql!: SqlJsStatic;
  private db!: Database;
  private idb!: IDBDatabase;
  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly saveError = signal(false);
  isNew = false;

  /** Retorna false se o banco já está aberto em outra aba (evita sobrescrever dados). */
  async open(): Promise<boolean> {
    if (!(await this.acquireLock())) return false;

    this.sql = await initSqlJs({ locateFile: (file) => file });
    this.idb = await this.openIdb();
    const bytes = await this.read();
    this.isNew = !bytes;
    this.db = bytes ? new this.sql.Database(bytes) : new this.sql.Database();
    this.db.run(SCHEMA);
    void navigator.storage?.persist?.();

    addEventListener('pagehide', () => this.flush());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.flush();
    });
    return true;
  }

  query<T>(sql: string, params: SqlValue[] = []): T[] {
    const stmt = this.db.prepare(sql);
    stmt.bind(params);
    const rows: T[] = [];
    while (stmt.step()) rows.push(stmt.getAsObject() as T);
    stmt.free();
    return rows;
  }

  run(sql: string, params: SqlValue[] = []): void {
    this.db.run(sql, params);
    this.schedule();
  }

  export(): Uint8Array {
    return this.db.export();
  }

  /** Substitui o banco por um backup, só depois de validar o arquivo. */
  async restore(bytes: Uint8Array): Promise<void> {
    const next = new this.sql.Database(bytes);
    for (const table of ['folders', 'notes', 'columns', 'tasks', 'subtasks']) {
      next.exec(`SELECT 1 FROM ${table} LIMIT 1`);
    }
    this.db.close();
    this.db = next;
    await this.write(this.db.export());
  }

  private schedule(): void {
    this.timer ??= setTimeout(() => this.flush(), 300);
  }

  flush(): void {
    if (this.timer === null) return;
    clearTimeout(this.timer);
    this.timer = null;
    this.write(this.db.export()).catch(() => this.saveError.set(true));
  }

  private acquireLock(): Promise<boolean> {
    if (!navigator.locks) return Promise.resolve(true);
    return new Promise((resolve) => {
      void navigator.locks.request('cantinho-db', { ifAvailable: true }, (lock) => {
        resolve(!!lock);
        return lock ? new Promise<never>(() => {}) : undefined;
      });
    });
  }

  private openIdb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  private read(): Promise<Uint8Array | undefined> {
    return new Promise((resolve, reject) => {
      const req = this.idb.transaction(IDB_STORE).objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  private write(bytes: Uint8Array): Promise<void> {
    return new Promise((resolve, reject) => {
      const tx = this.idb.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(bytes, IDB_KEY);
      tx.oncomplete = () => {
        this.saveError.set(false);
        resolve();
      };
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  }
}
