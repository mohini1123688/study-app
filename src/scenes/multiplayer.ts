import Phaser from 'phaser';
import { Client, getStateCallbacks } from '@colyseus/sdk';
import { createUsernameLabel } from './usernameLabel';

const getAnimKey = (character: string, animState: string) => {
  const isGirl = character === 'girl_player';
  if (animState === 'typing') return isGirl ? 'typing' : 'typing_boy';
  if (animState === 'dance') return isGirl ? 'dance' : 'dancing_boy';
  return isGirl ? 'pick_me' : 'pick_me_boy'; // idle
};

// Small message at the top of the screen that disappears by itself.
const showToast = (text: string, ms = 4000) => {
  const toast = document.createElement('div');
  toast.textContent = text;
  Object.assign(toast.style, {
    position: 'fixed',
    top: '20px',
    left: '50%',
    transform: 'translateX(-50%)',
    background: '#2b2140',
    color: '#ffffff',
    padding: '10px 16px',
    border: '3px solid #6b5fd6',
    fontFamily: 'monospace',
    fontSize: '14px',
    zIndex: '9999',
  });
  document.body.appendChild(toast);
  window.setTimeout(() => toast.remove(), ms);
};

// study item texture key + offset relative to the player sprite it belongs to
const STUDY_ITEM_TEXTURES: Record<string, string> = {
  paper: 'paper_and_pencil',
  laptop: 'laptop',
  book: 'book',
};
const studyItemOffsetX = 0; // TUNE — relative to the owning player's sprite
const studyItemOffsetY = 11; // TUNE

export function setupMultiplayer(
  scene: Phaser.Scene,
  chosenCharacter: string,
  username: string,
  userId: string,
  localPlayerSprite: Phaser.GameObjects.Sprite,
  onLocalRepositioned?: () => void,
  onRemotePlayerClicked?: (userId: string, character: string) => void
) {
  const client = new Client(import.meta.env.VITE_SERVER_URL || 'ws://localhost:2567');
  let room: Awaited<ReturnType<typeof client.joinOrCreate>> | null = null;

  const remotePlayers = new Map<string, Phaser.GameObjects.Sprite>();
  const remoteLabels = new Map<string, { destroy: () => void }>();
  const remoteStudyItems = new Map<string, Phaser.GameObjects.Image>();
  const remoteStatusBars = new Map<string, Phaser.GameObjects.Sprite>();
  const statusBarOffsetX = 0; 
  const statusBarOffsetY = -15; // TUNE — above the username label

  const updateRemoteStudyItem = (sessionId: string, sprite: Phaser.GameObjects.Sprite, studyItem: string) => {
    let itemSprite = remoteStudyItems.get(sessionId);

    if (studyItem === 'none' || !STUDY_ITEM_TEXTURES[studyItem]) {
      if (itemSprite) itemSprite.setVisible(false);
      return;
    }

    const textureKey = STUDY_ITEM_TEXTURES[studyItem];

    if (!itemSprite) {
      itemSprite = scene.add.image(sprite.x + studyItemOffsetX, sprite.y + studyItemOffsetY, textureKey);
      itemSprite.setDepth(2);
      remoteStudyItems.set(sessionId, itemSprite);
    }

    itemSprite.setTexture(textureKey);
    itemSprite.setPosition(sprite.x + studyItemOffsetX, sprite.y + studyItemOffsetY);
    itemSprite.setVisible(true);
  };

  const addRemotePlayer = (
    sessionId: string,
    playerState: any,
    $: any,
    mySessionId: string
  ) => {
    // mySessionId is captured synchronously from the joined room, so this check
    // can't fail due to network latency the way `room?.sessionId` could.
    if (sessionId === mySessionId) {
      localPlayerSprite.setPosition(playerState.x, playerState.y);
      onLocalRepositioned?.();
      return;
    }

    const remoteKey = playerState.character === 'girl_player' ? 'girl_player' : 'boy_player';

    const sprite = scene.add.sprite(playerState.x, playerState.y, remoteKey);
    sprite.setDepth(0);
    sprite.play({ key: getAnimKey(playerState.character, playerState.animState), repeat: -1 });
    remotePlayers.set(sessionId, sprite);

    sprite.setInteractive({ useHandCursor: true });
    sprite.on('pointerdown', () => {
      onRemotePlayerClicked?.(playerState.userId, playerState.character);
    });

    const label = createUsernameLabel(scene, sprite, playerState.username || '???');
    remoteLabels.set(sessionId, label);

    const statusBar = scene.add.sprite(sprite.x + statusBarOffsetX, sprite.y + statusBarOffsetY, 'personal_status_bar');
    statusBar.setDepth(3);
    const startProgress = playerState.studyProgress ?? -1;
    statusBar.setFrame(Math.max(0, startProgress));
    statusBar.setVisible(startProgress >= 0);
    remoteStatusBars.set(sessionId, statusBar);

    $(playerState).listen('studyProgress', (newProgress: number) => {
      statusBar.setFrame(Math.max(0, newProgress));
      statusBar.setVisible(newProgress >= 0);
      console.log('[RECV] progress', newProgress, 'visible:', statusBar.visible);
    });

    updateRemoteStudyItem(sessionId, sprite, playerState.studyItem);

    // react to this specific remote player's state changes
    $(playerState).listen('animState', (newState: string) => {
      sprite.play({ key: getAnimKey(playerState.character, newState), repeat: -1 });
    });

    $(playerState).listen('studyItem', (newItem: string) => {
      updateRemoteStudyItem(sessionId, sprite, newItem);
    });
  };

  const removeRemotePlayer = (sessionId: string) => {
    const sprite = remotePlayers.get(sessionId);
    if (sprite) {
      sprite.destroy();
      remotePlayers.delete(sessionId);
    }
    const label = remoteLabels.get(sessionId);
    if (label) {
      label.destroy();
      remoteLabels.delete(sessionId);
    }
    const itemSprite = remoteStudyItems.get(sessionId);
    if (itemSprite) {
      itemSprite.destroy();
      remoteStudyItems.delete(sessionId);
    }

    const bar = remoteStatusBars.get(sessionId);
if (bar) {
  bar.destroy();
  remoteStatusBars.delete(sessionId);
}
  };

  const joinRoomId = scene.registry.get('joinRoomId');
  const forceNew = scene.registry.get('forceNewRoom');

  let joinPromise;
  if (joinRoomId) {
    joinPromise = client.joinById(joinRoomId, { character: chosenCharacter, username, userId });
  } else if (forceNew) {
    joinPromise = client.create('olin_room', { character: chosenCharacter, username, userId });
  } else {
    joinPromise = client.joinOrCreate('olin_room', { character: chosenCharacter, username, userId });
  }

  scene.registry.set('joinRoomId', null);
  scene.registry.set('forceNewRoom', false);

  joinPromise.then((joinedRoom) => {
    room = joinedRoom;
    console.log('Connected to OlinRoom! sessionId:', room.sessionId);

    const $ = getStateCallbacks(room) as any;
    const mySessionId = joinedRoom.sessionId; // captured directly — no race with `room` assignment

    $(room.state).players.onAdd((playerState: any, sessionId: string) => {
      addRemotePlayer(sessionId, playerState, $, mySessionId);
    });

    $(room.state).players.onRemove((_playerState: any, sessionId: string) => {
      removeRemotePlayer(sessionId);
    });

       room.onLeave((code) => {
      console.log('Left OlinRoom, code:', code);

      if (code === 4001) {
        // this account joined the room from another tab, so this tab exits
        room = null; // already disconnected, so destroy() shouldn't try to leave again
        showToast('You opened this room in another tab.');
        scene.scene.start('WelcomeScene');
      }
    });
  }).catch((err) => {
    console.error('Failed to join OlinRoom:', err);
  });

  const sendAnimState = (animState: 'idle' | 'typing' | 'dance') => {
    room?.send('setAnimState', animState);
  };

  const sendStudyItem = (studyItem: 'none' | 'paper' | 'laptop' | 'book') => {
    room?.send('setStudyItem', studyItem);
  };

  const sendStudyProgress = (progress: number) => {
  room?.send('setStudyProgress', progress);
};

  const destroy = async () => {
    remotePlayers.forEach(sprite => sprite.destroy());
    remotePlayers.clear();
    remoteLabels.forEach(label => label.destroy());
    remoteLabels.clear();
    remoteStudyItems.forEach(sprite => sprite.destroy());
    remoteStudyItems.clear();
    remoteStatusBars.forEach(bar => bar.destroy());
remoteStatusBars.clear();
    await room?.leave();
  };

  return { destroy, sendAnimState, sendStudyItem, sendStudyProgress };
}