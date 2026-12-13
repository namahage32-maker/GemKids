/* =========================================================================
 * 【エリア4】 ホーム画面UI更新・112種おたから図鑑・ボス一覧・成績ノート
 * ========================================================================= */
function isDifficultyUnlockedForPlayer(minDifficulty) {
  if (!minDifficulty) return true;
  const current = player.difficultyFilter || 'all';
  if (minDifficulty === 2) return current === 2 || current === 3;
  if (minDifficulty === 3) return current === 3;
  return true;
}

function populateDynamicGenreSelects() {
  const bossSelect = document.getElementById('boss-genre-select');
  if (bossSelect && bossSelect.options.length !== GENRE_CONFIG.length) {
    bossSelect.innerHTML = "";
    const sortedGenres = [
      ...GENRE_CONFIG.filter(g => g.id === "ぜんぶ"),
      ...GENRE_CONFIG.filter(g => g.id !== "ぜんぶ")
    ];
    sortedGenres.forEach(g => {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = `${g.icon} ${g.label}`;
      bossSelect.appendChild(opt);
    });
  }

  const statsGenreFilter = document.getElementById('stats-genre-filter');
  if (statsGenreFilter && statsGenreFilter.options.length !== GENRE_CONFIG.length) {
    const prevVal = statsGenreFilter.value || "ぜんぶ";
    statsGenreFilter.innerHTML = "";
    const sortedGenres = [
      ...GENRE_CONFIG.filter(g => g.id === "ぜんぶ"),
      ...GENRE_CONFIG.filter(g => g.id !== "ぜんぶ")
    ];
    sortedGenres.forEach(g => {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = `${g.icon} ${g.label}`;
      statsGenreFilter.appendChild(opt);
    });
    statsGenreFilter.value = prevVal;
  }

  const shortcutHint = document.getElementById('genre-shortcut-hint');
  if (shortcutHint) {
    shortcutHint.textContent = `キー [1]〜[${Math.min(9, GENRE_CONFIG.length)}] でも えらべるよ`;
  }
}

function updateAllUI() {
  populateDynamicGenreSelects();

  const maxHp = getPlayerMaxHp();
  if (player.hp > maxHp) player.hp = maxHp;

  document.getElementById('ui-level').textContent = player.level >= MAX_PLAYER_LEVEL ? "100(MAX)" : player.level;
  const nameEl = document.getElementById('ui-player-name');
  if (nameEl) nameEl.textContent = player.playerName || "ゆうしゃ";
  document.getElementById('ui-player-title').textContent = getPlayerTitle(player.level);
  if (typeof updateTitleScreenUI === 'function') updateTitleScreenUI();
  document.getElementById('header-hearts').innerHTML = buildHeartsHTML(player.hp, maxHp);

  const nextExp = getNextLevelExp(player.level);
  if (player.level >= MAX_PLAYER_LEVEL) {
    document.getElementById('ui-exp').textContent = "MAX";
    document.getElementById('ui-next-exp').textContent = "MAX";
    document.getElementById('ui-exp-bar').style.width = "100%";
  } else {
    document.getElementById('ui-exp').textContent = player.exp;
    document.getElementById('ui-next-exp').textContent = nextExp;
    const expPercent = Math.min(100, Math.floor((player.exp / nextExp) * 100));
    document.getElementById('ui-exp-bar').style.width = `${expPercent}%`;
  }

  document.getElementById('ui-atk').textContent = getPlayerAtk();
  document.getElementById('ui-gold').textContent = player.gold;
  document.getElementById('shop-header-gold').textContent = player.gold;
  document.getElementById('ui-monsters-defeated').textContent = player.monstersDefeated;
  document.getElementById('ui-total-correct').textContent = player.totalCorrect;

  const bossSelect = document.getElementById('boss-genre-select');
  if (bossSelect) bossSelect.value = player.bossGenre || 'ぜんぶ';

  renderDifficultyButtons();
  renderBattleModeButtons();
  renderGenreButtons();
  renderBossButtons();
  renderShop();
  renderInventory();
  renderStatsAndWrongNote();
  applyAccordionUI();
}

function setDifficultyFilter(filterVal) {
  playSound('click');
  player.difficultyFilter = filterVal;
  saveToLocal();
  renderDifficultyButtons();
  renderBossButtons();

  if (filterVal === 2) {
    showToast("🔥 ★★2 ふつう：中難度限定の敵＆EXボスが 解放されたよ！");
  } else if (filterVal === 3) {
    showToast("⚡ ★★★3 むずかしい：高難度限定の敵＆EXボスが 解放されたよ！");
  } else if (filterVal === 1) {
    showToast("🌱 ★1 やさしい（5さい向け）に したよ！");
  } else {
    showToast("🎓 おまかせ（レベルに合わせて自動調整）に したよ！");
  }
}

function renderDifficultyButtons() {
  const current = player.difficultyFilter || 'all';
  const configs = [
    { id: 'all', el: document.getElementById('diff-btn-all'), activeClass: "bg-amber-400 text-slate-950 border-amber-200 shadow" },
    { id: 1,     el: document.getElementById('diff-btn-1'),   activeClass: "bg-emerald-400 text-slate-950 border-emerald-200 shadow" },
    { id: 2,     el: document.getElementById('diff-btn-2'),   activeClass: "bg-orange-500 text-white border-amber-200 shadow" },
    { id: 3,     el: document.getElementById('diff-btn-3'),   activeClass: "bg-gradient-to-r from-fuchsia-600 to-rose-600 text-white border-pink-300 shadow" }
  ];

  configs.forEach(c => {
    if (!c.el) return;
    if (c.id === current) {
      c.el.className = `diff-btn px-1.5 py-1.5 rounded-xl font-extrabold text-[11px] border-2 transition-all ${c.activeClass}`;
    } else {
      c.el.className = "diff-btn px-1.5 py-1.5 rounded-xl font-bold text-[11px] border-2 bg-slate-800 text-slate-300 border-slate-600 hover:bg-slate-700 transition-all";
    }
  });

  const hintEl = document.getElementById('diff-bonus-hint');
  if (hintEl) {
    if (current === 3) {
      hintEl.textContent = "⚡ 高難度限定モンスター＆EXボス解放中！（中難度限定も出現）";
      hintEl.className = "text-[10px] text-fuchsia-300 font-extrabold";
    } else if (current === 2) {
      hintEl.textContent = "🔥 中難度限定モンスター＆EXボス解放中！";
      hintEl.className = "text-[10px] text-orange-300 font-extrabold";
    } else if (current === 1) {
      hintEl.textContent = "🌱 ★1やさしい問題のみ（5さい向け）";
      hintEl.className = "text-[10px] text-emerald-300 font-bold";
    } else {
      hintEl.textContent = "レベルに合わせて自動調整（※限定敵は★★2〜）";
      hintEl.className = "text-[10px] text-amber-300 font-bold";
    }
  }
}

function setBattleMode(mode) {
  playSound('click');
  player.battleMode = mode;
  player.hp = getPlayerMaxHp();
  saveToLocal();
  updateAllUI();
  showToast(mode === 'peaceful' ? "🕊️ ピースフルモード（ダメージなし）にしたよ" : "⚔️ サバイバルモード（敵から反撃あり）にしたよ");
}

function renderBattleModeButtons() {
  const mode = player.battleMode || 'peaceful';
  const btnPeace = document.getElementById('mode-btn-peaceful');
  const btnSurv  = document.getElementById('mode-btn-survival');
  if (mode === 'peaceful') {
    btnPeace.className = "flex-1 px-2.5 py-1.5 rounded-xl font-extrabold text-xs border-2 bg-emerald-400 text-slate-950 border-emerald-200 shadow";
    btnSurv.className  = "flex-1 px-2.5 py-1.5 rounded-xl font-bold text-xs border-2 bg-slate-800 text-slate-300 border-slate-600 hover:bg-slate-700";
  } else {
    btnPeace.className = "flex-1 px-2.5 py-1.5 rounded-xl font-bold text-xs border-2 bg-slate-800 text-slate-300 border-slate-600 hover:bg-slate-700";
    btnSurv.className  = "flex-1 px-2.5 py-1.5 rounded-xl font-extrabold text-xs border-2 bg-rose-500 text-white border-rose-300 shadow";
  }
}

function setBossGenre(genreVal) {
  playSound('click');
  player.bossGenre = genreVal;
  saveToLocal();
}

function renderGenreButtons() {
  const container = document.getElementById('genre-list');
  container.innerHTML = "";
  GENRE_CONFIG.forEach((g, idx) => {
    const btn = document.createElement('button');
    btn.className = `btn-game bg-gradient-to-br ${g.color} p-3 rounded-2xl text-left flex items-center justify-between border-2 border-white/20 hover:brightness-110`;
    btn.onclick = () => startBattle(g.id, null);
    btn.innerHTML = `
      <div class="flex items-center gap-2.5">
        <span class="text-2xl sm:text-3xl drop-shadow">${g.icon}</span>
        <div>
          <div class="font-extrabold text-sm sm:text-base text-white leading-tight">${g.label}</div>
          <div class="text-[10px] sm:text-[11px] text-white/85 mt-0.5">${g.desc}</div>
        </div>
      </div>
      <span class="bg-black/30 text-white text-xs font-extrabold px-2 py-0.5 rounded-lg">[${idx + 1}]</span>
    `;
    container.appendChild(btn);
  });
}

// ★ホーム画面最上部に「ボス挑戦可能」通知バナーを表示する
function renderHomeBossNotifyBanner(challengeableBosses) {
  const homeScreen = document.getElementById('screen-home');
  if (!homeScreen) return;

  let banner = document.getElementById('home-boss-notify-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'home-boss-notify-banner';
    homeScreen.prepend(banner);
  }

  if (!challengeableBosses || challengeableBosses.length === 0) {
    banner.className = 'hidden';
    banner.innerHTML = '';
    return;
  }

  const nextBoss = challengeableBosses[0];
  const moreCount = challengeableBosses.length - 1;
  const moreText = moreCount > 0 ? `（ほか ${moreCount}体も挑戦可能！）` : "";

  banner.className = "w-full mb-3 bg-gradient-to-r from-rose-700 via-amber-600 to-rose-700 border-2 border-amber-300 rounded-2xl p-2.5 sm:p-3 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-2";
  banner.innerHTML = `
    <div class="flex items-center gap-2.5 min-w-0">
      <span class="text-2xl sm:text-3xl animate-bounce shrink-0">${nextBoss.emoji}</span>
      <div class="min-w-0">
        <div class="text-[11px] font-extrabold text-amber-200 tracking-wide">
          🔥 新しいボスに ちょうせんできるぞ！${moreText}
        </div>
        <div class="font-extrabold text-sm sm:text-base text-white truncate">
          ${nextBoss.name} <span class="text-xs text-amber-100 font-bold">が まっている！</span>
        </div>
      </div>
    </div>
    <div class="flex items-center gap-2 w-full sm:w-auto shrink-0">
      <button onclick="startBattle(player.bossGenre || 'ぜんぶ', '${nextBoss.id}')"
        class="btn-game flex-1 sm:flex-none bg-amber-300 hover:bg-amber-200 text-slate-950 font-extrabold text-xs sm:text-sm px-3.5 py-2 rounded-xl shadow border border-white whitespace-nowrap">
        ⚔️ いま挑む！
      </button>
      <button onclick="openBossSectionFromBanner()"
        class="btn-game bg-slate-900/70 hover:bg-slate-800 text-amber-200 font-bold text-xs px-3 py-2 rounded-xl border border-amber-300/60 whitespace-nowrap">
        一覧を見る
      </button>
    </div>
  `;
}

// ★通知バナーの「一覧を見る」押下時にボス欄を開いて表示する
function openBossSectionFromBanner() {
  playSound('click');
  const isLand = document.body.classList.contains('is-landscape');
  if (isLand) {
    selectLandscapeHomeTab('boss');
  } else {
    accordionState.boss = true;
    applyAccordionUI();
    const bossWrap = document.getElementById('acc-wrap-boss');
    if (bossWrap) {
      bossWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}

function renderBossButtons() {
  const wrongCount = (player.wrongQuestions || []).length;
  const reviewCard = document.getElementById('review-boss-card');
  const reviewDefeated = (player.defeatedBosses || []).includes(REVIEW_BOSS_CONFIG.id);
  const reviewTreasure = ITEM_DATA.find(i => i.id === REVIEW_BOSS_CONFIG.rewardTreasureId);

  if (reviewCard) {
    reviewCard.innerHTML = `
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-2xl bg-purple-900/80 border-2 border-purple-400 flex items-center justify-center text-3xl shadow">
          ${REVIEW_BOSS_CONFIG.emoji}
        </div>
        <div>
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-extrabold text-sm sm:text-base text-purple-200">${REVIEW_BOSS_CONFIG.name}</span>
            <span class="bg-purple-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
              要復習ストック: ${wrongCount}問
            </span>
            ${reviewDefeated ? `<span class="bg-emerald-400 text-slate-950 text-[10px] font-extrabold px-2 py-0.5 rounded-full">初討伐済✨</span>` : ""}
          </div>
          <p class="text-[11px] text-slate-300 mt-0.5">
            まちがえた問題だけを出題！ 勝つと <strong class="text-amber-300">🎁${reviewTreasure ? reviewTreasure.name : "メダル"}</strong> ＆ <strong class="text-cyan-300">毎回お助け道具(🍞/🥞/🍌/👼)</strong> がもらえるぞ！
          </p>
        </div>
      </div>
      <button onclick="startReviewBossBattle()" ${wrongCount === 0 ? 'disabled' : ''} 
        class="btn-game w-full sm:w-auto bg-gradient-to-r from-purple-500 to-pink-500 hover:brightness-110 text-white font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-xl whitespace-nowrap border border-white/30">
        ${wrongCount > 0 ? `🔥 復習ボスに挑む (${wrongCount}問)` : `✨ まちがいゼロ！`}
      </button>
    `;
  }

  const headerBadge = document.getElementById('boss-header-badge');
  const challengeableBosses = BOSS_DATA.filter(b =>
    player.level >= b.unlockLv &&
    isDifficultyUnlockedForPlayer(b.minDifficulty) &&
    !player.defeatedBosses.includes(b.id)
  );
  const landBossBadge = document.getElementById('land-badge-boss');

  // ★ホーム画面最上部のボス挑戦可能バナーを更新
  renderHomeBossNotifyBanner(challengeableBosses);

  if (challengeableBosses.length > 0 && wrongCount > 0) {
    headerBadge.textContent = `🔥 未討伐ボス${challengeableBosses.length}体 ＆ 👻復習${wrongCount}問`;
    headerBadge.className = "bg-amber-400 text-slate-950 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full animate-pulse";
    if (landBossBadge) {
      landBossBadge.textContent = `挑${challengeableBosses.length}・復${wrongCount}`;
      landBossBadge.className = "bg-rose-600 text-white text-[10px] px-1.5 py-0.5 rounded-full";
    }
  } else if (challengeableBosses.length > 0) {
    headerBadge.textContent = `🔥 未討伐ボス ${challengeableBosses.length}体 挑戦可能！`;
    headerBadge.className = "bg-amber-400 text-slate-950 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full animate-pulse";
    if (landBossBadge) {
      landBossBadge.textContent = `挑${challengeableBosses.length}`;
      landBossBadge.className = "bg-rose-600 text-white text-[10px] px-1.5 py-0.5 rounded-full";
    }
  } else if (wrongCount > 0) {
    headerBadge.textContent = `👻 復習ボス出現中(${wrongCount}問)！`;
    headerBadge.className = "bg-purple-500 text-white text-[11px] font-extrabold px-2.5 py-0.5 rounded-full animate-pulse";
    if (landBossBadge) {
      landBossBadge.textContent = `復習${wrongCount}`;
      landBossBadge.className = "bg-purple-600 text-white text-[10px] px-1.5 py-0.5 rounded-full";
    }
  } else {
    headerBadge.textContent = `👑 討伐済 ${player.defeatedBosses.length}/${BOSS_DATA.length + 1}体`;
    headerBadge.className = "bg-emerald-500 text-slate-950 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full";
    if (landBossBadge) {
      landBossBadge.textContent = `${player.defeatedBosses.length}冠`;
      landBossBadge.className = "bg-emerald-600 text-white text-[10px] px-1.5 py-0.5 rounded-full";
    }
  }

  const passiveBanner = document.getElementById('boss-passive-banner');
  const bossPassive = getBossPassiveBonus();
  const goldPct = Math.round(bossPassive.goldBonusRate * 100);
  const expPct  = Math.round(bossPassive.expBonusRate * 100);

  passiveBanner.innerHTML = `
    <div class="font-extrabold text-amber-300 flex items-center gap-1.5">
      <span>👑 ボス討伐パッシブボーナス (${bossPassive.defeatedCount}/${BOSS_DATA.length + 1}体討伐)</span>
    </div>
    <div class="text-slate-200 font-bold text-[11px]">
      ${bossPassive.defeatedCount === 0 
        ? "ボスを倒すと 専用おたから＆獲得ゴールド・EXPアップが永続発動するよ！"
        : `✨ 獲得ゴールド +${goldPct}% UP ／ 獲得EXP +${expPct}% UP （＋ボスおたからステータス上昇中！）`
      }
    </div>
  `;

  const container = document.getElementById('boss-list');
  container.innerHTML = "";
  BOSS_DATA.forEach(boss => {
    const lvUnlocked   = player.level >= boss.unlockLv;
    const diffUnlocked = isDifficultyUnlockedForPlayer(boss.minDifficulty);
    const unlocked     = lvUnlocked && diffUnlocked;
    const defeated     = player.defeatedBosses.includes(boss.id);
    const rewardItem   = ITEM_DATA.find(i => i.id === boss.rewardTreasureId);

    const btn = document.createElement('button');
    btn.disabled = !unlocked;
    btn.onclick = () => startBattle(player.bossGenre || "ぜんぶ", boss.id);

    let diffBadgeHTML = "";
    if (boss.minDifficulty === 3) {
      diffBadgeHTML = `<span class="bg-fuchsia-500 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full">⚡高難度限定</span>`;
    } else if (boss.minDifficulty === 2) {
      diffBadgeHTML = `<span class="bg-orange-500 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full">🔥中難度限定</span>`;
    }

    if (unlocked) {
      if (defeated) {
        btn.className = "btn-game bg-gradient-to-br from-slate-800 to-indigo-950 hover:brightness-110 border-2 border-emerald-400/60 p-3 rounded-2xl text-left flex flex-col justify-between gap-2";
      } else if (boss.minDifficulty === 3) {
        btn.className = "btn-game bg-gradient-to-br from-fuchsia-800 via-purple-800 to-rose-800 hover:brightness-110 border-2 border-pink-300 p-3 rounded-2xl text-left flex flex-col justify-between gap-2 shadow-lg";
      } else if (boss.minDifficulty === 2) {
        btn.className = "btn-game bg-gradient-to-br from-orange-700 via-amber-700 to-rose-700 hover:brightness-110 border-2 border-amber-200 p-3 rounded-2xl text-left flex flex-col justify-between gap-2 shadow-lg";
      } else {
        btn.className = "btn-game bg-gradient-to-br from-rose-700 to-amber-700 hover:brightness-110 border-2 border-amber-300 p-3 rounded-2xl text-left flex flex-col justify-between gap-2 shadow-lg";
      }
    } else {
      btn.className = "btn-game bg-slate-800/90 border-2 border-slate-700 p-3 rounded-2xl text-left flex flex-col justify-between gap-2";
    }

    let actionLabel = "挑む ▶";
    if (!unlocked) {
      if (!diffUnlocked) {
        actionLabel = boss.minDifficulty === 3 ? "🔒 ★★★3限定" : "🔒 ★★2〜限定";
      } else {
        actionLabel = `あとLv.${boss.unlockLv - player.level}`;
      }
    }

    btn.innerHTML = `
      <div class="flex items-center justify-between w-full gap-1">
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-2xl sm:text-3xl shrink-0">${unlocked ? boss.emoji : "🔒"}</span>
          <div class="min-w-0">
            <div class="flex items-center gap-1 flex-wrap mb-0.5">${diffBadgeHTML}</div>
            <div class="font-extrabold text-xs sm:text-sm text-white leading-tight">${boss.name}</div>
            <div class="text-[10px] text-amber-200 font-bold mt-0.5">解放: Lv.${boss.unlockLv}${boss.minDifficulty ? (boss.minDifficulty === 3 ? " / ★★★3" : " / ★★2〜") : ""}</div>
          </div>
        </div>
        ${defeated ? `<span class="bg-emerald-400 text-slate-950 text-[10px] font-extrabold px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">討伐済✨</span>` : ""}
      </div>
      <div class="text-[10px] text-amber-200/90 bg-black/25 rounded-lg px-2 py-1">
        🎁 ${rewardItem ? `${rewardItem.icon}${rewardItem.name}` : "おたから"}<br>
        ⚡ パッシブ: ${boss.passiveDesc}
      </div>
      <div class="text-[11px] text-slate-200 flex items-center justify-between pt-0.5">
        <span class="text-[10px] text-slate-300 truncate">${boss.desc}</span>
        <span class="font-extrabold ${unlocked ? 'text-amber-300' : 'text-rose-300'} whitespace-nowrap ml-1">${actionLabel}</span>
      </div>
    `;
    container.appendChild(btn);
  });
}

function setStatsTab(tab) {
  playSound('click');
  currentStatsTab = tab;
  renderStatsAndWrongNote();
}

function renderStatsAndWrongNote() {
  const wrongList = player.wrongQuestions || [];
  const statsMap  = player.questionStats || {};

  let totalC = 0;
  let totalW = 0;
  Object.values(statsMap).forEach(st => {
    totalC += (st.correct || 0);
    totalW += (st.wrong || 0);
  });
  const totalAttempts = totalC + totalW;
  const overallRate = totalAttempts > 0 ? Math.round((totalC / totalAttempts) * 100) : null;

  const headerBadge = document.getElementById('stats-header-badge');
  const landStatsBadge = document.getElementById('land-badge-stats');
  if (wrongList.length > 0) {
    headerBadge.textContent = `🔥 要復習: ${wrongList.length}問`;
    headerBadge.className = "bg-rose-600 text-white text-[11px] font-extrabold px-2.5 py-0.5 rounded-full animate-pulse";
    if (landStatsBadge) {
      landStatsBadge.textContent = `${wrongList.length}問`;
      landStatsBadge.className = "bg-rose-600 text-white text-[10px] px-1.5 py-0.5 rounded-full";
    }
  } else {
    headerBadge.textContent = `✨ 要復習: 0問`;
    headerBadge.className = "bg-emerald-600 text-white text-[11px] font-extrabold px-2.5 py-0.5 rounded-full";
    if (landStatsBadge) {
      landStatsBadge.textContent = `0`;
      landStatsBadge.className = "bg-emerald-600 text-white text-[10px] px-1.5 py-0.5 rounded-full";
    }
  }

  document.getElementById('stats-overall-rate-badge').textContent = overallRate !== null
    ? `全体の正答率: ${overallRate}% (${totalC}/${totalAttempts}問)`
    : `全体の正答率: --%`;

  document.getElementById('wrong-tab-count').textContent = wrongList.length;

  const quickBtn = document.getElementById('btn-quick-review-battle');
  if (quickBtn) {
    quickBtn.disabled = wrongList.length === 0;
  }

  const tabWrongEl = document.getElementById('stats-tab-wrong');
  const tabAccEl   = document.getElementById('stats-tab-accuracy');
  const panelWrong = document.getElementById('stats-panel-wrong');
  const panelAcc   = document.getElementById('stats-panel-accuracy');

  if (currentStatsTab === 'wrong') {
    tabWrongEl.className = "px-3 py-1.5 rounded-lg text-xs font-extrabold bg-purple-400 text-slate-950 shadow";
    tabAccEl.className   = "px-3 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:text-white";
    panelWrong.classList.remove('hidden');
    panelAcc.classList.add('hidden');
  } else {
    tabWrongEl.className = "px-3 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:text-white";
    tabAccEl.className   = "px-3 py-1.5 rounded-lg text-xs font-extrabold bg-purple-400 text-slate-950 shadow";
    panelWrong.classList.add('hidden');
    panelAcc.classList.remove('hidden');
  }

  const wrongContainer = document.getElementById('wrong-note-list');
  wrongContainer.innerHTML = "";
  if (wrongList.length === 0) {
    wrongContainer.innerHTML = `
      <div class="bg-slate-800/60 border border-slate-700 rounded-xl p-4 text-center text-xs text-slate-400">
        🎉 いま ストックされている「まちがえた問題」は ありません！<br>
        バトルで まちがえた問題が 出ると、ここに自動で メモされるよ。
      </div>
    `;
  } else {
    wrongList.forEach(item => {
      const st = statsMap[item.id] || { correct: 0, wrong: item.wrongCount || 1 };
      const att = (st.correct || 0) + (st.wrong || 0);
      const rate = att > 0 ? Math.round(((st.correct || 0) / att) * 100) : 0;
      const correctAns = item.choices[item.answer];

      const card = document.createElement('div');
      card.className = "bg-slate-800 border border-rose-500/40 rounded-xl p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2";
      card.innerHTML = `
        <div class="space-y-1 flex-1">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="bg-indigo-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded">${item.genre}</span>
            <span class="text-amber-400 text-[10px] font-extrabold">${"★".repeat(item.difficulty || 1)}</span>
            <span class="text-rose-300 text-[10px] font-bold">正答率: ${rate}% (${st.correct || 0}勝 ${st.wrong || 0}敗)</span>
          </div>
          <div class="font-extrabold text-xs sm:text-sm text-white">${item.question}</div>
          <div class="text-[11px] text-emerald-300 font-bold">
            ⭕ こたえ: ${correctAns}
            ${item.explanation ? `<span class="text-slate-400 font-normal ml-1">（${item.explanation}）</span>` : ""}
          </div>
        </div>
        <button onclick="removeWrongQuestionById('${item.id}')" class="btn-game self-end sm:self-center bg-slate-700 hover:bg-emerald-600 text-slate-200 hover:text-white text-[11px] font-extrabold px-2.5 py-1.5 rounded-lg whitespace-nowrap">
          ✓ おぼえた！
        </button>
      `;
      wrongContainer.appendChild(card);
    });
  }

  const accContainer = document.getElementById('accuracy-table-list');
  accContainer.innerHTML = "";
  const genreFilter = (document.getElementById('stats-genre-filter') || {}).value || "ぜんぶ";
  const sortMode    = (document.getElementById('stats-sort-select') || {}).value || "low_rate";

  const allEntriesMap = new Map();

  QUESTION_DATA.forEach(q => {
    const st = statsMap[q.id] || { correct: 0, wrong: 0 };
    allEntriesMap.set(q.id, {
      id: q.id,
      genre: q.genre,
      difficulty: q.difficulty || 1,
      question: q.question,
      answerText: q.choices[q.answer],
      correct: st.correct || 0,
      wrong: st.wrong || 0
    });
  });

  Object.entries(statsMap).forEach(([qId, st]) => {
    if (!allEntriesMap.has(qId)) {
      allEntriesMap.set(qId, {
        id: qId,
        genre: st.genre || "さんすう",
        difficulty: st.difficulty || 1,
        question: st.question || qId,
        answerText: st.answerText || "",
        correct: st.correct || 0,
        wrong: st.wrong || 0
      });
    }
  });

  let entries = Array.from(allEntriesMap.values()).filter(e => {
    if (genreFilter !== "ぜんぶ" && e.genre !== genreFilter) return false;
    return true;
  });

  entries.forEach(e => {
    e.attempts = e.correct + e.wrong;
    e.rate = e.attempts > 0 ? Math.round((e.correct / e.attempts) * 100) : -1;
  });

  entries.sort((a, b) => {
    if (sortMode === 'low_rate') {
      if (a.attempts === 0 && b.attempts === 0) return 0;
      if (a.attempts === 0) return 1;
      if (b.attempts === 0) return -1;
      if (a.rate !== b.rate) return a.rate - b.rate;
      return b.wrong - a.wrong;
    } else if (sortMode === 'high_rate') {
      if (a.rate !== b.rate) return b.rate - a.rate;
      return b.correct - a.correct;
    } else {
      return b.attempts - a.attempts;
    }
  });

  if (entries.length === 0) {
    accContainer.innerHTML = `<div class="text-xs text-slate-400 py-4 text-center">データがありません</div>`;
    return;
  }

  entries.forEach(e => {
    const row = document.createElement('div');
    row.className = "bg-slate-800 border border-slate-700 rounded-xl p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2";

    let rateBadge = `<span class="text-[11px] text-slate-500 font-bold">未出題</span>`;
    let barColor = "bg-slate-600";
    if (e.attempts > 0) {
      if (e.rate >= 80) barColor = "bg-emerald-400";
      else if (e.rate >= 50) barColor = "bg-amber-400";
      else barColor = "bg-rose-500";
      rateBadge = `<span class="text-xs font-extrabold ${e.rate < 50 ? 'text-rose-400' : (e.rate >= 80 ? 'text-emerald-300' : 'text-amber-300')}">${e.rate}%</span> <span class="text-[10px] text-slate-400">(${e.correct}/${e.attempts}回)</span>`;
    }

    row.innerHTML = `
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-1.5 text-[10px] mb-0.5">
          <span class="bg-slate-700 text-slate-200 font-bold px-1.5 py-0.5 rounded">${e.genre}</span>
          <span class="text-amber-400 font-bold">${"★".repeat(e.difficulty)}</span>
          <span class="text-slate-400 truncate">こたえ: ${e.answerText}</span>
        </div>
        <div class="text-xs font-bold text-white truncate" title="${e.question}">${e.question}</div>
      </div>
      <div class="flex items-center gap-2 sm:w-44 justify-end">
        <div class="w-20 h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-700">
          <div class="h-full ${barColor}" style="width: ${e.attempts > 0 ? e.rate : 0}%;"></div>
        </div>
        <div class="text-right whitespace-nowrap">${rateBadge}</div>
      </div>
    `;
    accContainer.appendChild(row);
  });
}

function setShopTab(tab) {
  playSound('click');
  currentShopTab = tab;
  renderShop();
}

function setInvTab(tab) {
  playSound('click');
  currentInvTab = tab;
  renderInventory();
}

function renderShop() {
  const tabs = ['weapon', 'armor', 'tool', 'treasure'];
  tabs.forEach(t => {
    const el = document.getElementById(`shop-tab-${t}`);
    if (t === currentShopTab) {
      el.className = "flex-1 py-1 rounded-lg text-xs font-extrabold bg-amber-400 text-slate-950 shadow";
    } else {
      el.className = "flex-1 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white";
    }
  });

  const shopContainer = document.getElementById('shop-list');
  shopContainer.innerHTML = "";

  const totalTreasures = ITEM_DATA.filter(i => i.category === 'treasure').length;
  const items = ITEM_DATA.filter(i => i.category === currentShopTab && i.cost > 0);
  if (items.length === 0) {
    shopContainer.innerHTML = `
      <div class="text-xs text-slate-300 py-4 px-2 text-center leading-relaxed">
        👑 全${totalTreasures}種類のおたからは、すべて<strong class="text-amber-300">「モンスターやボスの撃破ドロップ」</strong>で手に入るよ！<br>
        ★★2(ふつう)・★★★3(むずかしい)限定のレア敵も探してみよう！
      </div>`;
    return;
  }

  items.forEach(item => {
    const isTool = item.category === 'tool';
    const owned = !isTool && player.ownedItems.includes(item.id);
    const toolCount = isTool ? (player.consumables[item.id] || 0) : 0;
    const isLockedByBoss = Boolean(item.unlockBossId && !(player.defeatedBosses || []).includes(item.unlockBossId));
    const canAfford = player.gold >= item.cost;

    let exBadge = "";
    if (item.minDifficulty === 3) {
      exBadge = `<span class="bg-fuchsia-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full ml-1">⚡高難度EX限定</span>`;
    } else if (item.minDifficulty === 2) {
      exBadge = `<span class="bg-orange-500 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full ml-1">🔥中難度EX限定</span>`;
    }

    const row = document.createElement('div');
    if (isLockedByBoss) {
      const reqBoss = BOSS_DATA.find(b => b.id === item.unlockBossId);
      const reqName = reqBoss ? reqBoss.name : "限定EXボス";
      row.className = "bg-slate-900/70 border border-slate-700/80 rounded-xl p-2 flex items-center justify-between gap-2 opacity-80";
      row.innerHTML = `
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-2xl opacity-50">🔒</span>
          <div class="min-w-0">
            <div class="font-bold text-xs sm:text-sm text-slate-300 flex items-center flex-wrap">
              <span>${item.name}</span>${exBadge}
            </div>
            <div class="text-[10px] text-rose-300 font-bold">解放条件：${reqName} を倒す</div>
          </div>
        </div>
        <span class="bg-slate-800 text-slate-400 text-[10px] font-extrabold px-2.5 py-1.5 rounded-xl whitespace-nowrap border border-slate-700">
          🔒 未解放
        </span>
      `;
    } else {
      row.className = item.minDifficulty
        ? "bg-gradient-to-r from-slate-800 via-indigo-950/80 to-slate-800 border-2 border-amber-400/60 rounded-xl p-2 flex items-center justify-between gap-2"
        : "bg-slate-800 border border-slate-700 rounded-xl p-2 flex items-center justify-between gap-2";
      row.innerHTML = `
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-2xl">${item.icon}</span>
          <div class="min-w-0">
            <div class="font-bold text-xs sm:text-sm text-white flex items-center flex-wrap">
              <span>${item.name}</span>
              ${exBadge}
              ${isTool ? `<span class="text-xs text-cyan-300 ml-1">(所持:${toolCount})</span>` : ''}
            </div>
            <div class="text-[11px] text-amber-300 font-bold">${item.desc}</div>
          </div>
        </div>
        ${owned 
          ? `<span class="bg-slate-700 text-emerald-400 text-xs font-extrabold px-2.5 py-1 rounded-lg whitespace-nowrap">もってるよ</span>`
          : `<button onclick="buyShopItem('${item.id}')" ${!canAfford ? 'disabled' : ''} class="btn-game bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs px-3 py-1.5 rounded-xl whitespace-nowrap">
               🪙 ${item.cost} G
             </button>`
        }
      `;
    }
    shopContainer.appendChild(row);
  });
}

function buyShopItem(itemId) {
  const item = ITEM_DATA.find(i => i.id === itemId);
  if (!item) return;
  if (item.unlockBossId && !(player.defeatedBosses || []).includes(item.unlockBossId)) {
    showToast("🔒 先に 難易度限定EXボスを 倒して解放しよう！");
    return;
  }
  if (player.gold < item.cost) {
    showToast("🪙 ゴールドが たりないよ！");
    return;
  }

  player.gold -= item.cost;
  if (item.category === 'tool') {
    player.consumables[item.id] = (player.consumables[item.id] || 0) + 1;
    showToast(`🎒 「${item.name}」を 買ったよ！（バトル中に使えるよ）`);
  } else {
    if (player.ownedItems.includes(itemId)) return;
    player.ownedItems.push(itemId);
    if (item.heartBonus) {
      player.hp = Math.min(getPlayerMaxHp(), player.hp + item.heartBonus);
    }
    showToast(`🎉 「${item.name}」を ゲット！ パワーアップしたよ！`);
  }

  saveToLocal();
  playSound('buy');
  updateAllUI();
}

// ★全112種おたから図鑑対応のインベントリ描画
function renderInventory() {
  const tabs = ['weapon', 'armor', 'tool', 'treasure'];
  tabs.forEach(t => {
    const el = document.getElementById(`inv-tab-${t}`);
    if (t === currentInvTab) {
      el.className = "flex-1 py-1 rounded-lg text-xs font-extrabold bg-cyan-400 text-slate-950 shadow";
    } else {
      el.className = "flex-1 py-1 rounded-lg text-xs font-bold text-slate-400 hover:text-white";
    }
  });

  const tBonus = getTreasureCollectionBonus();
  const allTreasures = ITEM_DATA.filter(i => i.category === 'treasure');
  const totalTreasures = allTreasures.length;
  document.getElementById('treasure-count-badge').textContent = `👑おたから: ${tBonus.count}/${totalTreasures}`;

  const bonusPanel = document.getElementById('treasure-bonus-panel');
  const bonusDesc  = document.getElementById('treasure-bonus-desc');
  if (currentInvTab === 'treasure') {
    bonusPanel.classList.remove('hidden');
    const goldPct = Math.round((tBonus.goldRate - 1) * 100);
    const expPct  = Math.round((tBonus.expRate - 1) * 100);
    bonusDesc.innerHTML = `
      ・5個集めるごとに <strong>こうげき+10 ＆ ゴールド・EXP+3% UP！</strong><br>
      ・現在のコレクション合計ボーナス：<strong class="text-amber-300">こうげき +${tBonus.atkBonus} ／ ハート +${tBonus.hpBonus / 2}個 ／ G+${goldPct}% ／ EXP+${expPct}%</strong>
    `;
  } else {
    bonusPanel.classList.add('hidden');
  }

  const invContainer = document.getElementById('inventory-list');
  invContainer.innerHTML = "";

  if (currentInvTab === 'tool') {
    const tools = ITEM_DATA.filter(i => i.category === 'tool');
    let anyTool = false;
    tools.forEach(t => {
      const cnt = player.consumables[t.id] || 0;
      if (cnt > 0) {
        anyTool = true;
        const badge = document.createElement('div');
        badge.className = "bg-slate-800 border border-slate-600 text-slate-100 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5";
        badge.title = t.desc;
        badge.innerHTML = `<span>${t.icon} ${t.name}</span><span class="bg-cyan-500 text-slate-950 font-extrabold px-1.5 py-0.5 rounded-md">×${cnt}</span>`;
        invContainer.appendChild(badge);
      }
    });
    if (!anyTool) {
      invContainer.innerHTML = `<span class="text-xs text-slate-500 py-3">どうぐを もっていないよ。ショップで買えるよ！</span>`;
    }
    return;
  }

  // ★おたからタブでは、全112種の図鑑スロット（入手済み＋未入手ヒント付きシルエット）を表示
  if (currentInvTab === 'treasure') {
    allTreasures.forEach((item, idx) => {
      const isOwned = player.ownedItems.includes(item.id);
      const badge = document.createElement('div');

      let diffTag = "";
      if (item.minDifficulty === 3) {
        diffTag = `<span class="bg-fuchsia-600 text-white text-[8px] font-extrabold px-1 py-0.5 rounded ml-1">⚡高難度</span>`;
      } else if (item.minDifficulty === 2) {
        diffTag = `<span class="bg-orange-500 text-white text-[8px] font-extrabold px-1 py-0.5 rounded ml-1">🔥中難度</span>`;
      }

      if (isOwned) {
        const borderClass = item.minDifficulty === 3
          ? "border-fuchsia-400 bg-gradient-to-r from-slate-800 to-fuchsia-950/60"
          : (item.minDifficulty === 2 ? "border-orange-400 bg-gradient-to-r from-slate-800 to-orange-950/50" : "border-amber-400/70 bg-slate-800");
        badge.className = `${borderClass} border-2 text-white text-[11px] font-extrabold px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 shadow`;
        badge.title = item.desc;
        badge.innerHTML = `<span class="text-base">${item.icon}</span><div><div class="leading-tight flex items-center flex-wrap">${item.name}${diffTag}</div><div class="text-[9px] text-amber-300 font-bold">${item.desc}</div></div>`;
      } else {
        const dropMonster = MONSTER_DATA.find(m => m.dropTreasureId === item.id);
        const dropBoss = BOSS_DATA.find(b => b.rewardTreasureId === item.id);
        const diffPrefix = item.minDifficulty === 3 ? "【★★★3限定】" : (item.minDifficulty === 2 ? "【★★2〜限定】" : "");
        const hintText = dropMonster
          ? `${diffPrefix}Lv.${dropMonster.minLv}〜「${dropMonster.name}」がドロップ`
          : (dropBoss ? `${diffPrefix}Lv.${dropBoss.unlockLv}解放「${dropBoss.name}」の撃破報酬` : "復習ボスの撃破報酬");
        badge.className = "bg-slate-900/70 border border-slate-700/80 text-slate-500 text-[11px] font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-1.5";
        badge.title = `未発見（ヒント：${hintText}）`;
        badge.innerHTML = `<span class="text-base opacity-40">❓</span><div><div class="leading-tight flex items-center flex-wrap">No.${String(idx + 1).padStart(3, '0')} ？？？${diffTag}</div><div class="text-[9px] text-slate-500">${hintText}</div></div>`;
      }
      invContainer.appendChild(badge);
    });
    return;
  }

  const ownedInCat = ITEM_DATA.filter(i => i.category === currentInvTab && player.ownedItems.includes(i.id));
  if (ownedInCat.length === 0) {
    invContainer.innerHTML = `<span class="text-xs text-slate-500 py-3">まだ このカテゴリの アイテムを もっていないよ！</span>`;
    return;
  }

  ownedInCat.forEach(item => {
    const badge = document.createElement('div');
    badge.className = "bg-slate-800 border border-slate-600 text-slate-100 text-xs font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-1.5";
    badge.title = item.desc;
    badge.innerHTML = `<span>${item.icon}</span><span>${item.name}</span><span class="text-[10px] text-amber-300 ml-1">(${item.desc})</span>`;
    invContainer.appendChild(badge);
  });
}