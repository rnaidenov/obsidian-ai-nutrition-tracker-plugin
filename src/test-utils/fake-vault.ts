import { TAbstractFile, TFile, TFolder, Vault } from 'obsidian';

type Listener = (...args: any[]) => any;

export interface EventRef {
  name: string;
  callback: Listener;
}

export function createMemoryVault(initialFiles: Record<string, string> = {}) {
  const files = new Map(Object.entries(initialFiles));
  const folders = new Set<string>();
  const listeners: EventRef[] = [];

  const vault = {
    getAbstractFileByPath(path: string) {
      if (files.has(path)) return new TFile(path);
      if (folders.has(path)) return new TFolder(path);
      return null;
    },
    async read(file: TFile) {
      return files.get(file.path) ?? '';
    },
    async modify(file: TFile, data: string) {
      files.set(file.path, data);
    },
    async create(path: string, data: string) {
      files.set(path, data);
      return new TFile(path);
    },
    async createFolder(path: string) {
      folders.add(path);
      return new TFolder(path);
    },
    async process(file: TFile, fn: (data: string) => string) {
      const result = fn(files.get(file.path) ?? '');
      files.set(file.path, result);
      return result;
    },
    async rename(file: TAbstractFile, newPath: string) {
      const oldPath = file.path;
      const content = files.get(oldPath);
      files.delete(oldPath);
      if (content !== undefined) files.set(newPath, content);
      vault.trigger('rename', new TFile(newPath), oldPath);
    },
    async createBinary(path: string, _data?: ArrayBuffer) {
      return new TFile(path);
    },
    getFiles() {
      return [...files.keys()].map(path => new TFile(path));
    },
    getAllLoadedFiles(): TAbstractFile[] {
      const folderPaths = new Set<string>();
      const addParents = (path: string) => {
        const parts = path.split('/');
        for (let i = 1; i < parts.length; i++) folderPaths.add(parts.slice(0, i).join('/'));
      };
      for (const path of files.keys()) addParents(path);
      for (const path of folders) {
        folderPaths.add(path);
        addParents(path);
      }
      return [
        ...[...files.keys()].map(path => new TFile(path)),
        ...[...folderPaths].map(path => new TFolder(path)),
      ];
    },
    on(name: string, callback: Listener): EventRef {
      const ref = { name, callback };
      listeners.push(ref);
      return ref;
    },
    offref(ref: EventRef) {
      const index = listeners.indexOf(ref);
      if (index > -1) listeners.splice(index, 1);
    },
    trigger(name: string, ...args: any[]) {
      for (const ref of [...listeners]) {
        if (ref.name === name) ref.callback(...args);
      }
    },
  };

  return { vault, files, folders };
}

export function createFakeVault(initialFiles: Record<string, string> = {}) {
  const { vault: memory, files, folders } = createMemoryVault(initialFiles);

  const vault = {} as Record<string, unknown>;
  for (const [key, impl] of Object.entries(memory)) {
    vault[key] = jest.fn(impl as (...args: any[]) => any);
  }

  return { vault: vault as unknown as Vault, files, folders };
}
