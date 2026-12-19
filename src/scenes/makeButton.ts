import Phaser from 'phaser';

type ButtonOptions = {
  depth?: number;
  // Set false for buttons whose frames mean something else
  // (e.g. start_study_button uses frame 1 for "session running").
  hover?: boolean;
};

// One-line button: adds the sprite, hand cursor, hover frame (if the art has one)
// and click handler. Returns the sprite so you can still move/hide it.
//
//   const friendsButton = makeButton(this, 197, 10, 'new_friends_button', () => friendsPopup.show());
export function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  key: string,
  onClick: () => void,
  options: ButtonOptions = {}
) {
  const button = scene.add.sprite(x, y, key, 0);
  button.setInteractive({ useHandCursor: true });

  if (options.depth !== undefined) button.setDepth(options.depth);

  // frameTotal counts a hidden base frame, so > 2 means the art has a second (hover) frame.
  // Single-frame images (like home_button) just skip the hover effect.
  const hasHoverFrame = scene.textures.get(key).frameTotal > 2;

  if (hasHoverFrame && options.hover !== false) {
    button.on('pointerover', () => button.setFrame(1));
    button.on('pointerout', () => button.setFrame(0));
  }

  button.on('pointerdown', onClick);

  return button;
}