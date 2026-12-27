// Native confirm() is suppressed in cross-origin frames. A modal also works inside the file picker.
export function confirmEdit(text: string): Promise<boolean> {
  const root = document.querySelector('.manager-root');
  if (!root || window.parent === window) return Promise.resolve(window.confirm(text));
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    const label = document.createElement('p');
    label.textContent = text;
    dialog.className = 'editor-confirm';
    dialog.setAttribute('aria-label', text);
    dialog.append(label);
    for (const caption of ['取消', '确定']) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = caption;
      button.onclick = () => dialog.close(caption);
      dialog.append(button);
    }
    dialog.addEventListener('keydown', event => event.stopPropagation());
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === '确定');
    }, { once: true });
    root.append(dialog);
    dialog.showModal();
  });
}
