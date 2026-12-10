/** @jest-environment jsdom */
import {
  App,
  Modal,
  Notice,
  Plugin,
  Setting,
  notices,
  requestUrl,
  setRequestUrlHandler,
} from '../obsidian-shim';
import { ConfirmModal } from '../../src/ui/components/ConfirmModal';

afterEach(() => {
  document.body.innerHTML = '';
  setRequestUrlHandler(null);
});

test('obsidian resolves to the shim in the harness project', () => {
  const obsidian = require('obsidian');
  for (const name of ['Modal', 'Plugin', 'Setting', 'PluginSettingTab', 'AbstractInputSuggest']) {
    expect(obsidian[name]).toBeDefined();
  }
  expect(obsidian.Modal).toBe(Modal);
});

describe('Setting', () => {
  test('builds the setting item DOM', () => {
    const container = document.createElement('div');
    new Setting(container).setName('Name').setDesc('Desc');
    expect(container.querySelector('.setting-item .setting-item-name')?.textContent).toBe('Name');
    expect(container.querySelector('.setting-item-description')?.textContent).toBe('Desc');
    expect(container.querySelector('.setting-item-control')).not.toBeNull();
  });

  test('setHeading adds the heading class', () => {
    const setting = new Setting(document.createElement('div')).setHeading();
    expect(setting.settingEl.classList.contains('setting-item-heading')).toBe(true);
  });

  test('addText fires onChange on input', () => {
    const onChange = jest.fn();
    const setting = new Setting(document.createElement('div')).addText(t => t.setValue('a').onChange(onChange));
    const input = setting.controlEl.querySelector('input') as HTMLInputElement;
    expect(input.value).toBe('a');
    input.value = 'b';
    input.dispatchEvent(new Event('input'));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  test('addToggle flips is-enabled and fires onChange', () => {
    const onChange = jest.fn();
    const setting = new Setting(document.createElement('div')).addToggle(t => t.setValue(false).onChange(onChange));
    const toggle = setting.controlEl.querySelector('.checkbox-container') as HTMLElement;
    expect(toggle.classList.contains('is-enabled')).toBe(false);
    toggle.click();
    expect(toggle.classList.contains('is-enabled')).toBe(true);
    expect(onChange).toHaveBeenCalledWith(true);
    toggle.click();
    expect(toggle.classList.contains('is-enabled')).toBe(false);
  });

  test('addDropdown fires onChange on change', () => {
    const onChange = jest.fn();
    const setting = new Setting(document.createElement('div')).addDropdown(d =>
      d.addOption('a', 'A').addOption('b', 'B').setValue('a').onChange(onChange)
    );
    const select = setting.controlEl.querySelector('select.dropdown') as HTMLSelectElement;
    select.value = 'b';
    select.dispatchEvent(new Event('change'));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  test('addButton supports cta, click and disabled', () => {
    const onClick = jest.fn();
    const setting = new Setting(document.createElement('div')).addButton(b =>
      b.setButtonText('Go').setCta().onClick(onClick)
    );
    const button = setting.controlEl.querySelector('button') as HTMLButtonElement;
    expect(button.textContent).toBe('Go');
    expect(button.classList.contains('mod-cta')).toBe(true);
    button.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    setting.setDisabled(true);
    expect(button.disabled).toBe(true);
  });
});

describe('Modal', () => {
  test('open adds the modal DOM and close removes it', () => {
    const onOpen = jest.fn();
    const onClose = jest.fn();
    class TestModal extends Modal {
      onOpen = onOpen;
      onClose = onClose;
    }
    const modal = new TestModal(new App());
    modal.open();
    expect(document.body.querySelector('.modal-container .modal .modal-content')).not.toBeNull();
    expect(onOpen).toHaveBeenCalled();
    modal.close();
    expect(onClose).toHaveBeenCalled();
    expect(document.body.querySelector('.modal-container')).toBeNull();
  });

  test('the close button closes the modal', () => {
    const modal = new Modal(new App());
    modal.open();
    (document.querySelector('.modal-close-button') as HTMLElement).click();
    expect(document.querySelector('.modal-container')).toBeNull();
  });
});

test('Notice shows a toast and records the message', () => {
  new Notice('hi');
  expect(document.querySelector('.notice-container .notice')?.textContent).toBe('hi');
  expect(notices).toContain('hi');
});

test('Plugin unload removes registered DOM listeners', () => {
  const plugin = new Plugin(new App(), { id: 'x' });
  const handler = jest.fn();
  plugin.registerDomEvent(document, 'click', handler);
  document.dispatchEvent(new Event('click'));
  expect(handler).toHaveBeenCalledTimes(1);
  plugin.unload();
  document.dispatchEvent(new Event('click'));
  expect(handler).toHaveBeenCalledTimes(1);
});

test('Plugin unload calls offref for registered events', () => {
  const app = new App();
  const offref = jest.spyOn(app.vault, 'offref');
  const plugin = new Plugin(app, { id: 'x' });
  const ref = app.vault.on('rename', () => {});
  plugin.registerEvent(ref);
  plugin.unload();
  expect(offref).toHaveBeenCalledWith(ref);
});

test('Plugin stores commands and data', async () => {
  const plugin = new Plugin(new App(), { id: 'x' }, { a: 1 });
  const callback = jest.fn();
  plugin.addCommand({ id: 'c', name: 'C', callback });
  plugin.commands.c.callback?.();
  expect(callback).toHaveBeenCalled();
  expect(await plugin.loadData()).toEqual({ a: 1 });
  await plugin.saveData({ a: 2 });
  expect(await plugin.loadData()).toEqual({ a: 2 });
});

describe('requestUrl', () => {
  test('uses the installed handler', async () => {
    const response = { status: 200, headers: {}, text: '', json: {}, arrayBuffer: new ArrayBuffer(0) };
    setRequestUrlHandler(async () => response);
    await expect(requestUrl({ url: 'https://example.test' })).resolves.toBe(response);
  });

  test('throws without a handler', async () => {
    await expect(requestUrl({ url: 'https://example.test' })).rejects.toThrow('Network call blocked');
  });
});

test('createEl and empty', () => {
  const parent = document.createElement('div');
  const p = parent.createEl('p', { cls: 'a b', text: 'x', attr: { 'data-k': '1' } });
  expect(p.className).toBe('a b');
  expect(p.textContent).toBe('x');
  expect(p.getAttribute('data-k')).toBe('1');
  expect(parent.children).toHaveLength(1);
  parent.empty();
  expect(parent.children).toHaveLength(0);
  expect('abc'.contains('b')).toBe(true);
});

test('ConfirmModal runs on the shim', () => {
  const onConfirm = jest.fn();
  const modal = new ConfirmModal(new App(), 'Delete it?', onConfirm, { isDestructive: true });
  modal.open();
  expect(document.querySelector('.ntr-confirm-message')?.textContent).toBe('Delete it?');
  expect(document.querySelector('.ntr-confirm-btn-cancel')).not.toBeNull();
  (document.querySelector('.ntr-confirm-btn-destructive') as HTMLElement).click();
  expect(onConfirm).toHaveBeenCalled();
  expect(document.querySelector('.modal-container')).toBeNull();
});
