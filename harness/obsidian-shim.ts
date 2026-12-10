import { createMemoryVault } from '../src/test-utils/fake-vault';
import { TFile } from '../__mocks__/obsidian';

export * from '../__mocks__/obsidian';

export interface DomElementInfo {
  cls?: string | string[];
  text?: string;
  attr?: Record<string, string | number | boolean | null>;
  title?: string;
  type?: string;
  value?: string;
  placeholder?: string;
  href?: string;
}

declare global {
  interface HTMLElement {
    createEl<K extends keyof HTMLElementTagNameMap>(
      tag: K,
      o?: DomElementInfo | string,
      callback?: (el: HTMLElementTagNameMap[K]) => void
    ): HTMLElementTagNameMap[K];
    createDiv(o?: DomElementInfo | string, callback?: (el: HTMLDivElement) => void): HTMLDivElement;
    createSpan(o?: DomElementInfo | string, callback?: (el: HTMLSpanElement) => void): HTMLSpanElement;
    empty(): void;
    addClass(...classes: string[]): void;
    removeClass(...classes: string[]): void;
    toggleClass(classes: string | string[], value: boolean): void;
    hasClass(cls: string): boolean;
    setText(text: string | DocumentFragment): void;
    setAttr(name: string, value: string | number | boolean | null): void;
    detach(): void;
  }
  interface String {
    contains(target: string): boolean;
  }
}

const splitClasses = (classes: string[]): string[] =>
  classes.reduce<string[]>((all, c) => all.concat(c.split(/\s+/).filter(Boolean)), []);

function createElement(parent: HTMLElement, tag: string, o?: DomElementInfo | string, callback?: (el: any) => void) {
  const info: DomElementInfo = typeof o === 'string' ? { cls: o } : o ?? {};
  const el = document.createElement(tag);
  if (info.cls) el.classList.add(...splitClasses(Array.isArray(info.cls) ? info.cls : [info.cls]));
  if (info.text !== undefined) el.textContent = info.text;
  if (info.type !== undefined) el.setAttribute('type', info.type);
  if (info.title !== undefined) el.setAttribute('title', info.title);
  if (info.placeholder !== undefined) el.setAttribute('placeholder', info.placeholder);
  if (info.href !== undefined) el.setAttribute('href', info.href);
  if (info.value !== undefined) (el as HTMLInputElement).value = info.value;
  if (info.attr) {
    for (const key of Object.keys(info.attr)) {
      const value = info.attr[key];
      if (value === null || value === false) continue;
      el.setAttribute(key, value === true ? '' : String(value));
    }
  }
  parent.appendChild(el);
  if (callback) callback(el);
  return el;
}

export function installDomHelpers(): void {
  const proto = HTMLElement.prototype as any;
  const define = (name: string, fn: (this: HTMLElement, ...args: any[]) => any) => {
    if (!(name in proto)) Object.defineProperty(proto, name, { value: fn, configurable: true, writable: true });
  };

  define('createEl', function (tag, o, callback) {
    return createElement(this, tag, o, callback);
  });
  define('createDiv', function (o, callback) {
    return createElement(this, 'div', o, callback);
  });
  define('createSpan', function (o, callback) {
    return createElement(this, 'span', o, callback);
  });
  define('empty', function () {
    while (this.firstChild) this.removeChild(this.firstChild);
  });
  define('addClass', function (...classes: string[]) {
    this.classList.add(...splitClasses(classes));
  });
  define('removeClass', function (...classes: string[]) {
    this.classList.remove(...splitClasses(classes));
  });
  define('toggleClass', function (classes: string | string[], value: boolean) {
    for (const c of splitClasses(Array.isArray(classes) ? classes : [classes])) this.classList.toggle(c, value);
  });
  define('hasClass', function (cls: string) {
    return this.classList.contains(cls);
  });
  define('setText', function (text: string | DocumentFragment) {
    this.empty();
    if (typeof text === 'string') this.textContent = text;
    else this.appendChild(text);
  });
  define('setAttr', function (name: string, value: string | number | boolean | null) {
    if (value === null || value === false) this.removeAttribute(name);
    else this.setAttribute(name, value === true ? '' : String(value));
  });
  define('detach', function () {
    this.remove();
  });

  if (!(String.prototype as any).contains) {
    Object.defineProperty(String.prototype, 'contains', {
      value: function (this: string, target: string) {
        return this.indexOf(target) !== -1;
      },
      configurable: true,
      writable: true,
    });
  }
}

if (typeof HTMLElement !== 'undefined') installDomHelpers();

export const notices: string[] = [];

export class Notice {
  noticeEl: HTMLElement | null = null;

  constructor(message: string, timeout?: number) {
    notices.push(message);
    if (typeof document === 'undefined') return;
    let container = document.body.querySelector<HTMLElement>('.notice-container');
    if (!container) container = document.body.createDiv('notice-container');
    this.noticeEl = container.createDiv({ cls: 'notice', text: message });
    setTimeout(() => this.hide(), timeout ?? 4000);
  }

  hide(): void {
    this.noticeEl?.remove();
  }
}

type MemoryVault = ReturnType<typeof createMemoryVault>;

export class App {
  vault: MemoryVault['vault'];
  files: MemoryVault['files'];
  workspace: { getLeaf(): { openFile(file: TFile): Promise<void> } };
  fileManager: { trashFile(file: { path: string }): Promise<void> };

  constructor(memory: MemoryVault = createMemoryVault(), onOpenFile?: (file: TFile) => void) {
    this.vault = memory.vault;
    this.files = memory.files;
    this.workspace = {
      getLeaf: () => ({
        openFile: async (file: TFile) => {
          onOpenFile?.(file);
        },
      }),
    };
    this.fileManager = {
      trashFile: async file => {
        memory.files.delete(file.path);
      },
    };
  }
}

export interface PluginManifest {
  id: string;
  name?: string;
  version?: string;
  [key: string]: unknown;
}

export interface Command {
  id: string;
  name: string;
  callback?: () => void;
}

export class Plugin {
  app: App;
  manifest: PluginManifest;
  data: unknown;
  commands: Record<string, Command> = {};
  settingTabs: PluginSettingTab[] = [];
  ribbonIcons: { icon: string; title: string; callback: (evt: MouseEvent) => void; el: HTMLElement }[] = [];
  private cleanups: (() => void)[] = [];

  constructor(app: App, manifest: PluginManifest, initialData?: unknown) {
    this.app = app;
    this.manifest = manifest;
    this.data = initialData ?? null;
  }

  async onload(): Promise<void> {}

  onunload(): void {}

  async loadData(): Promise<any> {
    return this.data;
  }

  async saveData(data: unknown): Promise<void> {
    this.data = data;
  }

  addRibbonIcon(icon: string, title: string, callback: (evt: MouseEvent) => void): HTMLElement {
    const el = document.createElement('div');
    el.className = 'clickable-icon side-dock-ribbon-action';
    el.setAttribute('aria-label', title);
    this.ribbonIcons.push({ icon, title, callback, el });
    return el;
  }

  addCommand(command: Command): Command {
    this.commands[command.id] = command;
    return command;
  }

  addSettingTab(tab: PluginSettingTab): void {
    this.settingTabs.push(tab);
  }

  registerDomEvent(el: Document | HTMLElement | Window, type: string, handler: (evt: any) => any): void {
    el.addEventListener(type, handler);
    this.cleanups.push(() => el.removeEventListener(type, handler));
  }

  registerEvent(ref: unknown): void {
    this.cleanups.push(() => this.app.vault.offref(ref as any));
  }

  unload(): void {
    this.onunload();
    const cleanups = this.cleanups;
    this.cleanups = [];
    cleanups.forEach(cleanup => cleanup());
  }
}

export class Modal {
  app: App;
  containerEl: HTMLElement;
  modalEl: HTMLElement;
  titleEl: HTMLElement;
  contentEl: HTMLElement;
  private isOpen = false;

  constructor(app: App) {
    this.app = app;
    this.containerEl = document.createElement('div');
    this.containerEl.className = 'modal-container mod-dim';
    const bg = this.containerEl.createDiv('modal-bg');
    this.modalEl = this.containerEl.createDiv('modal');
    const closeButton = this.modalEl.createDiv('modal-close-button');
    this.titleEl = this.modalEl.createDiv('modal-title');
    this.contentEl = this.modalEl.createDiv('modal-content');
    bg.addEventListener('click', () => this.close());
    closeButton.addEventListener('click', () => this.close());
  }

  open(): void {
    this.isOpen = true;
    document.body.appendChild(this.containerEl);
    this.onOpen();
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.onClose();
    this.containerEl.remove();
  }

  setTitle(title: string): this {
    this.titleEl.setText(title);
    return this;
  }

  onOpen(): void {}

  onClose(): void {}
}

export class TextComponent {
  inputEl: HTMLInputElement;

  constructor(containerEl: HTMLElement) {
    this.inputEl = containerEl.createEl('input', { type: 'text' });
  }

  setValue(value: string): this {
    this.inputEl.value = value;
    return this;
  }

  getValue(): string {
    return this.inputEl.value;
  }

  setPlaceholder(placeholder: string): this {
    this.inputEl.setAttribute('placeholder', placeholder);
    return this;
  }

  onChange(callback: (value: string) => any): this {
    this.inputEl.addEventListener('input', () => callback(this.inputEl.value));
    return this;
  }

  setDisabled(disabled: boolean): this {
    this.inputEl.disabled = disabled;
    return this;
  }
}

export class TextAreaComponent {
  inputEl: HTMLTextAreaElement;

  constructor(containerEl: HTMLElement) {
    this.inputEl = containerEl.createEl('textarea');
  }

  setValue(value: string): this {
    this.inputEl.value = value;
    return this;
  }

  getValue(): string {
    return this.inputEl.value;
  }

  setPlaceholder(placeholder: string): this {
    this.inputEl.setAttribute('placeholder', placeholder);
    return this;
  }

  onChange(callback: (value: string) => any): this {
    this.inputEl.addEventListener('input', () => callback(this.inputEl.value));
    return this;
  }

  setDisabled(disabled: boolean): this {
    this.inputEl.disabled = disabled;
    return this;
  }
}

export class ToggleComponent {
  toggleEl: HTMLElement;
  private checkboxEl: HTMLInputElement;
  private changeCallback: ((value: boolean) => any) | null = null;

  constructor(containerEl: HTMLElement) {
    this.toggleEl = containerEl.createDiv('checkbox-container');
    this.checkboxEl = this.toggleEl.createEl('input', { type: 'checkbox' });
    this.checkboxEl.style.display = 'none';
    this.toggleEl.addEventListener('click', () => {
      if (this.toggleEl.hasClass('is-disabled')) return;
      this.setValue(!this.getValue());
      this.changeCallback?.(this.getValue());
    });
  }

  setValue(value: boolean): this {
    this.checkboxEl.checked = value;
    this.toggleEl.toggleClass('is-enabled', value);
    return this;
  }

  getValue(): boolean {
    return this.checkboxEl.checked;
  }

  onChange(callback: (value: boolean) => any): this {
    this.changeCallback = callback;
    return this;
  }

  setDisabled(disabled: boolean): this {
    this.toggleEl.toggleClass('is-disabled', disabled);
    return this;
  }
}

export class DropdownComponent {
  selectEl: HTMLSelectElement;

  constructor(containerEl: HTMLElement) {
    this.selectEl = containerEl.createEl('select', 'dropdown');
  }

  addOption(value: string, display: string): this {
    this.selectEl.createEl('option', { text: display, value });
    return this;
  }

  setValue(value: string): this {
    this.selectEl.value = value;
    return this;
  }

  getValue(): string {
    return this.selectEl.value;
  }

  onChange(callback: (value: string) => any): this {
    this.selectEl.addEventListener('change', () => callback(this.selectEl.value));
    return this;
  }

  setDisabled(disabled: boolean): this {
    this.selectEl.disabled = disabled;
    return this;
  }
}

export class ButtonComponent {
  buttonEl: HTMLButtonElement;

  constructor(containerEl: HTMLElement) {
    this.buttonEl = containerEl.createEl('button');
  }

  setButtonText(name: string): this {
    this.buttonEl.setText(name);
    return this;
  }

  setCta(): this {
    this.buttonEl.addClass('mod-cta');
    return this;
  }

  onClick(callback: (evt: MouseEvent) => any): this {
    this.buttonEl.addEventListener('click', callback);
    return this;
  }

  setDisabled(disabled: boolean): this {
    this.buttonEl.disabled = disabled;
    return this;
  }
}

type SettingComponent = { setDisabled(disabled: boolean): unknown };

export class Setting {
  settingEl: HTMLElement;
  infoEl: HTMLElement;
  nameEl: HTMLElement;
  descEl: HTMLElement;
  controlEl: HTMLElement;
  private components: SettingComponent[] = [];

  constructor(containerEl: HTMLElement) {
    this.settingEl = containerEl.createDiv('setting-item');
    this.infoEl = this.settingEl.createDiv('setting-item-info');
    this.nameEl = this.infoEl.createDiv('setting-item-name');
    this.descEl = this.infoEl.createDiv('setting-item-description');
    this.controlEl = this.settingEl.createDiv('setting-item-control');
  }

  setName(name: string | DocumentFragment): this {
    this.nameEl.setText(name);
    return this;
  }

  setDesc(desc: string | DocumentFragment): this {
    this.descEl.setText(desc);
    return this;
  }

  setClass(cls: string): this {
    this.settingEl.addClass(cls);
    return this;
  }

  setHeading(): this {
    this.settingEl.addClass('setting-item-heading');
    return this;
  }

  setDisabled(disabled: boolean): this {
    this.settingEl.toggleClass('is-disabled', disabled);
    this.components.forEach(component => component.setDisabled(disabled));
    return this;
  }

  private add<T extends SettingComponent>(component: T, cb: (component: T) => any): this {
    this.components.push(component);
    cb(component);
    return this;
  }

  addText(cb: (component: TextComponent) => any): this {
    return this.add(new TextComponent(this.controlEl), cb);
  }

  addTextArea(cb: (component: TextAreaComponent) => any): this {
    return this.add(new TextAreaComponent(this.controlEl), cb);
  }

  addToggle(cb: (component: ToggleComponent) => any): this {
    return this.add(new ToggleComponent(this.controlEl), cb);
  }

  addDropdown(cb: (component: DropdownComponent) => any): this {
    return this.add(new DropdownComponent(this.controlEl), cb);
  }

  addButton(cb: (component: ButtonComponent) => any): this {
    return this.add(new ButtonComponent(this.controlEl), cb);
  }
}

export class PluginSettingTab {
  app: App;
  plugin: Plugin;
  containerEl: HTMLElement;

  constructor(app: App, plugin: Plugin) {
    this.app = app;
    this.plugin = plugin;
    this.containerEl = document.createElement('div');
    this.containerEl.className = 'vertical-tab-content';
  }

  display(): void {}

  hide(): void {}
}

export abstract class AbstractInputSuggest<T> {
  app: App;
  protected inputEl: HTMLInputElement | HTMLDivElement;
  private popoverEl: HTMLElement | null = null;

  constructor(app: App, inputEl: HTMLInputElement | HTMLDivElement) {
    this.app = app;
    this.inputEl = inputEl;
    inputEl.addEventListener('input', () => this.open((inputEl as HTMLInputElement).value));
  }

  protected abstract getSuggestions(input: string): T[] | Promise<T[]>;
  abstract renderSuggestion(value: T, el: HTMLElement): void;
  abstract selectSuggestion(value: T, evt: MouseEvent | KeyboardEvent): void;

  setValue(value: string): void {
    (this.inputEl as HTMLInputElement).value = value;
  }

  close(): void {
    this.popoverEl?.remove();
    this.popoverEl = null;
  }

  private async open(input: string): Promise<void> {
    const suggestions = await this.getSuggestions(input);
    this.close();
    if (suggestions.length === 0) return;
    this.popoverEl = document.body.createDiv('suggestion-container');
    for (const value of suggestions) {
      const itemEl = this.popoverEl.createDiv('suggestion').createDiv('suggestion-item');
      this.renderSuggestion(value, itemEl);
      itemEl.addEventListener('click', evt => this.selectSuggestion(value, evt));
    }
  }
}
