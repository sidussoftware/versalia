import { History } from './history';
import { pageTexts, type CommonTexts } from './page-texts';

/** The text box with its Copy, Undo, Redo and Clear buttons. onChange runs at the start and after every change of the text. */
export function createEditor({ onChange }: { onChange(text: string): void }) {
  const box = document.querySelector<HTMLTextAreaElement>('#text')!;
  const button = (id: string) => document.querySelector<HTMLButtonElement>(`#${id}`)!;
  const [undo, redo, clear, copy] = ['undo', 'redo', 'clear', 'copy'].map(button);
  const history = new History(box.value);

  const message = (text: string) => {
    const element = document.getElementById('msg')!;
    element.textContent = text;
    // On small screens it is below the buttons, out of sight.
    if (text) element.scrollIntoView({ block: 'nearest' });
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
    /** Puts the cursor on a mistake in the text and scrolls to it. Nothing is selected: typing would delete it. */
    goTo(position: number) {
      // On a phone the keyboard would cover the message: a read-only box does not open it.
      const touch = matchMedia('(pointer: coarse)').matches;
      // Chromium scrolls to the cursor only when the box receives the focus.
      box.blur();
      box.setSelectionRange(position, position);
      box.readOnly = touch;
      box.focus();
      if (touch) box.blur();
      box.readOnly = false;
    },
  };
}
