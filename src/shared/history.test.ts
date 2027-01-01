import { expect, it } from 'vitest';
import { History } from './history';

it('makes one step of everything typed between two buttons', () => {
  const h = new History('sample');
  h.type('c');
  h.type('ciao');
  h.set('CIAO');
  h.type('CIAO a');
  h.type('CIAO a tutti');
  h.set('');
  expect([h.undo(), h.undo(), h.undo(), h.undo()]).toEqual(['CIAO a tutti', 'CIAO', 'ciao', 'sample']);
  expect(h.canUndo).toBe(false);
  expect([h.redo(), h.redo(), h.redo(), h.redo()]).toEqual(['ciao', 'CIAO', 'CIAO a tutti', '']);
  expect(h.canRedo).toBe(false);
});

it('drops the redo steps when new text is typed', () => {
  const h = new History('');
  h.set('A');
  h.undo();
  h.type('b');
  expect(h.canRedo).toBe(false);
});

it('makes no step when a button changes nothing', () => {
  const h = new History('A');
  h.set('A');
  expect(h.canUndo).toBe(false);
});

it('forgets the typing step when all of it was deleted', () => {
  const h = new History('a');
  h.set('A');
  h.type('A b');
  expect(h.typing).toBe(true);
  h.type('A');
  expect(h.typing).toBe(false);
  expect(h.undo()).toBe('a');
});

it('changes nothing when there is nothing to undo or redo', () => {
  const h = new History('a');
  expect(h.undo()).toBe('a');
  expect(h.redo()).toBe('a');
});

it('replaces the sample without a step', () => {
  const h = new History('ciao');
  h.replace('hello');
  expect(h.value).toBe('hello');
  expect(h.canUndo).toBe(false);
});
