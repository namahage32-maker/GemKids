/* =========================================================================
 * 【エリア3】 プレイヤーセーブデータ管理 & Lv.100・112種コレクション管理
 * ========================================================================= */
const STORAGE_KEY = "edu_rpg_save_v3";
const MAX_PLAYER_LEVEL = 100;

// 旧バージョンのおたからIDを新図鑑のIDへ引き継ぐ変換マップ
const LEGACY_ITEM_MAP = {
  "tr_mushroom_badge": "tr_m01",
  "tr_slime_ball":     "tr_m02",
  "tr_zombie_medal":   "tr_m12",
  "tr_gunpowder":      "tr_m15",
  "tr_golden_arrow":   "tr_m19",
  "tr_bell":           "tr_m80",
  "tr_super_star":     "tr_m78",
  "tr_bomb_crown":     "tr_boss_1",
  "tr_koopa_shell":    "tr_boss_13",
  "tr_dragon_egg":     "tr_boss_17",
  "tr_4d_pocket":      "tr_boss_19"
};

function createDefaultPlayer() {
  return {
    playerName: "ゆうしゃ",
    saveTitle: "ぼうけんデータ",
    level: 1,
    exp: 0,
    gold: 0,
    hp: 6,
    baseMaxHp: 6,
    baseAtk: 12,
    ownedItems: [],
    consumables: {
      tl_dorayaki: 2,
      tl_banana_crepe: 1,
      tl_ankipan: 2,
      tl_gapple: 0,
      tl_1up_kinoko: 1,
      tl_michibiki: 1,
      tl_muteki_star: 0
    },
    defeatedBosses: [],
    monstersDefeated: 0,
    totalCorrect: 0,
    difficultyFilter: 'all', // 'all' | 1 | 2 | 3
    battleMode: 'peaceful',
    bossGenre: 'ぜんぶ',
    questionStats: {},
    wrongQuestions: []
  };
}

let player = createDefaultPlayer();
let currentShopTab = 'weapon';
let currentInvTab = 'weapon';
let currentStatsTab = 'wrong'; // 'wrong' | 'accuracy'

let accordionState = {
  boss:  false,
  shop:  false,
  inv:   false,
  stats: false
};

// 画面の縦・横自動判定 ＆ レイアウト切替管理
let layoutPref = 'auto';
let activeLandscapeHomeTab = 'boss';

function isLandscapeActive() {
  if (layoutPref === 'landscape') return true;
  if (layoutPref === 'portrait') return false;
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w >= 900) return true;
  if (w > h && w >= 560) return true;
  return false;
}

function updateLayoutMode() {
  const isLand = isLandscapeActive();
  document.body.classList.toggle('is-landscape', isLand);
  document.body.classList.toggle('is-portrait', !isLand);

  const badge = document.getElementById('layout-status-badge');
  const label = document.getElementById('label-layout-mode');
  const icon  = document.getElementById('icon-layout-mode');

  if (badge) {
    if (layoutPref === 'auto') {
      badge.textContent = isLand ? "🖥️ 横ワイド(自動)" : "📱 縦モード(自動)";
      badge.className = "bg-slate-800 border border-cyan-500/50 text-cyan-300 text-[10px] font-extrabold px-2 py-0.5 rounded-full";
    } else if (layoutPref === 'landscape') {
      badge.textContent = "🖥️ 横ワイド(固定)";
      badge.className = "bg-indigo-950 border border-indigo-400 text-indigo-200 text-[10px] font-extrabold px-2 py-0.5 rounded-full";
    } else {
      badge.textContent = "📱 縦モード(固定)";
      badge.className = "bg-amber-950 border border-amber-400 text-amber-200 text-[10px] font-extrabold px-2 py-0.5 rounded-full";
    }
  }
  if (label) {
    label.textContent = layoutPref === 'auto' ? '自動切替' : (layoutPref === 'landscape' ? '横ワイド固定' : '縦モード固定');
  }
  if (icon) {
    icon.className = isLand ? 'fa-solid fa-laptop' : 'fa-solid fa-mobile-screen';
  }

  applyAccordionUI();
}

function cycleLayoutPref() {
  playSound('click');
  if (layoutPref === 'auto') {
    layoutPref = 'landscape';
    showToast("🖥️ 画面を「横ワイドモード」に固定しました");
  } else if (layoutPref === 'landscape') {
    layoutPref = 'portrait';
    showToast("📱 画面を「縦モード」に固定しました");
  } else {
    layoutPref = 'auto';
    showToast("🔄 画面の向きに合わせて「自動切替」にしました");
  }
  updateLayoutMode();
}

function selectLandscapeHomeTab(tabKey) {
  playSound('click');
  activeLandscapeHomeTab = tabKey;
  applyAccordionUI();
}

window.addEventListener('resize', () => {
  updateLayoutMode();
});
window.addEventListener('orientationchange', () => {
  setTimeout(updateLayoutMode, 100);
});

function toggleAccordion(key) {
  playSound('click');
  accordionState[key] = !accordionState[key];
  applyAccordionUI();
}

function applyAccordionUI() {
  const keys = ['boss', 'shop', 'inv', 'stats'];
  const isLand = document.body.classList.contains('is-landscape');

  keys.forEach(k => {
    const tabBtn = document.getElementById(`land-tab-${k}`);
    if (tabBtn) {
      if (k === activeLandscapeHomeTab) {
        tabBtn.className = "flex-1 py-2 px-2 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1 bg-amber-400 text-slate-950 shadow";
      } else {
        tabBtn.className = "flex-1 py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 text-slate-300 hover:text-white hover:bg-slate-800";
      }
    }
  });

  keys.forEach(k => {
    const wrap = document.getElementById(`acc-wrap-${k}`);
    const body = document.getElementById(`acc-body-${k}`);
    const hint = document.getElementById(`acc-hint-${k}`);
    if (!wrap || !body) return;

    if (isLand) {
      if (k === activeLandscapeHomeTab) {
        wrap.classList.remove('hidden');
        body.classList.remove('hidden');
      } else {
        wrap.classList.add('hidden');
        body.classList.add('hidden');
      }
    } else {
      wrap.classList.remove('hidden');
      const isLongHint = (k === 'boss' || k === 'stats');
      if (accordionState[k]) {
        wrap.classList.add('acc-open');
        body.classList.remove('hidden');
        if (hint) hint.textContent = isLongHint ? 'タップで閉じる' : '閉じる';
      } else {
        wrap.classList.remove('acc-open');
        body.classList.add('hidden');
        if (hint) hint.textContent = isLongHint ? 'タップで開く' : '開く';
      }
    }
  });
}

// 問題の解答結果（正解/不正解）をセーブデータに記録する
function recordQuestionResult(q, isCorrect) {
  if (!q) return false;
  const qId = q.id || `q_${q.genre}_${q.question.slice(0, 12)}`;
  if (!player.questionStats) player.questionStats = {};
  if (!Array.isArray(player.wrongQuestions)) player.wrongQuestions = [];

  const correctText = q.choices[q.answer];
  if (!player.questionStats[qId]) {
    player.questionStats[qId] = {
      correct: 0,
      wrong: 0,
      question: q.question,
      genre: q.genre,
      difficulty: q.difficulty || 1,
      answerText: correctText,
      explanation: q.explanation || ""
    };
  } else {
    player.questionStats[qId].question = q.question;
    player.questionStats[qId].answerText = correctText;
  }

  if (isCorrect) {
    player.questionStats[qId].correct += 1;
    const existIdx = player.wrongQuestions.findIndex(wq => wq.id === qId);
    if (existIdx !== -1) {
      player.wrongQuestions.splice(existIdx, 1);
      return true;
    }
  } else {
    player.questionStats[qId].wrong += 1;
    const existIdx = player.wrongQuestions.findIndex(wq => wq.id === qId);
    if (existIdx !== -1) {
      player.wrongQuestions[existIdx].wrongCount = (player.wrongQuestions[existIdx].wrongCount || 1) + 1;
      player.wrongQuestions[existIdx].question = q.question;
      player.wrongQuestions[existIdx].choices = [...q.choices];
      player.wrongQuestions[existIdx].answer = q.answer;
      player.wrongQuestions[existIdx].explanation = q.explanation || "";
      player.wrongQuestions[existIdx].lastWrongAt = Date.now();
    } else {
      player.wrongQuestions.unshift({
        id: qId,
        genre: q.genre,
        difficulty: q.difficulty || 1,
        question: q.question,
        image: q.image || "",
        choices: [...q.choices],
        answer: q.answer,
        explanation: q.explanation || "",
        wrongCount: 1,
        lastWrongAt: Date.now()
      });
      if (player.wrongQuestions.length > 50) {
        player.wrongQuestions.pop();
      }
    }
  }
  return false;
}

function removeWrongQuestionById(qId) {
  playSound('click');
  player.wrongQuestions = (player.wrongQuestions || []).filter(wq => wq.id !== qId);
  saveToLocal();
  updateAllUI();
  showToast("✨ まちがいノートから 1もん クリアしました！");
}

// ★Lv.100までテンポよく上がっていく必要EXP計算
function getNextLevelExp(lv) {
  if (lv >= MAX_PLAYER_LEVEL) return 999999;
  return Math.round(25 + lv * 22);
}

function getOwnedTreasureCount() {
  return player.ownedItems.filter(id => {
    const item = ITEM_DATA.find(i => i.id === id);
    return item && item.category === 'treasure';
  }).length;
}

// ★全ボス（通常19体＋EX4体＋復習ボス1体）の撃破パッシブボーナス計算
function getBossPassiveBonus() {
  const defeated = player.defeatedBosses || [];
  let goldBonusRate = 0;
  let expBonusRate = 0;

  defeated.forEach(bossId => {
    if (bossId === "boss_review") {
      goldBonusRate += 0.05;
      expBonusRate  += 0.05;
    } else if (["boss_mid_1", "boss_mid_2"].includes(bossId)) {
      goldBonusRate += 0.05;
      expBonusRate  += 0.05;
    } else if (bossId === "boss_high_1") {
      goldBonusRate += 0.10;
      expBonusRate  += 0.10;
    } else if (bossId === "boss_high_2") {
      goldBonusRate += 0.15;
      expBonusRate  += 0.15;
    } else if (["boss_13", "boss_14", "boss_15", "boss_16"].includes(bossId)) {
      goldBonusRate += 0.05;
      expBonusRate  += 0.05;
    } else if (["boss_17", "boss_18"].includes(bossId)) {
      goldBonusRate += 0.08;
      expBonusRate  += 0.08;
    } else if (bossId === "boss_19") {
      goldBonusRate += 0.20;
      expBonusRate  += 0.20;
    } else if (bossId.startsWith("boss_")) {
      goldBonusRate += 0.03;
      expBonusRate  += 0.03;
    }
  });

  return { goldBonusRate, expBonusRate, defeatedCount: defeated.length };
}

// ★おたからコレクションボーナス（5個集めるごとにどんどんパワーアップ！）
function getTreasureCollectionBonus() {
  const count = getOwnedTreasureCount();
  const bossPassive = getBossPassiveBonus();
  const milestones = Math.floor(count / 5);

  return {
    count,
    atkBonus: milestones * 10 + (count >= 50 ? 50 : 0) + (count >= 100 ? 150 : 0),
    hpBonus:  Math.min(16, Math.floor(count / 10) * 2),
    goldRate: 1.0 + (milestones * 0.03) + bossPassive.goldBonusRate,
    expRate:  1.0 + (milestones * 0.03) + bossPassive.expBonusRate
  };
}

function getPlayerMaxHp() {
  let bonusHp = 0;
  player.ownedItems.forEach(itemId => {
    const item = ITEM_DATA.find(i => i.id === itemId);
    if (item && item.heartBonus) bonusHp += item.heartBonus;
  });
  bonusHp += getTreasureCollectionBonus().hpBonus;
  // 最大ハート20個（HP40）まで成長可能！
  return Math.min(40, (player.baseMaxHp || 6) + bonusHp);
}

// 基礎攻撃力（レベルのみに依存）
function getPlayerBaseAtk() {
  return (player.baseAtk || 12) + (player.level - 1) * 6;
}

// 補助攻撃力（武器・防具・おたから・コレクション由来）
function getPlayerItemAtk() {
  let bonus = 0;
  player.ownedItems.forEach(itemId => {
    const item = ITEM_DATA.find(i => i.id === itemId);
    if (item && item.atkBonus) bonus += item.atkBonus;
  });
  bonus += getTreasureCollectionBonus().atkBonus;
  return bonus;
}

// 合計攻撃力（バトルで実際に与えるダメージ）
function getPlayerAtk() {
  return getPlayerBaseAtk() + getPlayerItemAtk();
}

// 敵HP計算用の「レベル標準攻撃力」（アイテムを買っても変動しない基準値）
function getLevelStandardAtk() {
  const base = getPlayerBaseAtk();
  const lvFactor = 1 + Math.pow(Math.max(0, player.level - 1), 0.65) * 0.4;
  return Math.round(base * lvFactor);
}

// ★Lv.1〜Lv.100まで楽しく変化する15段階の称号
function getPlayerTitle(lv) {
  if (lv >= 100) return "👑 四次元ギャラクシー大勇者";
  if (lv >= 90)  return "🌟 でんせつの無敵スター勇者";
  if (lv >= 80)  return "🐉 エンダードラゴンスレイヤー";
  if (lv >= 70)  return "🔥 ネザライトの覇者";
  if (lv >= 60)  return "🚀 22世紀のひみつ道具マスター";
  if (lv >= 50)  return "🌴 ジャングル＆大空の冒険王";
  if (lv >= 40)  return "💎 ダイヤモンドの騎士";
  if (lv >= 30)  return "🎪 ミラクルサーカス勇者";
  if (lv >= 25)  return "🌊 海底神殿のトレジャーハンター";
  if (lv >= 20)  return "🌺 ファイアボールの達人";
  if (lv >= 15)  return "🚁 大空のタケコプター戦士";
  if (lv >= 10)  return "🍌 好奇心いっぱいの大冒険者";
  if (lv >= 6)   return "⛏️ ブロック世界の探検家";
  if (lv >= 3)   return "⚔️ 一人まえの冒険者";
  return "🌱 みならい勇者";
}

function buildHeartsHTML(currentHp, maxHp) {
  const totalHearts = Math.ceil(maxHp / 2);
  let html = "";
  for (let i = 0; i < totalHearts; i++) {
    const heartVal = currentHp - i * 2;
    if (heartVal >= 2) {
      html += `<span class="text-xs sm:text-sm drop-shadow">❤️</span>`;
    } else if (heartVal === 1) {
      html += `<span class="text-xs sm:text-sm drop-shadow">💔</span>`;
    } else {
      html += `<span class="text-xs sm:text-sm opacity-40">🖤</span>`;
    }
  }
  return html;
}

function migrateLegacySaveData(parsed) {
  if (Array.isArray(parsed.ownedItems)) {
    const migrated = parsed.ownedItems.map(id => LEGACY_ITEM_MAP[id] || id);
    parsed.ownedItems = Array.from(new Set(migrated));
  }
  if (typeof parsed.level === 'number' && parsed.level > MAX_PLAYER_LEVEL) {
    parsed.level = MAX_PLAYER_LEVEL;
  }
  return parsed;
}

function saveToLocal() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
  } catch (e) {
    console.warn("LocalSave failed:", e);
  }
}

function loadFromLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("edu_rpg_save_v2");
    if (raw) {
      const parsed = migrateLegacySaveData(JSON.parse(raw));
      const def = createDefaultPlayer();
      player = {
        ...def,
        ...parsed,
        consumables: { ...def.consumables, ...(parsed.consumables || {}) },
        defeatedBosses: Array.isArray(parsed.defeatedBosses) ? parsed.defeatedBosses : [],
        questionStats: parsed.questionStats || {},
        wrongQuestions: Array.isArray(parsed.wrongQuestions) ? parsed.wrongQuestions : []
      };
      const maxHp = getPlayerMaxHp();
      if (typeof player.hp !== 'number' || player.hp > maxHp || player.hp <= 0) {
        player.hp = maxHp;
      }
    }
  } catch (e) {
    console.warn("LocalLoad failed:", e);
  }
}

function buildDefaultSaveName() {
  const today = new Date();
  const dateStr = `${today.getMonth() + 1}月${today.getDate()}日`;
  const pName = (player.playerName || "ゆうしゃ").trim();
  return `${pName}_Lv${player.level}_${dateStr}`;
}

function openSaveModal() {
  playSound('click');
  const modal = document.getElementById('modal-save');
  const input = document.getElementById('save-title-input');
  input.value = buildDefaultSaveName();
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  setTimeout(() => {
    input.focus();
    input.select();
  }, 50);
}

function closeSaveModal() {
  const modal = document.getElementById('modal-save');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function exportSaveFile() {
  playSound('click');
  const input = document.getElementById('save-title-input');
  let title = input.value.trim();
  if (!title) title = buildDefaultSaveName();

  player.saveTitle = title;
  saveToLocal();

  const safeFilename = title.replace(/[\\/:*?"<>|]/g, '_') + ".json";
  const dataStr = JSON.stringify(player, null, 2);
  const blob = new Blob([dataStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = safeFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  closeSaveModal();
  showToast(`💾 「${safeFilename}」を ほぞんしました！`);
}

function triggerLoadFile() {
  playSound('click');
  document.getElementById('file-load-input').click();
}

function handleFileLoad(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const loadedData = migrateLegacySaveData(JSON.parse(e.target.result));
      if (typeof loadedData.level !== 'number') {
        showToast("⚠️ 正しいセーブファイルではありません");
        return;
      }
      const def = createDefaultPlayer();
      player = {
        ...def,
        ...loadedData,
        consumables: { ...def.consumables, ...(loadedData.consumables || {}) },
        defeatedBosses: Array.isArray(loadedData.defeatedBosses) ? loadedData.defeatedBosses : [],
        questionStats: loadedData.questionStats || {},
        wrongQuestions: Array.isArray(loadedData.wrongQuestions) ? loadedData.wrongQuestions : []
      };
      saveToLocal();
      hideTitleScreen();
      returnToHome();
      updateAllUI();
      playSound('levelup');
      showToast(`📂 「${player.saveTitle || file.name}」を よみこみました！`);
    } catch (err) {
      showToast("⚠️ ファイルの読み込みに しっぱいしました");
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

function openResetModal() {
  playSound('click');
  const modal = document.getElementById('modal-reset');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeResetModal() {
  const modal = document.getElementById('modal-reset');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function confirmResetGame() {
  playSound('click');
  closeResetModal();
  showTitleScreen();
  openNameInputModal(true);
}

/* =========================================================================
 * タイトル画面・プレイヤー名登録＆変更システム
 * ========================================================================= */
let isNewGameNameMode = false;

function hasLocalSaveData() {
  try {
    return Boolean(localStorage.getItem(STORAGE_KEY) || localStorage.getItem("edu_rpg_save_v2"));
  } catch (e) {
    return false;
  }
}

function updateTitleScreenUI() {
  const btnCont = document.getElementById('btn-title-continue');
  const infoEl  = document.getElementById('title-continue-info');
  if (!btnCont || !infoEl) return;

  if (hasLocalSaveData()) {
    btnCont.disabled = false;
    const pName = player.playerName || "ゆうしゃ";
    infoEl.textContent = `${pName} / Lv.${player.level}`;
  } else {
    btnCont.disabled = true;
    infoEl.textContent = "セーブデータなし";
  }
}

function showTitleScreen() {
  const titleEl = document.getElementById('screen-title');
  if (!titleEl) return;
  updateTitleScreenUI();
  titleEl.classList.remove('hidden', 'title-hidden');
}

function hideTitleScreen() {
  const titleEl = document.getElementById('screen-title');
  if (!titleEl) return;
  titleEl.classList.add('title-hidden');
  setTimeout(() => {
    titleEl.classList.add('hidden');
  }, 250);
}

function startFromContinue() {
  playSound('click');
  hideTitleScreen();
  updateAllUI();
  showToast(`🗡️ おかえり、${player.playerName || "ゆうしゃ"}！`);
}

function openNameInputModal(isNewGame) {
  playSound('click');
  isNewGameNameMode = Boolean(isNewGame);

  const modal = document.getElementById('modal-name');
  const titleEl = document.getElementById('modal-name-title');
  const descEl  = document.getElementById('modal-name-desc');
  const btnEl   = document.getElementById('btn-confirm-name');
  const input   = document.getElementById('player-name-input');

  if (isNewGameNameMode) {
    titleEl.textContent = "ぼうけんしゃの なまえを いれてね！";
    descEl.textContent  = hasLocalSaveData()
      ? "あたらしい なまえで レベル1から スタートするよ！（※いまの自動セーブは 上書きされます）"
      : "きみの なまえを とうろくして、レベル1から ぼうけんを はじめよう！";
    btnEl.textContent   = "ぼうけんを はじめる！";
    input.value = "";
  } else {
    titleEl.textContent = "なまえを へんこうする";
    descEl.textContent  = "あたらしい プレイヤーの なまえを いれてね！";
    btnEl.textContent   = "へんこうする";
    input.value = player.playerName || "";
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
  setTimeout(() => {
    input.focus();
    input.select();
  }, 50);
}

function closeNameInputModal() {
  const modal = document.getElementById('modal-name');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function confirmPlayerName() {
  playSound('click');
  const input = document.getElementById('player-name-input');
  let newName = input.value.trim();
  if (!newName) newName = "ゆうしゃ";

  if (isNewGameNameMode) {
    player = createDefaultPlayer();
    player.playerName = newName;
    saveToLocal();
    closeNameInputModal();
    hideTitleScreen();
    if (typeof returnToHome === 'function') returnToHome();
    updateAllUI();
    playSound('levelup');
    showToast(`🌱 ようこそ ${newName}！ ぼうけんの はじまりだ！`);
  } else {
    player.playerName = newName;
    saveToLocal();
    closeNameInputModal();
    updateAllUI();
    showToast(`✏️ なまえを「${newName}」に へんこうしました！`);
  }
}

// 起動時にタイトル画面のボタン表示を最新化
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(updateTitleScreenUI, 50);
});
