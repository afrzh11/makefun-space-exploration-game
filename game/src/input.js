// Vela Survey — keyboard and mouse. Keys steer the ship, the mouse sets
// a course or picks a planet to fly to, and E scans or docks.
export function createInput(canvas, hooks) {
  const keys = new Set();
  const state = { keys, mouse: { x: 0, y: 0, clicked: null } };

  const norm = (e) => e.key.toLowerCase();

  window.addEventListener('keydown', (e) => {
    const k = norm(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    keys.add(k === ' ' ? 'space' : k);
    hooks.onKey(k);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(norm(e) === ' ' ? 'space' : norm(e));
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    state.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * canvas.width;
    const y = ((e.clientY - r.top) / r.height) * canvas.height;
    state.mouse.clicked = { x, y };
    hooks.onClick(x, y);
  });

  return state;
}
