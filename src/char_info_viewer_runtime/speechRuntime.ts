import { parseSpeech, type SpeechBlock } from '../char_info_viewer/runtime/speechMessage.ts';
import { BLOCKED_NATIVE_SCOPE_SELECTOR } from './nativeMessageMount.ts';
import { speechAssets } from './speechAssets.ts';
import type { CharInfoUiSettings } from './runtimeSettings';

const blocked = `${BLOCKED_NATIVE_SCOPE_SELECTOR},char_info,button,input,select,a,form,[contenteditable],details,summary,video,audio`;
const css = `
:host{display:inline-block;vertical-align:top;width:100%;margin:.25em 0;line-height:1.65;overflow-wrap:anywhere;color:inherit}
[hidden]{display:none!important}
.row{display:grid;grid-template-columns:2.5em minmax(0,1fr);column-gap:.65em;align-items:start}
.face{grid-row:1/3;line-height:1;color:inherit;text-align:center}
.face:empty:after{content:'“';font:2em Georgia;opacity:.55}
img{width:2.5em;height:2.5em;border-radius:50%;object-fit:cover;object-position:center 28%;display:block}
header{display:flex;align-items:center;gap:.5em;flex-wrap:wrap;font-weight:600}
button{font:inherit;font-size:.85em;font-weight:400;cursor:pointer;border:0;border-radius:1em;padding:.24em .8em;color:inherit;background:color-mix(in srgb,currentColor 9%,transparent)}
button:after{content:' ﹀';font-size:.8em}button[aria-expanded=true]:after{content:' ︿'}
.panel{border-radius:.65em;padding:.8em 1em;background:#f0e9da;color:#514233;display:flow-root;margin-top:.4em}
.panel img{float:left;margin:0 .65em .2em 0}.panel.mist{background:#efe8f4;color:#503e60}.panel.sea{background:#1c4449;color:#fff8e7}
small{display:block;font-weight:600}::slotted(*){margin:0!important;color:inherit!important}`;

function compact(value: string) {
  return value.replace(/\s+/gu, '');
}

// SillyTavern can strip the XML and wrap quotes in <q>. Only claim whole runs of
// inline content between paragraph/line boundaries. Keep live nodes for cleanup.
function locate(root: HTMLElement, blocks: SpeechBlock[]) {
  const candidates: { nodes: ChildNode[]; text: string; tag?: HTMLElement }[] = [];
  const safe = (el: Element) =>
    !el.matches(blocked) &&
    !el.querySelector(blocked) &&
    [el, ...el.querySelectorAll('*')].every(child =>
      ['EM', 'STRONG', 'B', 'I', 'U', 'S', 'BR', 'Q', 'MARK', 'RUBY', 'RT'].includes(child.tagName),
    );
  for (const el of root.querySelectorAll<HTMLElement>('say,thought,p')) {
    if (el.closest(blocked) || el.parentElement?.closest('say,thought')) continue;
    if (el.localName !== 'p') {
      if (Array.from(el.children).every(safe))
        candidates.push({ nodes: [el], text: compact(el.textContent ?? ''), tag: el });
      continue;
    }
    let run: ChildNode[] = [];
    const finish = () => {
      if (run.length && run.every(n => n.nodeType === 3 || (n.nodeType === 1 && safe(n as Element)))) {
        const text = compact(run.map(n => n.textContent).join(''));
        if (text) candidates.push({ nodes: run, text });
      }
      run = [];
    };
    for (const child of el.childNodes) {
      if (child.nodeName === 'BR') finish();
      else run.push(child);
    }
    finish();
  }
  const used = new Set<ChildNode>();
  return blocks.map(block => {
    const text = compact(block.text);
    const plain = compact(block.text.replace(/[*_~]/g, ''));
    const raw = compact(block.raw);
    const matches = candidates.filter(
      c =>
        !used.has(c.nodes[0]) &&
        (c.tag
          ? c.tag.localName === block.kind &&
            c.tag.getAttribute('name')?.trim() === block.name &&
            (c.tag.getAttribute('mood') ?? '').trim() === block.mood &&
            [text, plain].includes(c.text)
          : [text, plain, raw].includes(c.text)),
    );
    const tagged = matches.filter(c => c.tag);
    const target =
      tagged[0] ??
      (matches.length === 1 && blocks.filter(b => compact(b.text) === text).length === 1 ? matches[0] : undefined);
    if (!target) return null;
    const rubies = target.nodes.flatMap(node => {
      if (node.nodeType !== 1) return [];
      const el = node as HTMLElement;
      return el.localName === 'ruby' ? [el] : Array.from(el.querySelectorAll('ruby'));
    });
    if (
      rubies.length !== block.annotations.length ||
      rubies.some((ruby, i) => {
        const notes = ruby.querySelectorAll(':scope > rt');
        return notes.length !== 1 || compact(notes[0].textContent ?? '') !== compact(block.annotations[i]);
      })
    )
      return null;
    used.add(target.nodes[0]);
    return { nodes: target.nodes, rubies, escaped: target.text === raw };
  });
}

// Keep the actual ruby and rt nodes, including nested emphasis and existing listeners.
function setupSubtext(ruby: HTMLElement, mode: CharInfoUiSettings['subtextMode']) {
  const note = ruby.querySelector('rt')!;
  const originalHidden = note.getAttribute('hidden');
  let toggle: HTMLButtonElement | undefined;
  if (mode === 'click') {
    const button = ruby.ownerDocument.createElement('button');
    button.type = 'button';
    button.style.cssText =
      'display:inline-block;vertical-align:baseline;max-width:100%;background:none;border:0;border-bottom:1px dotted currentColor;padding:0;margin:0;font:inherit;line-height:inherit;color:inherit;cursor:pointer;white-space:normal';
    const base = Array.from(ruby.childNodes)
      .filter(child => child !== note)
      .map(child => child.textContent)
      .join('')
      .trim();
    const show = (visible: boolean) => {
      note.hidden = !visible;
      button.setAttribute('aria-expanded', String(visible));
      button.setAttribute('aria-label', visible ? `${base}，潜台词：${note.textContent}` : `${base}，查看潜台词`);
    };
    show(false);
    button.onclick = () => show(note.hidden);
    ruby.before(button);
    button.append(ruby);
    toggle = button;
  } else note.hidden = mode === 'hidden';
  return () => {
    if (originalHidden === null) note.removeAttribute('hidden');
    else note.setAttribute('hidden', originalHidden);
    if (toggle?.contains(ruby)) toggle.replaceWith(ruby);
  };
}

type DialogueAnchor = { name: string; header: HTMLElement; row: HTMLElement; onVisible?: () => void };
type Mount = { host: HTMLElement; restore: () => void };
function mountSpeech(root: HTMLElement, blocks: SpeechBlock[], settings: CharInfoUiSettings) {
  const doc = root.ownerDocument;
  const targets = locate(root, blocks);
  const mounts: Mount[] = [];
  const chat = getVariables({ type: 'chat' });
  let previous: DialogueAnchor | undefined;
  try {
    blocks.forEach((block, i) => {
      const target = targets[i];
      const saying = block.kind === 'say';
      const pair = block.adjacent && previous?.name === block.name ? previous : undefined;
      previous = undefined;
      if (!target || (saying ? settings.dialogueMode === 'off' : !settings.thoughtEnabled)) return;
      const assets = speechAssets(block, chat, settings);
      const host = doc.createElement('span');
      host.dataset.charInfoRuntimeOwned = '1';
      host.dataset.speech = block.kind;
      const shadow = host.attachShadow({ mode: 'open' });
      const style = doc.createElement('style');
      style.textContent = css;
      const content = doc.createElement('slot');
      const { nodes, escaped } = target;
      const button = doc.createElement('button');
      const restoreSubtext: Array<() => void> = [];
      nodes[0].before(host);
      mounts.push({
        host,
        restore() {
          restoreSubtext.forEach(restore => restore());
          button.remove();
          if (root.contains(host)) host.replaceWith(...nodes);
        },
      });
      if (escaped) {
        nodes.forEach(node => node.remove());
        host.append(block.text);
      } else host.append(...nodes);
      shadow.append(style);
      let requested = false;
      function loadImage(place: HTMLElement, onLoad?: () => void) {
        if (requested) return;
        requested = true;
        void assets.sources().then(urls => {
          const img = doc.createElement('img');
          img.alt = '';
          img.referrerPolicy = 'no-referrer';
          img.onload = () => {
            if (host.isConnected) {
              place.prepend(img);
              onLoad?.();
            }
          };
          function next() {
            const url = urls.shift();
            if (url && host.isConnected) img.src = url;
          }
          img.onerror = next;
          next();
        });
      }
      if (saying) {
        for (const ruby of target.rubies) restoreSubtext.push(setupSubtext(ruby, settings.subtextMode));
        const row = doc.createElement('div');
        row.className = 'row';
        const face = doc.createElement('span');
        face.className = 'face';
        const header = doc.createElement('header');
        const name = doc.createElement('span');
        name.textContent = block.name;
        if (assets.color) name.style.color = assets.color;
        header.append(name);
        const line = doc.createElement('div');
        row.append(face, header, line);
        row.hidden = settings.dialogueMode === 'images';
        shadow.append(row);
        (row.hidden ? shadow : line).append(content);
        const dialogue: DialogueAnchor = { name: block.name, header, row };
        previous = dialogue;
        loadImage(face, () => {
          line.append(content);
          row.hidden = false;
          dialogue.onVisible?.();
        });
      } else {
        const panel = doc.createElement('div');
        panel.className = `panel ${assets.theme}`;
        panel.hidden = true;
        const label = doc.createElement('small');
        label.textContent = [block.name, block.mood].filter(Boolean).join(' · ');
        panel.append(label, content);
        button.type = 'button';
        button.setAttribute('aria-label', `${block.name}的心声`);
        button.setAttribute('aria-expanded', 'false');
        button.onclick = () => {
          panel.hidden = !panel.hidden;
          if (button.parentElement === pair?.header) host.style.display = panel.hidden ? 'none' : '';
          button.setAttribute('aria-expanded', String(!panel.hidden));
          if (!panel.hidden) loadImage(panel);
        };
        shadow.append(panel);
        button.textContent = `${block.name}的心声`;
        shadow.prepend(button);
        if (pair) {
          const attach = () => {
            if (!host.isConnected || !panel.hidden || shadow.activeElement === button) return;
            button.textContent = '心声';
            pair.header.append(button);
            host.style.margin = '0';
            host.style.display = 'none';
          };
          if (pair.row.hidden) pair.onVisible = attach;
          else attach();
        }
      }
    });
  } catch (error) {
    mounts.reverse().forEach(m => m.restore());
    throw error;
  }
  return mounts;
}

type Floor = { root: HTMLElement; source: string; key: string; mounts: Mount[]; repairedAt: number };
export function createSpeechRuntime() {
  const floors = new Map<number, Floor>();
  function remove(id: number) {
    const floor = floors.get(id);
    floors.delete(id);
    floor?.mounts.reverse().forEach(m => m.restore());
  }
  function disconnected(id: number) {
    const f = floors.get(id);
    return !!f && (!f.root.isConnected || f.mounts.some(m => !f.root.contains(m.host)));
  }
  return {
    get size() {
      return floors.size;
    },
    remove,
    disconnected,
    retain(ids: Set<number>) {
      for (const id of floors.keys()) if (!ids.has(id)) remove(id);
    },
    clear() {
      for (const id of floors.keys()) remove(id);
    },
    render(
      id: number,
      root: HTMLElement,
      source: string,
      swipe: number,
      settings: CharInfoUiSettings,
      revision: number,
    ) {
      if ((settings.dialogueMode === 'off' && !settings.thoughtEnabled) || !/<(?:say|thought)\b/i.test(source)) {
        remove(id);
        return;
      }
      const key = [
        swipe,
        revision,
        settings.dialogueMode,
        settings.subtextMode,
        settings.thoughtEnabled,
        settings.thoughtTheme,
        settings.imageSourcePriorityEnabled,
        ...settings.imageSourcePriority,
      ].join('|');
      const old = floors.get(id);
      let repairedAt = 0;
      if (old?.root === root && old.source === source && old.key === key) {
        if (!disconnected(id)) return;
        repairedAt = Date.now();
        if (old.repairedAt && repairedAt - old.repairedAt < 3000) {
          remove(id);
          return;
        }
      }
      remove(id);
      const blocks = parseSpeech(source);
      if (!blocks.length) return;
      try {
        const mounts = mountSpeech(root, blocks, settings);
        if (mounts.length) floors.set(id, { root, source, key, mounts, repairedAt });
      } catch (error) {
        console.warn('[CharInfo] 无法挂载对白或心声，保留原文。', error);
      }
    },
  };
}
