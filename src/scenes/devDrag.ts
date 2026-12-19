import Phaser from 'phaser';

// Drag mode is ONLY on in local dev AND when the URL has ?drag
// (e.g. http://localhost:5173/?drag). It can never turn on in the deployed build.
export const DEV_DRAG_ENABLED =
  import.meta.env.DEV && new URLSearchParams(window.location.search).has('drag');

type Placeable = Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;

// Call once at the END of a scene's create(). In drag mode, every sprite/image in
// the scene (and any added later, like remote players) can be dragged around.
// When you let go, the console prints the exact coordinates to paste into your code.
export function enableDevDrag(scene: Phaser.Scene) {
  if (!DEV_DRAG_ENABLED) return;

  const isBackground = (obj: Placeable) =>
    obj.displayWidth >= scene.scale.width * 0.9 && obj.displayHeight >= scene.scale.height * 0.9;

  const makeDraggable = (obj: Phaser.GameObjects.GameObject) => {
    if (!(obj instanceof Phaser.GameObjects.Sprite || obj instanceof Phaser.GameObjects.Image)) return;
    if (isBackground(obj)) return; // don't grab the whole room by accident

    if (obj.input) {
      scene.input.setDraggable(obj); // already interactive (a button) — just add dragging
    } else {
      obj.setInteractive({ draggable: true });
    }
  };

  scene.children.list.forEach(makeDraggable);
  scene.sys.events.on('addedtoscene', makeDraggable); // catches objects created later

  const startPositions = new Map<Phaser.GameObjects.GameObject, { x: number; y: number }>();

  scene.input.on('dragstart', (_pointer: Phaser.Input.Pointer, obj: Placeable) => {
    startPositions.set(obj, { x: obj.x, y: obj.y });
  });

  scene.input.on('drag', (_pointer: Phaser.Input.Pointer, obj: Placeable, dragX: number, dragY: number) => {
    obj.setPosition(Math.round(dragX), Math.round(dragY)); // snap to whole pixels
  });

  scene.input.on('dragend', (_pointer: Phaser.Input.Pointer, obj: Placeable) => {
    const from = startPositions.get(obj);
    const key = obj.texture?.key ?? 'unknown';
    console.log(
      `[DRAG] '${key}' moved from (${from?.x}, ${from?.y}) to (${obj.x}, ${obj.y})  →  use: ${obj.x}, ${obj.y}`
    );
  });

  console.log('[DRAG] Drag mode is ON for', scene.scene.key, '— drag anything, positions print here.');
}