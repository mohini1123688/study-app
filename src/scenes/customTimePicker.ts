import Phaser from 'phaser';
import { makeButton } from './makeButton';

const COLON_FRAME = 10;

// Positions from drag mode. Tune any of these the same way: drag, then paste.
const BOX = { x: 107, y: 83 };
const LEFT_UP = { x: 78, y: 83 };
const LEFT_DOWN = { x: 84, y: 83 };
const DIGITS = [
  { x: 90, y: 83 },  // hours tens
  { x: 94, y: 83 },  // hours ones
  { x: 97, y: 83 },  // colon
  { x: 100, y: 83 }, // minutes tens
  { x: 104, y: 83 }, // minutes ones
];
const RIGHT_DOWN = { x: 109, y: 83 };
const RIGHT_UP = { x: 115, y: 83 };  // new — placeholder, drag to tune
const DONE = { x: 128, y: 83 };

// Left arrows change hours (0-24), right arrows change minutes (0-59, one at a time).
const MAX_HOURS = 24;
const MINUTE_STEP = 1;
const MAX_TOTAL_MINUTES = 24 * 60; // 24:00 is the longest session
const MIN_TOTAL_MINUTES = 1;       // shortest allowed session

export function setupCustomTimePicker(scene: Phaser.Scene, onDone: (minutes: number) => void) {
  let hours = 0;
  let minutes = 30;
  let open = false;

  const box = scene.add.image(BOX.x, BOX.y, 'custom_box').setDepth(60);

  const digitSprites = DIGITS.map(pos =>
    scene.add.sprite(pos.x, pos.y, 'dark_numbers', 0).setDepth(61)
  );
  digitSprites[2].setFrame(COLON_FRAME);

  const render = () => {
    digitSprites[0].setFrame(Math.floor(hours / 10));
    digitSprites[1].setFrame(hours % 10);
    digitSprites[3].setFrame(Math.floor(minutes / 10));
    digitSprites[4].setFrame(minutes % 10);
  };

  const totalMinutes = () => hours * 60 + minutes;

  // Applies a change only if the result stays within the allowed range,
  // so e.g. 00:05 can't go down to 00:00.
  const tryChange = (newHours: number, newMinutes: number) => {
    if (newHours < 0 || newHours > MAX_HOURS) return;
    if (newMinutes < 0 || newMinutes > 59) return;
    const total = newHours * 60 + newMinutes;
    if (total < MIN_TOTAL_MINUTES || total > MAX_TOTAL_MINUTES) return;
    hours = newHours;
    minutes = newMinutes;
    render();
  };

  const leftUp = makeButton(scene, LEFT_UP.x, LEFT_UP.y, 'custom_up_arrow', () => tryChange(hours + 1, minutes), { depth: 61 });
  const leftDown = makeButton(scene, LEFT_DOWN.x, LEFT_DOWN.y, 'custom_down_arrow', () => tryChange(hours - 1, minutes), { depth: 61 });
  const rightDown = makeButton(scene, RIGHT_DOWN.x, RIGHT_DOWN.y, 'custom_down_arrow', () => tryChange(hours, minutes - MINUTE_STEP), { depth: 61 });
  const rightUp = makeButton(scene, RIGHT_UP.x, RIGHT_UP.y, 'custom_up_arrow', () => tryChange(hours, minutes + MINUTE_STEP), { depth: 61 });

  const doneButton = makeButton(scene, DONE.x, DONE.y, 'done_button', () => {
    hide();
    onDone(totalMinutes());
  }, { depth: 61 });

  const parts = [box, ...digitSprites, leftUp, leftDown, rightDown, rightUp, doneButton];

  const show = () => {
    render();
    parts.forEach(p => p.setVisible(true));
    open = true;
  };

  const hide = () => {
    parts.forEach(p => p.setVisible(false));
    open = false;
  };

  hide();

  return { show, hide, isOpen: () => open };
}