import type Phaser from 'phaser';

// All HTML overlay positions and sizes (px values, font sizes) were tuned
// while the game ran at zoom 3. Overlays are scaled by (current zoom / 3),
// so those hand-tuned numbers stay correct at any window size.
export const DESIGN_ZOOM = 3;

// Where the canvas is on the page right now, and how to convert game
// coordinates to page pixels.
export function getCanvasLayout(scene: Phaser.Scene) {
  const rect = scene.game.canvas.getBoundingClientRect();
  const zoomX = rect.width / scene.scale.width;
  const zoomY = rect.height / scene.scale.height;

  return {
    rect,
    zoom: zoomX,
    uiScale: zoomX / DESIGN_ZOOM,
    worldToScreen: (worldX: number, worldY: number) => ({
      x: rect.left + worldX * zoomX,
      y: rect.top + worldY * zoomY,
    }),
  };
}

// Lets HTML overlays move when the game canvas is resized or re-centered.
//
// Usage in an overlay module:
//   const stopListening = onGameResize(() => positionMyElement());
//   ...and call stopListening() in that module's destroy().
const listeners = new Set<() => void>();

export function onGameResize(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

// Called by main.ts after every window resize.
export function notifyGameResize(): void {
  listeners.forEach((callback) => callback());
}
