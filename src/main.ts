import Phaser from 'phaser';
import './layout.css';
import { notifyGameResize } from './layout';
import { WelcomeScene } from './scenes/WelcomeScene';
import { CharacterCustomizeScene } from './scenes/CharacterCustomizeScene';
import { OlinScene } from './scenes/OlinScene';
import { BDScene } from './scenes/BDScene';
import { DormScene } from './scenes/DormScene';
import { ChooseStudySpotScene } from './scenes/ChooseStudySpotScene';
import { ShopScene } from './scenes/ShopScene';
import { OnboardingScene } from './scenes/OnboardingScene';

// The game's real size in pixels. Everything is drawn at this size,
// then zoomed up by a whole number so the pixel art stays crisp.
const BASE_W = 208;
const BASE_H = 128;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: BASE_W,
  height: BASE_H,
  zoom: 3, // starting value; fitToWindow() replaces it right away
  pixelArt: true,
  parent: 'app',
  backgroundColor: '#f4f1ea',
  scene: [
    WelcomeScene,
    OnboardingScene,
    CharacterCustomizeScene,
    ChooseStudySpotScene,
    OlinScene,
    BDScene,
    DormScene,
    ShopScene,
  ],
});

// Picks the biggest whole-number zoom that fits the window, so every pixel stays square.
const fitToWindow = () => {
  const zoom = Math.max(1, Math.floor(Math.min(
    window.innerWidth / BASE_W,
    window.innerHeight / BASE_H,
  )));

  if (game.scale.zoom !== zoom) game.scale.setZoom(zoom);

  // Wait one frame so the canvas has its new size and position,
  // then tell the HTML overlays (usernames, inputs, popups) to move with it.
  requestAnimationFrame(notifyGameResize);
};

window.addEventListener('resize', fitToWindow);
game.events.once('ready', fitToWindow);