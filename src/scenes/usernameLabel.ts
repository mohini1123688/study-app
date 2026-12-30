import Phaser from 'phaser';
import { supabase } from '../supabaseClient';
import { getCanvasLayout, onGameResize } from '../layout';

const offsetX = 1; // TUNE — shifts right in world units; negative shifts left
const offsetY = -9; // TUNE — distance above the sprite, in world units

// Creates a single label above a given sprite, showing the given text.
// Exposes reposition() so callers can re-anchor it if the sprite ever moves
// (e.g. the local player's sprite relocating once the server assigns a desk).
export function createUsernameLabel(scene: Phaser.Scene, targetSprite: Phaser.GameObjects.Sprite, username: string) {
  const container = document.getElementById('username-labels-container') as HTMLDivElement;

  const labelEl = document.createElement('div');
  labelEl.textContent = username;
  labelEl.style.position = 'absolute';
  labelEl.style.pointerEvents = 'none';
  labelEl.style.fontFamily = "'VT323', monospace";
  labelEl.style.fontSize = '12px';
  labelEl.style.color = 'white';
  labelEl.style.textShadow = '1px 1px 0 black, -1px -1px 0 black, 1px -1px 0 black, -1px 1px 0 black';
  labelEl.style.whiteSpace = 'nowrap';

  const reposition = () => {
    const { worldToScreen, uiScale } = getCanvasLayout(scene);
    const { x, y } = worldToScreen(targetSprite.x + offsetX, targetSprite.y + offsetY);
    labelEl.style.left = `${x}px`;
    labelEl.style.top = `${y}px`;
    labelEl.style.fontSize = `${12 * uiScale}px`; // 12px at zoom 3, grows with the game
    labelEl.style.transform = 'translate(-50%, -100%)';
  };

  reposition(); // initial placement
  container.appendChild(labelEl);

  // follow the game when the window is resized
  const stopListening = onGameResize(reposition);

  const destroy = () => {
    stopListening();
    labelEl.remove();
  };

  return { destroy, reposition };
}

// Convenience wrapper for the local player specifically — reads the logged-in
// user's username (from cache if available) and creates their label.
// Exposes reposition() so OlinScene can re-anchor it after multiplayer moves
// the sprite to its server-assigned desk.
export function setupOwnUsernameLabel(scene: Phaser.Scene, targetSprite: Phaser.GameObjects.Sprite) {
  let label: { destroy: () => void; reposition: () => void } | null = null;

  const load = async () => {
    const cachedUsername = scene.registry.get('username');
    if (cachedUsername) {
      label = createUsernameLabel(scene, targetSprite, cachedUsername);
      return;
    }

    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', user.id)
      .single();

    if (profile) {
      scene.registry.set('username', profile.username);
      label = createUsernameLabel(scene, targetSprite, profile.username);
    }
  };

  load();

  const destroy = () => {
    label?.destroy();
  };

  // safe to call even if the label hasn't finished loading yet — it's a no-op until then
  const reposition = () => {
    label?.reposition();
  };

  return { destroy, reposition };
}