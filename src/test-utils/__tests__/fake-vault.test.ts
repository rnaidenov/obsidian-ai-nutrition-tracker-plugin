import * as fs from 'fs';
import * as path from 'path';
import { TFile, TFolder } from 'obsidian';
import { createFakeVault, createMemoryVault } from '../fake-vault';

describe('createMemoryVault', () => {
  it('round-trips create, read, modify and process', async () => {
    const { vault, files } = createMemoryVault();
    const file = await vault.create('a/note.md', 'one');
    expect(await vault.read(file)).toBe('one');
    await vault.modify(file, 'two');
    expect(files.get('a/note.md')).toBe('two');
    const result = await vault.process(file, data => `${data}!`);
    expect(result).toBe('two!');
    expect(await vault.read(file)).toBe('two!');
  });

  it('returns files and derived folders from getAllLoadedFiles', () => {
    const { vault } = createMemoryVault({ 'a/b/c.md': 'x' });
    const all = vault.getAllLoadedFiles();
    const fileEntries = all.filter(f => f instanceof TFile).map(f => f.path);
    const folderEntries = all.filter(f => f instanceof TFolder).map(f => f.path);
    expect(fileEntries).toEqual(['a/b/c.md']);
    expect(folderEntries.sort()).toEqual(['a', 'a/b']);
  });

  it('includes created folders and their parents', async () => {
    const { vault } = createMemoryVault();
    await vault.createFolder('x/y');
    const folderEntries = vault.getAllLoadedFiles().map(f => f.path);
    expect(folderEntries.sort()).toEqual(['x', 'x/y']);
  });

  it('calls rename listeners with the new file and the old path', async () => {
    const { vault, files } = createMemoryVault({ 'old.md': 'x' });
    const cb = jest.fn();
    vault.on('rename', cb);
    await vault.rename(new TFile('old.md'), 'new.md');
    expect(files.get('new.md')).toBe('x');
    expect(cb).toHaveBeenCalledTimes(1);
    const [newFile, oldPath] = cb.mock.calls[0];
    expect(newFile).toBeInstanceOf(TFile);
    expect(newFile.path).toBe('new.md');
    expect(oldPath).toBe('old.md');
  });

  it('stops calling a listener after offref', async () => {
    const { vault } = createMemoryVault({ 'old.md': 'x' });
    const cb = jest.fn();
    const ref = vault.on('rename', cb);
    vault.offref(ref);
    await vault.rename(new TFile('old.md'), 'new.md');
    expect(cb).not.toHaveBeenCalled();
  });

  it('has no jest reference before createFakeVault', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', 'fake-vault.ts'), 'utf8');
    const memoryPart = source.split('export function createFakeVault')[0];
    expect(memoryPart).not.toMatch(/jest\./);
  });
});

describe('createFakeVault', () => {
  it('wraps methods in jest mock functions', async () => {
    const { vault, files } = createFakeVault();
    await vault.create('n.md', 'body');
    expect(jest.isMockFunction(vault.create)).toBe(true);
    expect(vault.create).toHaveBeenCalledWith('n.md', 'body');
    expect(files.get('n.md')).toBe('body');
  });
});
