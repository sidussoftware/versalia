/** Undo and redo. Setting a text box's value clears the browser's own history, so we keep the versions ourselves. */
export class History {
  #value: string;
  #typing = false;
  readonly #past: string[] = [];
  readonly #future: string[] = [];

  constructor(initial: string) {
    this.#value = initial;
  }

  get value() {
    return this.#value;
  }
  /** True after typing, until a button changes the text. */
  get typing() {
    return this.#typing;
  }
  get canUndo() {
    return this.#past.length > 0;
  }
  get canRedo() {
    return this.#future.length > 0;
  }

  /** The visitor typed. Everything typed since the last button press is one step. */
  type(value: string) {
    if (!this.#typing) this.#past.push(this.#value);
    this.#typing = true;
    this.#future.length = 0;
    this.#value = value;
    // Everything typed was undone or deleted: the next undo is a button press.
    if (value === this.#past.at(-1)) {
      this.#past.pop();
      this.#typing = false;
    }
  }

  /** A button changed the text. */
  set(value: string) {
    if (value === this.#value) return;
    this.#past.push(this.#value);
    this.#future.length = 0;
    this.#value = value;
    this.#typing = false;
  }

  /** Changes the text without making a step. */
  replace(value: string) {
    this.#value = value;
  }

  undo() {
    return this.#move(this.#past, this.#future);
  }
  redo() {
    return this.#move(this.#future, this.#past);
  }

  #move(from: string[], to: string[]) {
    const value = from.pop();
    if (value !== undefined) {
      to.push(this.#value);
      this.#value = value;
      this.#typing = false;
    }
    return this.#value;
  }
}
