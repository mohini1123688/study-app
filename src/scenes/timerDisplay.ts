import Phaser from 'phaser';

const COLON_FRAME = 10; // the 11th frame in your numbers spritesheet (0-9 = digits, 10 = colon)

// Shared 5-slot "XX:XX" row of digit sprites.
function createDigitRow(scene: Phaser.Scene, x: number, y: number, digitSpacing: number, texture = 'numbers') {
  const sprites = [0, 1, 2, 3, 4].map(i => scene.add.sprite(x + digitSpacing * i, y, texture));
  sprites[2].setFrame(COLON_FRAME);

  // Shows two 2-digit numbers as "AA:BB"
  const show = (left: number, right: number) => {
    sprites[0].setFrame(Math.floor(left / 10) % 10);
    sprites[1].setFrame(left % 10);
    sprites[3].setFrame(Math.floor(right / 10) % 10);
    sprites[4].setFrame(right % 10);
  };

  const setVisible = (visible: boolean) => sprites.forEach(s => s.setVisible(visible));

  return { show, setVisible };
}

// Countdown shown during a session.
// An hour or more left → HH:MM (e.g. 2 hours shows "02:00").
// Under an hour → MM:SS (e.g. "24:59").
export function setupTimerDisplay(scene: Phaser.Scene, x: number, y: number) {
  // TUNE — distance in world units between each element.
  const digitSpacing = 4;
  const row = createDigitRow(scene, x, y, digitSpacing);

  const updateDigits = (totalSeconds: number) => {
    const clamped = Math.max(0, Math.floor(totalSeconds));
    if (clamped >= 3600) {
      const hours = Math.floor(clamped / 3600);
      const minutes = Math.floor((clamped % 3600) / 60);
      row.show(hours, minutes);
    } else {
      row.show(Math.floor(clamped / 60), clamped % 60);
    }
  };

  row.setVisible(false);

  return { updateDigits, setVisible: row.setVisible };
}

// The chosen session length, shown before a session starts, as HH:MM
// (25 min → "00:25", 60 min → "01:00", 90 min → "01:30").
export function setupPickedTimeDisplay(scene: Phaser.Scene, x: number, y: number) {
  const digitSpacing = 4; // TUNE — same convention as above
  const row = createDigitRow(scene, x, y, digitSpacing);

  const setNumber = (totalMinutes: number) => {
    const clamped = Math.max(0, Math.floor(totalMinutes));
    row.show(Math.floor(clamped / 60), clamped % 60);
  };

  row.setVisible(false);

  return { setNumber, setVisible: row.setVisible };
}