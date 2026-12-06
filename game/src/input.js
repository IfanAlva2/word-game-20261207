// Keyboard (and click) input: letters queue up as typed characters, Enter confirms,
// Backspace undoes one letter, P or Escape pauses. The game reads the queue each frame.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput() {
  const queue = [];
  let actions = 0;

  function onKey(event) {
    if (event.key === 'Enter') {
      actions |= ACTION_CONFIRM;
    } else if (event.key === 'Escape' || event.key === 'p' || event.key === 'P') {
      actions |= ACTION_PAUSE;
    } else if (event.key === 'Backspace') {
      queue.push({ type: 'backspace' });
      event.preventDefault();
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      queue.push({ type: 'char', ch: event.key.toLowerCase() });
    }
  }

  function onClick() {
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKey);
  window.addEventListener('mousedown', onClick);

  return {
    /** The typed events since the last call, in order. */
    takeEvents() {
      return queue.splice(0, queue.length);
    },
    /** Confirm/pause actions since the last call, as a bitmask. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
