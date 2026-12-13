/* =========================================================================
 * 【エリア2】 効果音 (SE) ＆ BGM システム（アイテム3種SE対応版）
 * ========================================================================= */
let soundEnabled = true;
let audioCtx = null;

// ▼ 効果音（SE）のファイルパス設定（空欄なら内蔵のピコピコ音が鳴ります）
const CUSTOM_AUDIO_FILES = {
  click:        "", // ボタンクリック音
  correct:      "./assets/audio/se/attack.mp3", // 正解音 = 攻撃音
  critical:     "./assets/audio/se/critical.mp3", // 正解音 = かいしんのいちげき
  wrong_miss:   "./assets/audio/se/missed.mp3", // 間違い音 = 攻撃ミス
  wrong_damage: "./assets/audio/se/damaged.mp3", // 間違い音 = 被ダメージ
  magic:        "./assets/audio/se/magic.mp3", // 汎用アイテム音（予備）
  
  // ★追加：アイテム効果別の3種類のSE（素材を用意したらパスを書き換えてください）
  item_heal:    "./assets/audio/se/item_heal.mp3", // アイテム回復
  item_cut:     "./assets/audio/se/item_cut.mp3", // アイテム選択肢減少
  item_power:   "./assets/audio/se/item_power.mp3", // アイテム攻撃力UP

  victory:      "./assets/audio/se/win.mp3", // 勝利時ファンファーレ
  levelup:      "./assets/audio/se/levelup.mp3", // レベルアップ
  itemget:      "./assets/audio/se/itemget.mp3", // 勝利時アイテムゲット
  buy:          "./assets/audio/se/buy.mp3", // ショップ購入時
  run:          "./assets/audio/se/run.mp3"  // 逃走時
};

// ▼ BGMのプレイリスト設定（./assets/audio/bgm/ に置いたファイル名をここに並べてください）
const BGM_PLAYLIST = [
  "./assets/audio/bgm/bgm1.mp3",
  "./assets/audio/bgm/bgm2.mp3",
  "./assets/audio/bgm/bgm3.mp3"
];

let bgmQueue = [];          // 未再生のシャッフル済みリスト
let lastPlayedBgm = null;   // 再シャッフル時に同じ曲が連続しないように記録
let currentBgmAudio = null;
let currentBgmKey = null;
let bgmPendingStart = false; // ブラウザの自動再生制限対策フラグ

// 配列をランダムにシャッフルする関数（Fisher-Yates法）
function shuffleBgmArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 未再生リストから次の1曲を取り出す（全曲終わったらリセット＆再シャッフル）
function getNextBgmSrc() {
  if (!BGM_PLAYLIST || BGM_PLAYLIST.length === 0) return null;

  if (bgmQueue.length === 0) {
    bgmQueue = shuffleBgmArray(BGM_PLAYLIST);
    // 2曲以上ある場合、直前の曲と再シャッフル後の1曲目が被らないよう調整
    if (bgmQueue.length > 1 && bgmQueue[0] === lastPlayedBgm) {
      bgmQueue.push(bgmQueue.shift());
    }
  }

  const nextSrc = bgmQueue.shift();
  lastPlayedBgm = nextSrc;
  return nextSrc;
}

// 指定したBGMファイルを再生し、終了時に次の曲へ進む設定を行う
function startBgmTrack(src) {
  stopBgm();
  if (!src || !soundEnabled) return;

  try {
    const audio = new Audio(src);
    audio.loop = false; // 1曲終わったら次の曲へ行くためループOFF
    audio.volume = 0.35;
    audio.dataset.src = src;

    // 1曲が終了したら自動で次の曲へ
    audio.addEventListener('ended', () => {
      if (!soundEnabled) return;
      const nextSrc = getNextBgmSrc();
      if (nextSrc) startBgmTrack(nextSrc);
    });

    currentBgmAudio = audio;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.then(() => {
        bgmPendingStart = false;
      }).catch(() => {
        // 起動直後にブラウザが自動再生をブロックした場合、最初のクリックで開始する
        bgmPendingStart = true;
      });
    }
  } catch (e) {
    console.warn("BGM error:", e);
  }
}

function playBgm(bgmKey) {
  currentBgmKey = bgmKey || 'default';
  if (!soundEnabled) {
    stopBgm();
    return;
  }
  if (!BGM_PLAYLIST || BGM_PLAYLIST.length === 0) {
    stopBgm();
    return;
  }

  // すでに再生中ならそのまま流し続ける（停止中なら再開）
  if (currentBgmAudio) {
    if (currentBgmAudio.paused) {
      currentBgmAudio.play().then(() => {
        bgmPendingStart = false;
      }).catch(() => {
        bgmPendingStart = true;
      });
    }
    return;
  }

  // 初回再生：シャッフルリストから1曲目を選んで再生
  const nextSrc = getNextBgmSrc();
  if (nextSrc) {
    startBgmTrack(nextSrc);
  }
}

// 「次の曲」ボタン押下時に呼ばれる関数
function nextBgm() {
  if (!BGM_PLAYLIST || BGM_PLAYLIST.length === 0) {
    if (typeof showToast === 'function') showToast("🎵 BGMファイルが とうろくされていません");
    return;
  }

  // 音がOFFのときに押された場合はONにしてから再生
  if (!soundEnabled) {
    toggleSound();
  } else {
    playSound('click');
  }

  const nextSrc = getNextBgmSrc();
  if (nextSrc) {
    startBgmTrack(nextSrc);
    const fileName = nextSrc.split('/').pop().replace(/\.[^/.]+$/, "");
    if (typeof showToast === 'function') {
      showToast(`🎵 べつの きょくに したよ！（${fileName}）`);
    }
  }
}

function stopBgm() {
  if (currentBgmAudio) {
    currentBgmAudio.pause();
    currentBgmAudio.currentTime = 0;
    currentBgmAudio = null;
  }
}

// 初回の画面クリック・キー入力でBGMを開始させる（ブラウザの自動再生制限対策）
function handleFirstInteractionForBgm() {
  if (!soundEnabled) return;
  if (bgmPendingStart && currentBgmAudio && currentBgmAudio.paused) {
    currentBgmAudio.play().then(() => {
      bgmPendingStart = false;
    }).catch(() => {});
  } else if (!currentBgmAudio && BGM_PLAYLIST.length > 0) {
    playBgm(currentBgmKey || 'home');
  }
}
document.addEventListener('pointerdown', handleFirstInteractionForBgm, { passive: true });
document.addEventListener('keydown', handleFirstInteractionForBgm, { passive: true });

function playSound(type) {
  if (!soundEnabled) return;

  const soundKey = (type === 'wrong') ? 'wrong_miss' : type;

  if (CUSTOM_AUDIO_FILES[soundKey]) {
    const audio = new Audio(CUSTOM_AUDIO_FILES[soundKey]);
    audio.play().catch(() => {});
    return;
  }
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const now = audioCtx.currentTime;

    if (soundKey === 'click') {
      playTone(600, 'sine', now, 0.06, 0.12);
    } else if (soundKey === 'correct') {
      playTone(523.25, 'triangle', now, 0.1, 0.2);
      playTone(659.25, 'triangle', now + 0.08, 0.1, 0.2);
      playTone(1046.5, 'triangle', now + 0.16, 0.22, 0.25);
    } else if (soundKey === 'critical') {
      // ★かいしんのいちげき（専用SE未設定時の内蔵音）
      playTone(150, 'sawtooth', now, 0.16, 0.25);
      const notes = [523.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0];
      notes.forEach((f, i) => playTone(f, 'square', now + 0.04 + i * 0.04, 0.16, 0.16));
    } else if (soundKey === 'wrong_miss') {
      playTone(260, 'sine', now, 0.12, 0.15);
      playTone(200, 'sine', now + 0.12, 0.2, 0.15);
    } else if (soundKey === 'wrong_damage') {
      playTone(160, 'sawtooth', now, 0.15, 0.22);
      playTone(110, 'sawtooth', now + 0.12, 0.28, 0.25);
    } else if (soundKey === 'magic') {
      const notes = [587.33, 783.99, 987.77, 1174.66, 1567.98];
      notes.forEach((f, i) => playTone(f, 'sine', now + i * 0.05, 0.14, 0.15));
    } else if (soundKey === 'item_heal') {
      // ★ライフ回復（優しく 포ワワ〜ンと上がる癒やし音）
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => playTone(f, 'sine', now + i * 0.07, 0.2, 0.18));
    } else if (soundKey === 'item_cut') {
      // ★選択肢減少（シュパッ！と選択肢を切り捨てる音）
      playTone(900, 'triangle', now, 0.06, 0.2);
      playTone(450, 'sawtooth', now + 0.05, 0.12, 0.18);
    } else if (soundKey === 'item_power') {
      // ★攻撃力UP（ギュイーン！と力強く上昇するパワーアップ音）
      const notes = [330, 440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((f, i) => playTone(f, 'square', now + i * 0.055, 0.14, 0.16));
    } else if (soundKey === 'victory') {
      const notes = [523.25, 523.25, 523.25, 659.25, 783.99, 1046.5];
      const times = [0, 0.12, 0.24, 0.36, 0.50, 0.68];
      const lens  = [0.1, 0.1, 0.1, 0.12, 0.15, 0.35];
      notes.forEach((f, i) => playTone(f, 'square', now + times[i], lens[i], 0.15));
    } else if (soundKey === 'levelup') {
      const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.5];
      notes.forEach((f, i) => playTone(f, 'triangle', now + i * 0.08, 0.15, 0.22));
    } else if (soundKey === 'itemget') {
      const notes = [659.25, 783.99, 987.77, 1318.5];
      const times = [0, 0.09, 0.18, 0.27];
      const lens  = [0.08, 0.08, 0.08, 0.3];
      notes.forEach((f, i) => playTone(f, 'triangle', now + times[i], lens[i], 0.2));
    } else if (soundKey === 'buy') {
      playTone(987.77, 'sine', now, 0.08, 0.18);
      playTone(1318.5, 'sine', now + 0.08, 0.25, 0.22);
    } else if (soundKey === 'run') {
      const notes = [500, 420, 340, 260];
      notes.forEach((f, i) => playTone(f, 'triangle', now + i * 0.05, 0.07, 0.15));
    }
  } catch (e) {
    console.warn("Audio error:", e);
  }
}

function playTone(freq, type, startTime, duration, volume) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(volume, startTime);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration);
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  const icon = document.getElementById('icon-sound');
  icon.className = soundEnabled ? 'fa-solid fa-volume-high' : 'fa-solid fa-volume-xmark text-rose-400';
  if (soundEnabled) {
    playSound('click');
    playBgm(currentBgmKey || 'home');
  } else {
    stopBgm();
  }
  showToast(soundEnabled ? "🔊 音を ON にしました" : "🔇 音を OFF にしました");
}