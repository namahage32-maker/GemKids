/* =========================================================================
 * 【エリア5】 バトル＆クイズ出題ロジック（4段階難易度・限定敵・エフェクト対応版）
 * ========================================================================= */
let currentBattle = {
  active: false,
  waitingNext: false,
  genre: "ぜんぶ",
  bossId: null,
  isBoss: false,
  isReviewBoss: false,
  enemy: null,
  enemyHp: 30,
  enemyMaxHp: 30,
  nextAtkMultiplier: 1.0, // ★1UPキノコ(1.5倍)やスーパースター(2倍)の攻撃倍率バフ
  questionPool: [],
  currentQuestion: null,
  shuffledChoices: [],
  correctShuffledIndex: 0
};

// ★画面全体の被ダメージ演出 ＆ アイテム使用時エフェクト用スタイル初期化（CSSファイル修正不要）
function ensureScreenDamageStyle() {
  if (!document.getElementById('gemkids-screen-damage-style')) {
    const style = document.createElement('style');
    style.id = 'gemkids-screen-damage-style';
    style.textContent = `
      @keyframes screenDamageShake {
        0%, 100% { transform: translate(0, 0); }
        15% { transform: translate(-10px, -6px); }
        30% { transform: translate(10px, 6px); }
        45% { transform: translate(-8px, 6px); }
        60% { transform: translate(8px, -6px); }
        75% { transform: translate(-5px, 3px); }
        90% { transform: translate(5px, -3px); }
      }
      @keyframes screenBorderFlash {
        0% { opacity: 1; }
        100% { opacity: 0; }
      }
      .anim-screen-shake {
        animation: screenDamageShake 0.45s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
      }
      #screen-damage-overlay {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 9999;
        border: 8px solid rgba(244, 63, 94, 0.95);
        box-shadow: inset 0 0 45px rgba(225, 29, 72, 0.85);
        opacity: 0;
      }
      #screen-damage-overlay.active {
        animation: screenBorderFlash 0.55s ease-out forwards;
      }

      /* ★1. ライフ回復エフェクト（ハートが緑に光って弾む＋回復ポップアップ） */
      @keyframes heartHealPulse {
        0%   { transform: scale(1); filter: brightness(1); }
        30%  { transform: scale(1.28); filter: brightness(1.6) drop-shadow(0 0 12px rgba(52, 211, 153, 0.95)); }
        65%  { transform: scale(0.95); filter: brightness(1.3) drop-shadow(0 0 8px rgba(52, 211, 153, 0.7)); }
        100% { transform: scale(1); filter: brightness(1); }
      }
      .anim-heart-heal {
        display: inline-block;
        animation: heartHealPulse 0.75s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
      }
      @keyframes healFloatUp {
        0%   { opacity: 0; transform: translate(-50%, 6px) scale(0.7); }
        25%  { opacity: 1; transform: translate(-50%, -6px) scale(1.1); }
        80%  { opacity: 1; transform: translate(-50%, -22px) scale(1); }
        100% { opacity: 0; transform: translate(-50%, -30px) scale(0.9); }
      }
      .heal-float-popup {
        position: absolute;
        left: 50%;
        top: -6px;
        pointer-events: none;
        z-index: 60;
        white-space: nowrap;
        animation: healFloatUp 1.05s ease-out forwards;
      }

      /* ★2. 選択肢減少エフェクト（揺れながら暗く縮小して消える） */
      @keyframes choiceEliminate {
        0%   { transform: scale(1) translateX(0); filter: brightness(1); opacity: 1; }
        20%  { transform: scale(1.03) translateX(-7px) rotate(-1.5deg); filter: brightness(1.5) sepia(1) hue-rotate(-50deg); }
        40%  { transform: scale(0.97) translateX(7px) rotate(1.5deg); }
        100% { transform: scale(0.86) translateY(8px); filter: grayscale(1) brightness(0.45); opacity: 0.16; }
      }
      .anim-choice-eliminate {
        animation: choiceEliminate 0.55s cubic-bezier(0.36, 0.07, 0.19, 0.97) forwards !important;
        pointer-events: none !important;
        position: relative;
      }

      /* ★3. 攻撃力UPエフェクト（常駐バフアイコンの脈動 ＆ 発動時オーラポップアップ） */
      @keyframes atkBuffBadgePulse {
        0%, 100% { transform: scale(1); box-shadow: 0 0 8px rgba(251, 191, 36, 0.65); }
        50%      { transform: scale(1.09); box-shadow: 0 0 18px rgba(245, 158, 11, 1); }
      }
      .atk-buff-badge {
        animation: atkBuffBadgePulse 1.1s infinite ease-in-out;
      }
      @keyframes powerUpBurst {
        0%   { opacity: 0; transform: translate(-50%, -30%) scale(0.4); }
        25%  { opacity: 1; transform: translate(-50%, -50%) scale(1.18); }
        75%  { opacity: 1; transform: translate(-50%, -55%) scale(1); }
        100% { opacity: 0; transform: translate(-50%, -75%) scale(1.08); }
      }
      .powerup-burst-popup {
        position: absolute;
        left: 50%;
        top: 50%;
        pointer-events: none;
        z-index: 50;
        white-space: nowrap;
        animation: powerUpBurst 1.15s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
    `;
    document.head.appendChild(style);
  }

  let overlay = document.getElementById('screen-damage-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'screen-damage-overlay';
    document.body.appendChild(overlay);
  }
  return overlay;
}

function clearBattleEffects() {
  const layer = document.getElementById('effect-layer');
  if (layer) layer.innerHTML = "";
  const sprite = document.getElementById('enemy-sprite');
  if (sprite) sprite.classList.remove('anim-shake');
  const stage = document.getElementById('battle-stage-box');
  if (stage) stage.classList.remove('anim-player-damage');

  const battleScreen = document.getElementById('screen-battle');
  if (battleScreen) battleScreen.classList.remove('anim-screen-shake');
  const overlay = document.getElementById('screen-damage-overlay');
  if (overlay) overlay.classList.remove('active');
}

// 「ニガテ復習バトル」の開始
function startReviewBossBattle() {
  const wrongList = player.wrongQuestions || [];
  if (wrongList.length === 0) {
    showToast("✨ まちがいノートは 空っぽだよ！ まずはふつうのバトルで遊ぼう！");
    return;
  }
  startBattle("復習", REVIEW_BOSS_CONFIG.id);
}

// ★通常モンスターの選出ロジック（未入手コンプ補助 ＆ 低レベル敵の稀出現対応）
function pickNormalMonsterForPlayer() {
  const unlocked = MONSTER_DATA.filter(m =>
    m.minLv <= player.level && isDifficultyUnlockedForPlayer(m.minDifficulty)
  );
  if (unlocked.length === 0) return MONSTER_DATA[0];

  const exUnlocked     = unlocked.filter(m => m.minDifficulty);
  const normalUnlocked = unlocked.filter(m => !m.minDifficulty);

  // 1. 未入手おたからを持つ「難易度限定モンスター」がいれば高確率で優先出現
  const uncollectedEx = exUnlocked.filter(m =>
    m.dropTreasureId && !player.ownedItems.includes(m.dropTreasureId)
  );
  if (uncollectedEx.length > 0 && Math.random() < 0.65) {
    if (player.difficultyFilter === 3) {
      const highEx = uncollectedEx.filter(m => m.minDifficulty === 3);
      if (highEx.length > 0 && Math.random() < 0.80) {
        return highEx[Math.floor(Math.random() * highEx.length)];
      }
    }
    return uncollectedEx[Math.floor(Math.random() * uncollectedEx.length)];
  }

  // 2. 未入手おたからを持つ通常モンスター（レベルが乖離した過去の取り逃がしも出現維持）
  const uncollectedNormal = normalUnlocked.filter(m =>
    m.dropTreasureId && !player.ownedItems.includes(m.dropTreasureId)
  );
  if (uncollectedNormal.length > 0 && Math.random() < 0.70) {
    // 現在レベル付近の未入手（直近8体）と、過去の取り逃がし未入手に分ける
    const recentUncollected = uncollectedNormal.slice(-8);
    const oldUncollected    = uncollectedNormal.slice(0, -8);

    // 過去の取り逃がしがある場合、40%の確率で古い未入手から選出（直近が尽きれば自動で残りを回収）
    if (oldUncollected.length > 0 && Math.random() < 0.40) {
      return oldUncollected[Math.floor(Math.random() * oldUncollected.length)];
    }
    return recentUncollected[Math.floor(Math.random() * recentUncollected.length)];
  }

  // 3. すべて集めたあとも、中難度・高難度では限定モンスターが25%の確率で登場
  if (exUnlocked.length > 0 && Math.random() < 0.25) {
    return exUnlocked[Math.floor(Math.random() * exUnlocked.length)];
  }

  // 4. 通常モンスターの選出（適正レベル帯85% ／ 低レベル帯の稀出現15%）
  if (normalUnlocked.length === 0) {
    return unlocked[Math.floor(Math.random() * unlocked.length)];
  }
  const recentPool = normalUnlocked.slice(-10);
  const lowLvPool  = normalUnlocked.slice(0, -10);

  if (lowLvPool.length > 0 && Math.random() < 0.15) {
    return lowLvPool[Math.floor(Math.random() * lowLvPool.length)];
  }
  return recentPool[Math.floor(Math.random() * recentPool.length)];
}

function startBattle(genreId, bossId = null) {
  playSound('click');
  ensureScreenDamageStyle();
  clearBattleEffects();

  const isReview = (bossId === REVIEW_BOSS_CONFIG.id);

  currentBattle.genre = genreId;
  currentBattle.bossId = bossId;
  currentBattle.isBoss = Boolean(bossId);
  currentBattle.isReviewBoss = isReview;
  currentBattle.active = true;
  currentBattle.waitingNext = false;
  currentBattle.nextAtkMultiplier = 1.0;

  if (player.hp <= 0) {
    player.hp = getPlayerMaxHp();
  }

  const bossBadge = document.getElementById('battle-boss-badge');
  const stageBox  = document.getElementById('battle-stage-box');
  const playerAtk = getPlayerAtk();

  if (isReview) {
    const reviewCount = Math.min(4, Math.max(1, (player.wrongQuestions || []).length));
    const reviewHp = playerAtk * reviewCount;
    currentBattle.enemy = {
      ...REVIEW_BOSS_CONFIG,
      hp: reviewHp,
      exp: 60 + player.level * 15 + reviewCount * 25,
      gold: 80 + player.level * 20 + reviewCount * 35
    };
    currentBattle.enemyHp = reviewHp;
    currentBattle.enemyMaxHp = reviewHp;
    bossBadge.textContent = `👻 ニガテ復習BOSS (あと${reviewCount}問正解で撃破!)`;
    bossBadge.className = "bg-purple-600 text-white text-[11px] sm:text-xs font-extrabold px-2.5 py-1 rounded-full shadow animate-pulse";
    stageBox.className = "relative bg-gradient-to-b from-purple-950 via-indigo-950 to-slate-800 border-2 border-purple-400 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-between min-h-[190px] sm:min-h-[210px] overflow-hidden";
  } else if (currentBattle.isBoss) {
    const bossObj = BOSS_DATA.find(b => b.id === bossId) || BOSS_DATA[0];
    currentBattle.enemy = bossObj;
    const stdAtk = getLevelStandardAtk();
    const isDefeated = (player.defeatedBosses || []).includes(bossObj.id);
    const isStrongBoss = (bossObj.minDifficulty === 3 || !isDefeated);

    // レベル基準のHP（アイテムを買っても増えない）
    const targetBossHp = Math.round(stdAtk * (isStrongBoss ? 5.2 : 4.5));
    // 極端なワンパン防止（最低4撃）＆未強化での硬すぎ防止（最大6撃）
    const minBossHp = Math.floor(playerAtk * 3.1) + 1;
    const maxBossHp = playerAtk * 6;
    const effectiveBossHp = Math.min(maxBossHp, Math.max(minBossHp, targetBossHp));

    currentBattle.enemyHp = effectiveBossHp;
    currentBattle.enemyMaxHp = effectiveBossHp;

    if (bossObj.minDifficulty === 3) {
      bossBadge.textContent = "⚡ 高難度EX BOSS (限定おたから＆最強装備解放!)";
      bossBadge.className = "bg-fuchsia-600 text-white text-[11px] sm:text-xs font-extrabold px-2.5 py-1 rounded-full shadow animate-pulse";
      stageBox.className = "relative bg-gradient-to-b from-fuchsia-950 via-purple-950 to-slate-900 border-2 border-fuchsia-400 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-between min-h-[190px] sm:min-h-[210px] overflow-hidden";
    } else if (bossObj.minDifficulty === 2) {
      bossBadge.textContent = "🔥 中難度EX BOSS (限定おたから＆限定装備解放!)";
      bossBadge.className = "bg-orange-600 text-white text-[11px] sm:text-xs font-extrabold px-2.5 py-1 rounded-full shadow animate-pulse";
      stageBox.className = "relative bg-gradient-to-b from-orange-950 via-rose-950 to-slate-900 border-2 border-orange-400 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-between min-h-[190px] sm:min-h-[210px] overflow-hidden";
    } else {
      bossBadge.textContent = "🔥 BOSS (おたから＆ボーナス獲得チャンス!)";
      bossBadge.className = "bg-rose-600 text-white text-[11px] sm:text-xs font-extrabold px-2.5 py-1 rounded-full shadow animate-pulse";
      stageBox.className = "relative bg-gradient-to-b from-rose-950 via-slate-900 to-slate-800 border-2 border-rose-500 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-between min-h-[190px] sm:min-h-[210px] overflow-hidden";
    }
  } else {
    const picked = pickNormalMonsterForPlayer();
    currentBattle.enemy = picked;
    const stdAtk = getLevelStandardAtk();
    const isToughEnemy = Boolean(picked.minDifficulty) || (player.level >= 4 && picked.minLv >= player.level - 5);

    // レベル基準のHP（アイテムを買っても増えない）
    const targetNormalHp = Math.round(stdAtk * (isToughEnemy ? 2.9 : 2.3));
    // 極端なワンパン防止（最低2撃）＆未強化での硬すぎ防止（最大4撃）
    const minNormalHp = Math.max(15, Math.floor(playerAtk * 1.1) + 1);
    const maxNormalHp = playerAtk * 4;
    const effectiveHp = Math.min(maxNormalHp, Math.max(minNormalHp, targetNormalHp));

    currentBattle.enemyHp = effectiveHp;
    currentBattle.enemyMaxHp = effectiveHp;

    if (picked.minDifficulty === 3) {
      bossBadge.textContent = "⚡ 高難度限定モンスター！(限定おたから確定!)";
      bossBadge.className = "bg-fuchsia-600 text-white text-[11px] sm:text-xs font-extrabold px-2.5 py-1 rounded-full shadow animate-pulse";
      stageBox.className = "relative bg-gradient-to-b from-fuchsia-950/90 via-indigo-950 to-slate-800 border-2 border-fuchsia-400/80 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-between min-h-[190px] sm:min-h-[210px] overflow-hidden";
    } else if (picked.minDifficulty === 2) {
      bossBadge.textContent = "🔥 中難度限定モンスター！(限定おたから確定!)";
      bossBadge.className = "bg-orange-500 text-white text-[11px] sm:text-xs font-extrabold px-2.5 py-1 rounded-full shadow animate-pulse";
      stageBox.className = "relative bg-gradient-to-b from-amber-950/90 via-indigo-950 to-slate-800 border-2 border-amber-400/80 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-between min-h-[190px] sm:min-h-[210px] overflow-hidden";
    } else {
      bossBadge.className = "hidden";
      stageBox.className = "relative bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-800 border-2 border-slate-600 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-between min-h-[190px] sm:min-h-[210px] overflow-hidden";
    }
  }

  currentBattle.questionPool = buildQuestionPool(genreId, currentBattle.isBoss, isReview);

  showScreen('screen-battle');
  playBgm(currentBattle.isBoss ? 'boss' : 'battle');
  const genreObj = GENRE_CONFIG.find(g => g.id === genreId);
  const genreLabel = isReview
    ? "📝 まちがいノート復習"
    : (genreObj ? `${genreObj.icon} ${genreObj.label}` : genreId);
  document.getElementById('battle-genre-badge').textContent = genreLabel;

  updateBattleHeaderUI();
  updateEnemyDisplay();
  loadNextQuestion();
}

function buildQuestionPool(genreId, isBoss, isReview = false) {
  if (isReview) {
    const wrongStock = (player.wrongQuestions || []).map(wq => ({ ...wq }));
    if (wrongStock.length > 0) {
      return shuffleArray(wrongStock);
    }
  }

  let basePool = QUESTION_DATA.filter(q => genreId === "ぜんぶ" || q.genre === genreId);

  if (genreId === "さんすう" || genreId === "ぜんぶ") {
    const countPerRank = genreId === "さんすう" ? 12 : 4;
    const autoMath1 = generateMathBatch(1, countPerRank);
    const autoMath2 = generateMathBatch(2, countPerRank);
    const autoMath3 = generateMathBatch(3, countPerRank);
    basePool = [...basePool, ...autoMath1, ...autoMath2, ...autoMath3];
  }

  if (genreId === "こくご" || genreId === "ぜんぶ") {
    const countPerRank = genreId === "こくご" ? 8 : 3;
    const autoKokugo1 = generateKokugoBatch(1, countPerRank);
    const autoKokugo2 = generateKokugoBatch(2, countPerRank);
    const autoKokugo3 = generateKokugoBatch(3, countPerRank);
    basePool = [...basePool, ...autoKokugo1, ...autoKokugo2, ...autoKokugo3];
  }

  if (basePool.length === 0) basePool = [...QUESTION_DATA];

  const star1 = basePool.filter(q => q.difficulty === 1);
  const star2 = basePool.filter(q => q.difficulty === 2);
  const star3 = basePool.filter(q => q.difficulty >= 3);

  let targetPool = [];
  const enemyMinDiff = (currentBattle.enemy && currentBattle.enemy.minDifficulty) || 0;

  if (isBoss) {
    if (enemyMinDiff === 3 || player.difficultyFilter === 3) {
      targetPool = star3.length >= 6 ? [...star3] : [...star3, ...star3, ...star2];
    } else if (enemyMinDiff === 2 || player.difficultyFilter === 2) {
      targetPool = [...star2, ...star2, ...star3];
    } else if (player.difficultyFilter === 1) {
      targetPool = [...star1, ...star1, ...star2];
    } else {
      targetPool = [...star3, ...star2, ...star2];
    }
  } else {
    if (player.difficultyFilter === 1) {
      targetPool = [...star1];
    } else if (player.difficultyFilter === 2) {
      targetPool = [...star2, ...star2, ...star2, ...star3];
    } else if (player.difficultyFilter === 3) {
      targetPool = star3.length > 0 ? [...star3] : [...star2];
    } else {
      if (player.level <= 5) {
        targetPool = [...star1];
      } else if (player.level <= 15) {
        targetPool = basePool.filter(q => q.difficulty <= 2);
      } else {
        targetPool = [...basePool];
      }
    }
  }

  if (targetPool.length === 0) targetPool = [...basePool];
  return shuffleArray([...targetPool]);
}

// ★現在のボスと同じ区分（通常 / 中難度EX / 高難度EX）の「次のボス」と挑戦資格を取得するヘルパー
function getNextBossInfo(currentBossId) {
  const currentBoss = BOSS_DATA.find(b => b.id === currentBossId);
  if (!currentBoss) {
    return { nextBoss: null, canChallenge: false, lockReason: "", clearLabel: "👑 すべてのボスを 撃破したぞ！" };
  }

  // 同じ難易度区分（0:通常, 2:中難度EX, 3:高難度EX）のボスだけを抽出
  const currentDiff = currentBoss.minDifficulty || 0;
  const sameGroupBosses = BOSS_DATA.filter(b => (b.minDifficulty || 0) === currentDiff);
  const idx = sameGroupBosses.findIndex(b => b.id === currentBossId);

  if (idx === -1 || idx + 1 >= sameGroupBosses.length) {
    const clearLabel = currentDiff === 3
      ? "👑 高難度EXボスを すべて撃破したぞ！"
      : (currentDiff === 2 ? "👑 中難度EXボスを すべて撃破したぞ！" : "👑 通常ボスを すべて撃破したぞ！");
    return { nextBoss: null, canChallenge: false, lockReason: "制覇！", clearLabel };
  }

  const nextBoss = sameGroupBosses[idx + 1];
  const lvUnlocked = player.level >= nextBoss.unlockLv;
  const diffUnlocked = isDifficultyUnlockedForPlayer(nextBoss.minDifficulty);
  const canChallenge = lvUnlocked && diffUnlocked;

  let lockReason = "";
  if (!diffUnlocked) {
    lockReason = nextBoss.minDifficulty === 3 ? "★★★3限定" : "★★2〜限定";
  } else if (!lvUnlocked) {
    lockReason = `Lv.${nextBoss.unlockLv}で解放`;
  }
  return { nextBoss, canChallenge, lockReason, clearLabel: "" };
}

function continueSameBattle() {
  playSound('click');
  player.hp = getPlayerMaxHp();
  saveToLocal();

  const victoryScreen = document.getElementById('screen-victory');
  const isVictoryScreen = victoryScreen && !victoryScreen.classList.contains('hidden');

  if (currentBattle.isReviewBoss && (!player.wrongQuestions || player.wrongQuestions.length === 0)) {
    showToast("🎉 すべての ニガテ問題を 克服したよ！ すごい！");
    returnToHome();
    return;
  }

  // ★通常ボス勝利後は、条件を満たしていれば「次のボス」へ進む
  if (isVictoryScreen && currentBattle.isBoss && !currentBattle.isReviewBoss) {
    const { nextBoss, canChallenge } = getNextBossInfo(currentBattle.bossId);
    if (nextBoss && canChallenge) {
      startBattle(currentBattle.genre, nextBoss.id);
    }
    return;
  }

  startBattle(currentBattle.genre, currentBattle.bossId);
}

function updateBattleHeaderUI() {
  const maxHp = getPlayerMaxHp();
  const heartsEl = document.getElementById('battle-player-hearts');

  let buffBadgeHTML = "";
  if (currentBattle.nextAtkMultiplier > 1.0) {
    const isDouble = currentBattle.nextAtkMultiplier >= 2.0;
    const badgeColor = isDouble
      ? "bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-500 text-slate-950 border-white"
      : "bg-gradient-to-r from-orange-500 to-rose-500 text-white border-amber-200";
    const icon = isDouble ? "🌟" : "🔥";
    buffBadgeHTML = `
      <span class="atk-buff-badge inline-flex items-center gap-1 ml-2 px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-extrabold border-2 ${badgeColor}">
        <span>${icon}</span>
        <span>次の攻撃 ${currentBattle.nextAtkMultiplier}倍!!</span>
      </span>
    `;
  }

  if (heartsEl) {
    heartsEl.innerHTML = buildHeartsHTML(player.hp, maxHp) + buffBadgeHTML;
  }

  const toolsBar = document.getElementById('battle-tools-bar');
  toolsBar.innerHTML = "";
  const tools = ITEM_DATA.filter(i => i.category === 'tool');

  tools.forEach(t => {
    const count = player.consumables[t.id] || 0;
    const isBasicTool = ['tl_dorayaki', 'tl_ankipan', 'tl_gapple'].includes(t.id);
    if (count <= 0 && !isBasicTool) return;

    const btn = document.createElement('button');
    btn.disabled = count <= 0 || currentBattle.waitingNext;
    btn.onclick = () => useBattleTool(t.id);
    btn.title = t.desc;
    btn.className = "btn-game bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-[11px] font-bold px-2 py-1 rounded-xl flex items-center gap-1";
    btn.innerHTML = `<span>${t.icon}</span><span>${t.name}</span><span class="text-cyan-300 font-extrabold">×${count}</span>`;
    toolsBar.appendChild(btn);
  });
}

// ★エフェクト1：ライフ回復時の視覚演出
function triggerHealVisualEffect(labelText = "回復!") {
  ensureScreenDamageStyle();
  const heartsEl = document.getElementById('battle-player-hearts');
  if (!heartsEl) return;

  heartsEl.classList.remove('anim-heart-heal');
  void heartsEl.offsetWidth;
  heartsEl.classList.add('anim-heart-heal');

  const parent = heartsEl.parentElement || heartsEl;
  parent.style.position = 'relative';

  const pop = document.createElement('div');
  pop.className = 'heal-float-popup font-extrabold text-xs sm:text-sm text-emerald-300 bg-emerald-950/90 border-2 border-emerald-400 px-2.5 py-0.5 rounded-full shadow-lg';
  pop.innerHTML = `✨💚 ${labelText}`;
  parent.appendChild(pop);

  setTimeout(() => {
    if (pop.parentNode) pop.parentNode.removeChild(pop);
    heartsEl.classList.remove('anim-heart-heal');
  }, 1100);
}

// ★エフェクト2：選択肢減少時の視覚演出
function triggerChoiceEliminateVisualEffect(btnEl) {
  if (!btnEl) return;
  ensureScreenDamageStyle();
  btnEl.disabled = true;
  btnEl.classList.add('anim-choice-eliminate');

  const mark = document.createElement('span');
  mark.className = "absolute inset-0 flex items-center justify-center text-3xl sm:text-4xl pointer-events-none drop-shadow";
  mark.textContent = "❌";
  btnEl.appendChild(mark);
}

// ★エフェクト3：攻撃力UP時の視覚演出
function triggerAtkUpVisualEffect(multiplier) {
  ensureScreenDamageStyle();
  const layer = document.getElementById('effect-layer');
  if (!layer) return;

  const isSuper = multiplier >= 2.0;
  const icon = isSuper ? "🌟" : "🍄🔥";
  const colorClass = isSuper ? "text-yellow-300" : "text-orange-400";

  const burst = document.createElement('div');
  burst.className = `powerup-burst-popup font-extrabold text-2xl sm:text-3xl ${colorClass} drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)] text-center`;
  burst.innerHTML = `
    <div class="text-4xl sm:text-5xl mb-1">${icon}</div>
    <div class="bg-slate-950/85 border-2 border-amber-300 px-4 py-1 rounded-2xl">
      ⚡ POWER UP! 攻撃 ${multiplier}倍!
    </div>
  `;
  layer.appendChild(burst);

  setTimeout(() => {
    if (burst.parentNode) burst.parentNode.removeChild(burst);
  }, 1200);
}

// ★全7種のお助けどうぐ効果処理（視覚エフェクト＆3種SE対応）
function useBattleTool(toolId) {
  if (!currentBattle.active || currentBattle.waitingNext) return;
  const count = player.consumables[toolId] || 0;
  if (count <= 0) return;

  const maxHp = getPlayerMaxHp();
  let effectType = null;
  let healLabel = "";

  if (toolId === 'tl_dorayaki') {
    if (player.hp >= maxHp) {
      showToast("❤️ ハートは すでに まんたんだよ！");
      return;
    }
    player.consumables[toolId]--;
    player.hp = Math.min(maxHp, player.hp + 4);
    playSound('item_heal');
    effectType = 'heal';
    healLabel = "ハート +2回復!";
    showToast("🥞 どら焼きを たべて ハートが 2個 回復したよ！");
  } else if (toolId === 'tl_banana_crepe') {
    if (player.hp >= maxHp) {
      showToast("❤️ ハートは すでに まんたんだよ！");
      return;
    }
    player.consumables[toolId]--;
    player.hp = Math.min(maxHp, player.hp + 8);
    playSound('item_heal');
    effectType = 'heal';
    healLabel = "ハート +4回復!";
    showToast("🍌 ジョージのバナナクレープで ハートが 4個 回復したよ！");
  } else if (toolId === 'tl_gapple') {
    if (player.hp >= maxHp) {
      showToast("❤️ ハートは すでに まんたんだよ！");
      return;
    }
    player.consumables[toolId]--;
    player.hp = maxHp;
    playSound('item_heal');
    effectType = 'heal';
    healLabel = "ハート まんたん!";
    showToast("🍎 金のリンゴで ハートが まんたんに なった！");
  } else if (toolId === 'tl_1up_kinoko') {
    player.consumables[toolId]--;
    player.hp = maxHp;
    currentBattle.nextAtkMultiplier = Math.max(currentBattle.nextAtkMultiplier, 1.5);
    playSound('item_power');
    effectType = 'heal_and_power';
    healLabel = "まんたん ＆ 攻撃1.5倍!";
    showToast("🍄 1UPキノコ！ ハートまんたん ＆ 次の攻撃ダメージ 1.5倍！");
  } else if (toolId === 'tl_muteki_star') {
    if (currentBattle.nextAtkMultiplier >= 2.0) {
      showToast("🌟 すでに スーパースターが 発動中だよ！");
      return;
    }
    player.consumables[toolId]--;
    currentBattle.nextAtkMultiplier = 2.0;
    playSound('item_power');
    effectType = 'power';
    showToast("🌟 スーパースター発動！ 次の正解で 2倍の超特大ダメージ！");
  } else if (toolId === 'tl_ankipan' || toolId === 'tl_michibiki') {
    if (!Array.isArray(currentBattle.shuffledChoices) || currentBattle.shuffledChoices.length === 0) {
      return;
    }
    const wrongIndices = [];
    currentBattle.shuffledChoices.forEach((choiceObj, idx) => {
      if (choiceObj && !choiceObj.isCorrect && !choiceObj.hidden) {
        wrongIndices.push(idx);
      }
    });

    const hideCount = toolId === 'tl_michibiki' ? 3 : 2;
    if (wrongIndices.length === 0) {
      showToast("✨ もう まちがいの選択肢は 消えているよ！");
      return;
    }

    player.consumables[toolId]--;
    shuffleArray(wrongIndices);
    const toHide = wrongIndices.slice(0, hideCount);
    toHide.forEach(idx => {
      currentBattle.shuffledChoices[idx].hidden = true;
      const btnEl = document.getElementById(`choice-btn-${idx}`);
      triggerChoiceEliminateVisualEffect(btnEl);
    });

    playSound('item_cut');
    if (toolId === 'tl_michibiki') {
      showToast("👼 みちびきエンゼルが 正解の選択肢を 教えてくれたよ！");
    } else {
      showToast("🍞 アンキパンで まちがいの選択肢を 2つ 消したよ！");
    }
  }

  saveToLocal();
  updateBattleHeaderUI();
  updateAllUI();

  if (effectType === 'heal') {
    triggerHealVisualEffect(healLabel);
  } else if (effectType === 'power') {
    triggerAtkUpVisualEffect(currentBattle.nextAtkMultiplier);
  } else if (effectType === 'heal_and_power') {
    triggerHealVisualEffect(healLabel);
    triggerAtkUpVisualEffect(currentBattle.nextAtkMultiplier);
  }
}

function updateEnemyDisplay() {
  const enemy = currentBattle.enemy;
  const treasureId = enemy.dropTreasureId || enemy.rewardTreasureId;
  const hasTreasure = treasureId && player.ownedItems.includes(treasureId);
  const newMark = (!hasTreasure && treasureId) ? " 🎁NEW!" : "";

  document.getElementById('enemy-name').textContent = `${enemy.name}${newMark}`;
  document.getElementById('enemy-hp').textContent = currentBattle.enemyHp;
  document.getElementById('enemy-max-hp').textContent = currentBattle.enemyMaxHp;

  const hpPercent = Math.max(0, Math.floor((currentBattle.enemyHp / currentBattle.enemyMaxHp) * 100));
  document.getElementById('enemy-hp-bar').style.width = `${hpPercent}%`;

  const spriteEl = document.getElementById('enemy-sprite');
  if (enemy.image) {
    spriteEl.innerHTML = `<img src="${enemy.image}" alt="${enemy.name}" class="max-h-24 sm:max-h-28 object-contain" onerror="this.parentElement.textContent='${enemy.emoji}'">`;
  } else {
    spriteEl.textContent = enemy.emoji;
  }
}

function loadNextQuestion() {
  currentBattle.waitingNext = false;
  clearBattleEffects();

  document.getElementById('answer-feedback').classList.add('hidden');
  document.getElementById('answer-feedback').classList.remove('flex');
  document.getElementById('choices-grid').classList.remove('hidden');

  if (currentBattle.questionPool.length === 0) {
    currentBattle.questionPool = buildQuestionPool(currentBattle.genre, currentBattle.isBoss, currentBattle.isReviewBoss);
  }

  const q = currentBattle.questionPool.pop();
  currentBattle.currentQuestion = q;

  const diff = q.difficulty || 1;
  const diffLabels = { 1: "★1 (やさしい)", 2: "★★2 (ふつう)", 3: "★★★3 (むずかしい!)" };
  document.getElementById('question-difficulty-stars').textContent = `${diffLabels[diff] || "★1"} [${q.genre}]`;
  document.getElementById('question-text').textContent = q.question;

  const statBadge = document.getElementById('question-stat-badge');
  const st = (player.questionStats || {})[q.id];
  if (st && (st.correct + st.wrong) > 0) {
    const total = st.correct + st.wrong;
    const rate  = Math.round((st.correct / total) * 100);
    statBadge.textContent = `これまでの正答率: ${rate}% (${st.correct}/${total}回)`;
    statBadge.className = rate < 50
      ? "bg-rose-950 border border-rose-500/60 text-rose-300 px-2 py-0.5 rounded text-[11px] font-extrabold"
      : "bg-slate-800 border border-slate-600 text-cyan-300 px-2 py-0.5 rounded text-[11px] font-bold";
  } else {
    statBadge.textContent = "✨ 初ちょうせん問題！";
    statBadge.className = "bg-slate-800 border border-slate-700 text-amber-300 px-2 py-0.5 rounded text-[11px] font-bold";
  }

  const imgWrap = document.getElementById('question-image-wrap');
  const imgEl = document.getElementById('question-image');
  if (q.image) {
    imgEl.src = q.image;
    imgWrap.classList.remove('hidden');
    imgWrap.classList.add('flex');
  } else {
    imgWrap.classList.add('hidden');
    imgWrap.classList.remove('flex');
  }

  const choiceObjects = q.choices.map((text, idx) => ({
    text: text,
    isCorrect: idx === q.answer,
    hidden: false
  }));
  shuffleArray(choiceObjects);
  currentBattle.shuffledChoices = choiceObjects;
  currentBattle.correctShuffledIndex = choiceObjects.findIndex(c => c.isCorrect);

  const grid = document.getElementById('choices-grid');
  grid.innerHTML = "";
  const btnColors = [
    "bg-sky-600 hover:bg-sky-500 border-sky-400",
    "bg-emerald-600 hover:bg-emerald-500 border-emerald-400",
    "bg-amber-600 hover:bg-amber-500 border-amber-400",
    "bg-purple-600 hover:bg-purple-500 border-purple-400"
  ];

  choiceObjects.forEach((choiceObj, index) => {
    const btn = document.createElement('button');
    btn.id = `choice-btn-${index}`;
    btn.className = `btn-game ${btnColors[index % 4]} border-2 text-white font-extrabold p-3 sm:p-4 rounded-2xl text-base sm:text-xl flex items-center justify-between gap-2 text-left`;
    btn.onclick = () => submitAnswer(index);
    btn.innerHTML = `
      <div class="flex items-center gap-3">
        <span class="bg-black/30 text-white text-xs sm:text-sm font-extrabold px-2.5 py-1 rounded-lg">[${index + 1}]</span>
        <span>${choiceObj.text}</span>
      </div>
      <i class="fa-solid fa-chevron-right text-white/60 text-sm"></i>
    `;
    grid.appendChild(btn);
  });

  updateBattleHeaderUI();
}

function submitAnswer(choiceIndex) {
  if (!currentBattle.active || currentBattle.waitingNext) return;
  const pickedChoice = currentBattle.shuffledChoices[choiceIndex];
  if (!pickedChoice || pickedChoice.hidden) return;

  currentBattle.waitingNext = true;

  const q = currentBattle.currentQuestion;
  const isCorrect = pickedChoice.isCorrect;

  const overcameWrong = recordQuestionResult(q, isCorrect);

  document.getElementById('choices-grid').classList.add('hidden');
  const feedbackBox = document.getElementById('answer-feedback');
  feedbackBox.classList.remove('hidden');
  feedbackBox.classList.add('flex');

  const iconEl = document.getElementById('feedback-icon');
  const titleEl = document.getElementById('feedback-title');
  const expEl = document.getElementById('feedback-exp');

  if (isCorrect) {
    player.totalCorrect += 1;
    const baseDmg = getPlayerAtk();
    const mult = currentBattle.nextAtkMultiplier || 1.0;

    // ★レベル依存の乱数（0 〜 レベル+2 の上振れ）
    const lvVariance = Math.floor(Math.random() * (player.level + 3));
    // ★10%の確率で「かいしんのいちげき」（ダメージ1.6倍）
    const isCritical = Math.random() < 0.1;
    const critMult = isCritical ? 1.6 : 1.0;

    const dmg = Math.round((baseDmg + lvVariance) * mult * critMult);
    currentBattle.nextAtkMultiplier = 1.0;

    if (isCritical) {
      playSound('critical');
    } else {
      playSound('correct');
    }

    currentBattle.enemyHp = Math.max(0, currentBattle.enemyHp - dmg);

    triggerAttackEffect(dmg, mult, isCritical);
    updateEnemyDisplay();

    iconEl.textContent = isCritical ? "⚡" : (mult > 1.0 ? "🌟" : "⭕");
    const overcomeBadge = overcameWrong ? " ✨【ニガテ克服！】" : "";
    const boostBadge = mult > 1.0 ? ` (パワー${mult}倍!)` : "";
    if (isCritical) {
      titleEl.textContent = `⚡かいしんのいちげき！！ ${dmg} の大ダメージ！${boostBadge}${overcomeBadge}`;
      titleEl.className = "font-extrabold text-lg sm:text-xl text-yellow-300 animate-pulse";
    } else {
      titleEl.textContent = `大せいかい！ ${dmg} のダメージ！${boostBadge}${overcomeBadge}`;
      titleEl.className = "font-extrabold text-lg sm:text-xl text-amber-300";
    }
    expEl.textContent = q.explanation || "やったね！ その調子！";
  } else {
    const correctChoiceObj = currentBattle.shuffledChoices[currentBattle.correctShuffledIndex];
    const correctText = correctChoiceObj ? correctChoiceObj.text : q.choices[q.answer];

    triggerPlayerDamageEffect();

    if (player.battleMode === 'survival') {
      playSound('wrong_damage');
      const enemyAtk = currentBattle.enemy.atk || 1;
      player.hp = Math.max(0, player.hp - enemyAtk);
      updateAllUI();

      iconEl.textContent = "💥";
      titleEl.textContent = `ミス！ 敵の反撃！ こたえは「${correctText}」`;
      titleEl.className = "font-extrabold text-lg sm:text-xl text-rose-400";
      expEl.textContent = `${q.explanation || ""} （📝まちがいノートに記録したよ）`;
    } else {
      playSound('wrong_miss');
      iconEl.textContent = "💡";
      titleEl.textContent = `おしい！ こたえは「${correctText}」だよ`;
      titleEl.className = "font-extrabold text-lg sm:text-xl text-sky-300";
      expEl.textContent = `${q.explanation || ""} （📝まちがいノートに記録したよ）`;
    }
  }

  updateBattleHeaderUI();
  saveToLocal();
}

// ★正答時：斬撃エフェクト（かいしんのいちげき対応）
function triggerAttackEffect(dmg, mult = 1.0, isCritical = false) {
  const sprite = document.getElementById('enemy-sprite');
  if (sprite) {
    sprite.classList.remove('anim-shake');
    void sprite.offsetWidth;
    sprite.classList.add('anim-shake');
  }

  const stage = document.getElementById('battle-stage-box');
  if (stage) {
    stage.classList.remove('anim-player-damage');
    void stage.offsetWidth;
    stage.classList.add('anim-player-damage');
  }

  const layer = document.getElementById('effect-layer');
  if (layer) {
    const hitIcon = isCritical ? "⚡💥🌟" : (mult >= 2.0 ? "🌟💥⚡" : (mult > 1.0 ? "🔥💥" : "💥"));
    const dmgSize = isCritical
      ? "text-4xl sm:text-5xl text-yellow-200"
      : (mult > 1.0 ? "text-4xl sm:text-5xl text-yellow-300" : "text-3xl sm:text-4xl text-amber-300");
    const critLabel = isCritical
      ? `<div class="damage-popup absolute left-1/2 top-1/4 -translate-x-1/2 font-extrabold text-sm sm:text-base text-yellow-200 bg-rose-600/90 border-2 border-yellow-300 px-3 py-0.5 rounded-full whitespace-nowrap shadow-lg">⚡ かいしんのいちげき!!</div>`
      : "";
    layer.innerHTML = `
      <div class="slash-anim absolute left-1/2 top-1/2 text-6xl whitespace-nowrap">${hitIcon}</div>
      ${critLabel}
      <div class="damage-popup absolute left-1/2 top-1/3 font-extrabold ${dmgSize} drop-shadow-[0_3px_3px_rgba(0,0,0,0.9)]">
        -${dmg}${(isCritical || mult > 1.0) ? "!!" : ""}
      </div>
    `;
  }
}

// ★誤答時：画面全体の外枠を赤くし、画面全体を揺らす
function triggerPlayerDamageEffect() {
  const overlay = ensureScreenDamageStyle();
  if (overlay) {
    overlay.classList.remove('active');
    void overlay.offsetWidth;
    overlay.classList.add('active');
  }

  const battleScreen = document.getElementById('screen-battle') || document.body;
  battleScreen.classList.remove('anim-screen-shake');
  void battleScreen.offsetWidth;
  battleScreen.classList.add('anim-screen-shake');
}

function nextStepAfterAnswer() {
  if (!currentBattle.active) return;
  playSound('click');

  if (currentBattle.enemyHp <= 0) {
    handleVictory();
  } else if (player.battleMode === 'survival' && player.hp <= 0) {
    handleGameOver();
  } else {
    loadNextQuestion();
  }
}

function handleGameOver() {
  currentBattle.active = false;
  clearBattleEffects();
  player.hp = getPlayerMaxHp();
  saveToLocal();
  updateAllUI();
  showScreen('screen-gameover');
}

function handleVictory() {
  currentBattle.active = false;
  clearBattleEffects();
  const enemy = currentBattle.enemy;

  const tBonus = getTreasureCollectionBonus();
  const expGain  = Math.round(enemy.exp * tBonus.expRate);
  const goldGain = Math.round(enemy.gold * tBonus.goldRate);

  player.exp += expGain;
  player.gold += goldGain;
  player.monstersDefeated += 1;

  const dropBox = document.getElementById('victory-drop-box');
  let droppedTreasure = null;
  let firstTimeBossClear = false;
  let bonusToolText = "";
  let shopUnlockText = "";

  if (currentBattle.isReviewBoss) {
    if (!player.defeatedBosses.includes(enemy.id)) {
      player.defeatedBosses.push(enemy.id);
      firstTimeBossClear = true;
    }
    if (enemy.rewardTreasureId && !player.ownedItems.includes(enemy.rewardTreasureId)) {
      player.ownedItems.push(enemy.rewardTreasureId);
      droppedTreasure = ITEM_DATA.find(i => i.id === enemy.rewardTreasureId);
    }
    const rewardPool = ["tl_ankipan", "tl_dorayaki", "tl_banana_crepe", "tl_michibiki"];
    const rewardToolId = rewardPool[Math.floor(Math.random() * rewardPool.length)];
    const rewardToolObj = ITEM_DATA.find(i => i.id === rewardToolId);
    if (rewardToolObj) {
      player.consumables[rewardToolId] = (player.consumables[rewardToolId] || 0) + 1;
      bonusToolText = `🎁 復習ご褒美：「${rewardToolObj.icon}${rewardToolObj.name} ×1」をゲット！`;
    }
  } else if (currentBattle.isBoss) {
    if (!player.defeatedBosses.includes(enemy.id)) {
      player.defeatedBosses.push(enemy.id);
      firstTimeBossClear = true;
      const unlockedShopItems = ITEM_DATA.filter(i => i.unlockBossId === enemy.id);
      if (unlockedShopItems.length > 0) {
        const names = unlockedShopItems.map(i => `${i.icon}${i.name}`).join("・");
        shopUnlockText = `🏪 ショップに限定装備「${names}」が解放されたぞ！`;
      }
    }
    if (enemy.rewardTreasureId && !player.ownedItems.includes(enemy.rewardTreasureId)) {
      player.ownedItems.push(enemy.rewardTreasureId);
      droppedTreasure = ITEM_DATA.find(i => i.id === enemy.rewardTreasureId);
    }
  } else {
    // 難易度限定モンスターは未所持おたから100%ドロップ、通常モンスターは85%ドロップ
    const dropRate = enemy.minDifficulty ? 1.0 : 0.85;
    if (enemy.dropTreasureId && !player.ownedItems.includes(enemy.dropTreasureId) && Math.random() < dropRate) {
      player.ownedItems.push(enemy.dropTreasureId);
      droppedTreasure = ITEM_DATA.find(i => i.id === enemy.dropTreasureId);
    }
  }

  const hasItemDrop = Boolean(droppedTreasure || bonusToolText || shopUnlockText);

  if (hasItemDrop) {
    if (droppedTreasure && droppedTreasure.heartBonus) {
      player.hp = Math.min(getPlayerMaxHp(), player.hp + droppedTreasure.heartBonus);
    }
    const passiveNote = (currentBattle.isBoss && firstTimeBossClear && enemy.passiveDesc)
      ? ` ＋ パッシブ【${enemy.passiveDesc}】発動！`
      : "";
    const treasureLine = droppedTreasure
      ? `${droppedTreasure.icon} ${droppedTreasure.name} (${droppedTreasure.desc})${passiveNote}`
      : "";
    document.getElementById('victory-drop-name').textContent = [treasureLine, bonusToolText, shopUnlockText].filter(Boolean).join(" ／ ");
    dropBox.classList.remove('hidden');
    dropBox.classList.add('flex');
  } else {
    dropBox.classList.add('hidden');
    dropBox.classList.remove('flex');
  }

  let leveledUp = false;
  while (player.level < MAX_PLAYER_LEVEL && player.exp >= getNextLevelExp(player.level)) {
    player.exp -= getNextLevelExp(player.level);
    player.level += 1;
    leveledUp = true;
  }
  if (player.level >= MAX_PLAYER_LEVEL) {
    player.exp = 0;
  }
  if (leveledUp) {
    player.hp = getPlayerMaxHp();
  }

  saveToLocal();
  updateAllUI();

  document.getElementById('victory-trophy-icon').textContent = currentBattle.isReviewBoss ? "🎓" : (currentBattle.isBoss ? "👑" : "🏆");
  document.getElementById('victory-headline').textContent = currentBattle.isReviewBoss
    ? "ニガテ復習ボスを 撃破！！"
    : (currentBattle.isBoss ? "ボスを たおしたぞ！！" : "バトルに かったぞ！");
  document.getElementById('victory-enemy-name').textContent = enemy.name;
  document.getElementById('victory-exp').textContent = expGain;
  document.getElementById('victory-gold').textContent = goldGain;

  const continueBtn = document.getElementById('btn-continue-battle');
  continueBtn.disabled = false; // 前回の無効状態をリセット

  if (currentBattle.isReviewBoss && (!player.wrongQuestions || player.wrongQuestions.length === 0)) {
    continueBtn.innerHTML = `<span>🎉 まちがいノート完走！ ホームへ</span>`;
  } else if (currentBattle.isBoss && !currentBattle.isReviewBoss) {
    const { nextBoss, canChallenge, lockReason, clearLabel } = getNextBossInfo(currentBattle.bossId);
    if (!nextBoss) {
      continueBtn.disabled = true;
      continueBtn.innerHTML = `<span>${clearLabel}</span>`;
    } else if (canChallenge) {
      continueBtn.innerHTML = `<span>🔥 次のボスに挑む (${nextBoss.name})</span><span class="text-xs bg-slate-900/20 px-2 py-0.5 rounded">[Enter]</span>`;
    } else {
      continueBtn.disabled = true;
      continueBtn.innerHTML = `<span>🔒 次のボスに挑む (${lockReason})</span>`;
    }
  } else {
    continueBtn.innerHTML = `<span>🔄 このまま つづける</span><span class="text-xs bg-slate-900/20 px-2 py-0.5 rounded">[Enter]</span>`;
  }

  const lvBox = document.getElementById('victory-levelup-box');
  if (leveledUp) {
    document.getElementById('victory-new-level').textContent = player.level;
    lvBox.classList.remove('hidden');
    playSound('levelup');
  } else {
    lvBox.classList.add('hidden');
    playSound('victory');
  }

  if (hasItemDrop) {
    setTimeout(() => {
      playSound('itemget');
    }, 450);
  }

  showScreen('screen-victory');
}

function retreatBattle() {
  playSound('run');
  currentBattle.active = false;
  clearBattleEffects();
  returnToHome();
}

function returnToHome() {
  currentBattle.active = false;
  clearBattleEffects();
  updateAllUI();
  showScreen('screen-home');
  playBgm('home');
}

function showScreen(screenId) {
  ['screen-home', 'screen-battle', 'screen-victory', 'screen-gameover'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (id === screenId) {
      el.classList.remove('hidden');
      el.classList.add('flex');
    } else {
      el.classList.add('hidden');
      el.classList.remove('flex');
    }
  });
}

/* =========================================================================
 * 【エリア6】 PC慣れ用キーボードショートカット & ユーティリティ
 * ========================================================================= */
window.addEventListener('keydown', (e) => {
  if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'SELECT')) {
    if (e.key === 'Enter' && document.activeElement.tagName === 'INPUT') exportSaveFile();
    return;
  }

  if (currentBattle.active) {
    if (!currentBattle.waitingNext) {
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        submitAnswer(idx);
      }
    } else {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        nextStepAfterAnswer();
      }
    }
    return;
  }

  const victoryScreen = document.getElementById('screen-victory');
  const gameoverScreen = document.getElementById('screen-gameover');
  if (!victoryScreen.classList.contains('hidden') || !gameoverScreen.classList.contains('hidden')) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!victoryScreen.classList.contains('hidden')) {
        const continueBtn = document.getElementById('btn-continue-battle');
        if (continueBtn && continueBtn.disabled) return;
      }
      continueSameBattle();
    }
    return;
  }

  const homeScreen = document.getElementById('screen-home');
  if (!homeScreen.classList.contains('hidden')) {
    const num = parseInt(e.key, 10);
    if (num >= 1 && num <= Math.min(9, GENRE_CONFIG.length)) {
      startBattle(GENRE_CONFIG[num - 1].id, null);
    }
  }
});

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById('toast-msg');
  toast.textContent = msg;
  toast.classList.remove('opacity-0');
  toast.classList.add('opacity-100');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('opacity-100');
    toast.classList.add('opacity-0');
  }, 2600);
}

window.onload = function() {
  loadFromLocal();
  updateLayoutMode();
  updateAllUI();
};