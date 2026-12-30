import Phaser from 'phaser';
import { DESIGN_ZOOM, getCanvasLayout, onGameResize } from '../layout';

export function setupCompletedSession(scene: Phaser.Scene) {
  const completed_session = scene.add.image(104, 75, 'completed_session');
  completed_session.setDepth(50);
  completed_session.setVisible(false);

  const complete_session_delete_button = scene.add.image(82, 44, 'complete_session_delete_button');
  complete_session_delete_button.setInteractive({ useHandCursor: true });
  complete_session_delete_button.setVisible(false);
  complete_session_delete_button.setDepth(101);

  const completedSessionEl = document.getElementById('completed-session-overlay') as HTMLDivElement;

  // Only moves/sizes the overlay; doesn't change whether it's shown.
  const placeOverlay = () => {
    const { worldToScreen, uiScale } = getCanvasLayout(scene);
    const originX = completed_session.x - completed_session.displayWidth / 2;
    const originY = completed_session.y - completed_session.displayHeight / 2;

    const { x, y } = worldToScreen(originX, originY);
    completedSessionEl.style.left = `${x}px`;
    completedSessionEl.style.top = `${y}px`;

    // laid out at the design zoom (3), then scaled to the current zoom
    completedSessionEl.style.width = `${completed_session.displayWidth * DESIGN_ZOOM}px`;
    completedSessionEl.style.height = `${completed_session.displayHeight * DESIGN_ZOOM}px`;
    completedSessionEl.style.paddingTop = '18px';
    completedSessionEl.style.transformOrigin = 'top left';
    completedSessionEl.style.transform = `scale(${uiScale})`;
  };

  const positionOverlay = () => {
    placeOverlay();
    completedSessionEl.style.display = 'flex';
    completedSessionEl.style.flexDirection = 'column';
    completedSessionEl.style.justifyContent = 'center';
  };

  const renderList = () => {
    const tasks = scene.registry.get('taskList') ?? [];
    const completedTasks = tasks.filter((t: { completed: boolean }) => t.completed);

    completedSessionEl.innerHTML = completedTasks.length === 0
      ? `<div style="color: black; font-size: 12px; font-family: 'VT323', monospace; text-align: center;">No completed tasks yet!</div>`
      : completedTasks.map((task: { text: string }) => `
        <div style="color: black; font-size: 12px; font-family: 'VT323', monospace; text-align: center; margin-bottom: 4px;">
          ${task.text}
        </div>
      `).join('');
  };

  const show = () => {
    completed_session.setVisible(true);
    complete_session_delete_button.setVisible(true);
    positionOverlay();
    renderList();
  };

  const hide = () => {
    completed_session.setVisible(false);
    complete_session_delete_button.setVisible(false);
    completedSessionEl.style.display = 'none';
  };

  complete_session_delete_button.on('pointerdown', hide);

  // follow the game when the window is resized, but only while it's open
  const stopListening = onGameResize(() => {
    if (completedSessionEl.style.display === 'flex') placeOverlay();
  });

  const destroy = () => {
    stopListening();
    completedSessionEl.style.display = 'none';
    completedSessionEl.innerHTML = '';
  };

  return { show, hide, destroy };
}