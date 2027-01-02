import { History } from './history';
import { pageTexts, type CommonTexts } from './page-texts';

/** The text box with its Copy, Undo, Redo and Clear buttons. onChange runs at the start and after every change of the text. */
export function createEditor({ onChange }: { onChange(text: string): void }) {
  const box = document.querySelector<HTMLTextAreaElement>('#text')!;
  const button = (id: string) => document.querySelector<HTMLButtonElement>(`#${id}`)!;
  const [undo, redo, clear, copy] = ['undo', 'redo', 'clear', 'copy'].map(button);
  const history = new History(box.value);

  const message = (text: string) => {
    document.getElementById('msg')!.textContent = text;
  };
  const refresh = () => {
    if (box.value !== history.value) box.value = history.value;
    message('');
    undo.disabled = !history.canUndo;
    redo.disabled = !history.canRedo;
    onChange(history.value);
  };

  box.oninput = () => {
    history.type(box.value);
    refresh();
  };
  undo.onclick = () => {
    history.undo();
    refresh();
  };
  redo.onclick = () => {
    history.redo();
    refresh();
  };
  clear.onclick = () => {
    history.set('');
    refresh();
    box.focus();
  };
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(box.value);
      message(pageTexts<CommonTexts>().copied);
    } catch {
      box.select();
      message(pageTexts<CommonTexts>().copyFailed);
    }
  };
  document.onkeydown = (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.isComposing) return;
    const key = e.key.toLowerCase();
    const isRedo = key === 'z' ? e.shiftKey : key === 'y' && e.ctrlKey;
    if (key !== 'z' && !isRedo) return;
    // While typing, the browser's own undo is better: it goes back a little at a time.
    if (history.typing && document.activeElement === box) return;
    const target = isRedo ? redo : undo;
    if (target.disabled) return;
    e.preventDefault();
    target.click();
  };

  // Firefox restores the state of the buttons when the page is reloaded.
  refresh();
  // A browser that goes back to this page restores the text just before this event, without an input event.
  window.addEventListener('pageshow', () => {
    if (box.value === history.value) return;
    history.replace(box.value);
    refresh();
  });

  return {
    get text() {
      return history.value;
    },
    set(value: string) {
      history.set(value);
      refresh();
    },
    replace(value: string) {
      history.replace(value);
      refresh();
    },
    message,
    /** Shows a mistake in the text: puts the cursor there and scrolls to it. */
    select(position: number) {
      // On a phone the keyboard would open and cover the message.
      if (matchMedia('(pointer: coarse)').matches) return;
      // Chromium scrolls to the cursor only when the box receives the focus, and only without a selection.
      box.blur();
      box.setSelectionRange(position, position);
      box.focus();
      box.setSelectionRange(position, position + 1);
    },
  };
}
