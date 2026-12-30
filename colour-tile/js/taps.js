// After a quick flick Chrome can send no click for the next tap, so buttons act as the finger lifts.
// Shared by the games where things are dragged or drawn.

/** Buttons inside screen act on finger lift. except: buttons that handle their own touches. */
export function quickTaps(screen, except = '.none') {
  const pressed = new Map(); // the button under each finger
  let ignoreClick = false; // the browser may still send its own click for a tap already acted on
  addEventListener('pointerdown', (e) => {
    ignoreClick = false;
    const button = e.target.closest('button');
    if (button && screen.contains(button) && !button.matches(except) && e.pointerType !== 'mouse') pressed.set(e.pointerId, button);
  }, { capture: true });
  addEventListener('pointerup', (e) => {
    const button = pressed.get(e.pointerId);
    pressed.delete(e.pointerId);
    if (!button?.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
    button.click();
    ignoreClick = true;
  });
  addEventListener('pointercancel', (e) => pressed.delete(e.pointerId));
  addEventListener('click', (e) => {
    if (!ignoreClick || !e.isTrusted || !e.detail) return; // detail is 0 for the keyboard
    ignoreClick = false;
    e.preventDefault();
    e.stopPropagation();
  }, { capture: true });
}
