/* =========================================================================
 * 【エリア1-plus】 さんすう(⑤視覚系知育つき) ＆ こくご(⑥ことばパズルつき) 自動生成エンジン
 * - 時計・お金・マイクラ風3DブロックをSVGデータURIとして動的描画（完全オフライン対応）
 * - 式や単語ごとに固有IDを付与するため、正答率やまちがいノートにも完全連動します！
 * ========================================================================= */
const KUKU_READING = {
  "1x1": "いんいち が いち", "1x2": "いんに が に", "1x3": "いんさん が さん", "1x4": "いんし が し", "1x5": "いんご が ご", "1x6": "いんろく が ろく", "1x7": "いんしち が しち", "1x8": "いんはち が はち", "1x9": "いんく が く",
  "2x1": "にいち が に", "2x2": "ににん が し", "2x3": "にさん が ろく", "2x4": "にし が はち", "2x5": "にご じゅう", "2x6": "にろく じゅうに", "2x7": "にしち じゅうし", "2x8": "にはち じゅうろく", "2x9": "にく じゅうはち",
  "3x1": "さんいち が さん", "3x2": "さんに が ろく", "3x3": "さざん が く", "3x4": "さんし じゅうに", "3x5": "さんご じゅうご", "3x6": "さぶろく じゅうはち", "3x7": "さんしち にじゅういち", "3x8": "さんぱ にじゅうし", "3x9": "さんく にじゅうしち",
  "4x1": "しいち が し", "4x2": "しに が はち", "4x3": "しさん じゅうに", "4x4": "しし じゅうろく", "4x5": "しご にじゅう", "4x6": "しろく にじゅうし", "4x7": "しちし にじゅうはち", "4x8": "しは さんじゅうに", "4x9": "しく さんじゅうろく",
  "5x1": "ごいち が ご", "5x2": "ごに じゅう", "5x3": "ごさん じゅうご", "5x4": "ごし にじゅう", "5x5": "ごご にじゅうご", "5x6": "ごろく さんじゅう", "5x7": "ごしち さんじゅうご", "5x8": "ごは しじゅう", "5x9": "ごっく しじゅうご",
  "6x1": "ろくいち が ろく", "6x2": "ろくに じゅうに", "6x3": "ろくさん じゅうはち", "6x4": "ろくし にじゅうし", "6x5": "ろくご さんじゅう", "6x6": "ろくろく さんじゅうろく", "6x7": "ろくしち しじゅうに", "6x8": "ろくは しじゅうはち", "6x9": "ろっく ごじゅうし",
  "7x1": "しちいち が しち", "7x2": "しちに じゅうし", "7x3": "しちさん にじゅういち", "7x4": "しちし にじゅうはち", "7x5": "しちご さんじゅうご", "7x6": "しちろく しじゅうに", "7x7": "しちしち しちじゅうく", "7x8": "しちは ごじゅうろく", "7x9": "しちく ろくじゅうさん",
  "8x1": "はちいち が はち", "8x2": "はちに じゅうろく", "8x3": "はちさん にじゅうし", "8x4": "はちし さんじゅうに", "8x5": "はちご しじゅう", "8x6": "はちろく しじゅうはち", "8x7": "はちしち ごじゅうろく", "8x8": "はっぱ ろくじゅうし", "8x9": "はっく しちじゅうに",
  "9x1": "くいち が く", "9x2": "くに じゅうはち", "9x3": "くさん にじゅうしち", "9x4": "くし さんじゅうろく", "9x5": "くご しじゅうご", "9x6": "くろく ごじゅうし", "9x7": "くしち ろくじゅうさん", "9x8": "くは しちじゅうに", "9x9": "くく はちじゅういち"
};

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function svgToDataUrl(svgString) {
  return "data:image/svg+xml;utf8," + encodeURIComponent(svgString.trim());
}

function makeMathChoices(correctNum, unit = "", customOffsets = [-3, -2, -1, 1, 2, 3, 4, -4, 5]) {
  const choiceSet = new Set([correctNum]);
  const shuffledOffsets = shuffleArray([...customOffsets]);
  for (const off of shuffledOffsets) {
    if (choiceSet.size >= 4) break;
    const cand = correctNum + off;
    if (cand >= 0 && cand !== correctNum) {
      choiceSet.add(cand);
    }
  }
  let fallback = 1;
  while (choiceSet.size < 4) {
    if (!choiceSet.has(correctNum + fallback)) choiceSet.add(correctNum + fallback);
    fallback++;
  }
  const arr = Array.from(choiceSet);
  return {
    choices: arr.map(n => `${n}${unit}`),
    answer: 0
  };
}

/* -------------------------------------------------------------------------
 * ⑤-1. アナログ時計のSVG自動生成 ＆ 時計問題
 * ------------------------------------------------------------------------- */
function createClockSVG(hour, minute) {
  const cx = 70, cy = 70, r = 58;
  let numbersSvg = "";
  for (let i = 1; i <= 12; i++) {
    const angle = (i * 30 - 90) * (Math.PI / 180);
    const nx = cx + (r - 13) * Math.cos(angle);
    const ny = cy + (r - 13) * Math.sin(angle) + 4;
    numbersSvg += `<text x="${nx}" y="${ny}" font-size="12" font-family="sans-serif" font-weight="bold" fill="#1e293b" text-anchor="middle">${i}</text>`;
  }
  let ticksSvg = "";
  for (let i = 0; i < 60; i++) {
    const angle = (i * 6 - 90) * (Math.PI / 180);
    const isHour = i % 5 === 0;
    const r1 = isHour ? r - 5 : r - 3;
    const x1 = cx + r1 * Math.cos(angle);
    const y1 = cy + r1 * Math.sin(angle);
    const x2 = cx + r * Math.cos(angle);
    const y2 = cy + r * Math.sin(angle);
    ticksSvg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${isHour ? '#334155' : '#94a3b8'}" stroke-width="${isHour ? 2 : 1}"/>`;
  }
  const minAngle = (minute * 6 - 90) * (Math.PI / 180);
  const hourAngle = (((hour % 12) + minute / 60) * 30 - 90) * (Math.PI / 180);
  const hx = cx + 30 * Math.cos(hourAngle);
  const hy = cy + 30 * Math.sin(hourAngle);
  const mx = cx + 44 * Math.cos(minAngle);
  const my = cy + 44 * Math.sin(minAngle);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140" width="140" height="140">
    <rect width="140" height="140" rx="20" fill="#0f172a"/>
    <circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="#f59e0b"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffffff"/>
    ${ticksSvg}
    ${numbersSvg}
    <line x1="${cx}" y1="${cy}" x2="${mx}" y2="${my}" stroke="#2563eb" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="${cx}" y1="${cy}" x2="${hx}" y2="${hy}" stroke="#e11d48" stroke-width="5" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="4.5" fill="#1e293b"/>
  </svg>`;
  return svgToDataUrl(svg);
}

function formatClockTime(h, m) {
  const normH = ((h - 1 + 12) % 12) + 1;
  return m === 0 ? `${normH}じ` : `${normH}じ${m}ふん`;
}

function generateClockQuestion(difficulty) {
  if (difficulty === 1) {
    const h = randInt(1, 12);
    const m = Math.random() < 0.7 ? 0 : 30;
    const img = createClockSVG(h, m);
    const correctStr = formatClockTime(h, m);
    const wrongSet = new Set();
    [1, -1, 2, -2, 6].forEach(dh => {
      wrongSet.add(formatClockTime(h + dh, m));
    });
    wrongSet.add(formatClockTime(h, m === 0 ? 30 : 0));
    wrongSet.delete(correctStr);
    const choices = [correctStr, ...shuffleArray(Array.from(wrongSet)).slice(0, 3)];
    return {
      id: `math_clock_d1_${h}_${m}`, genre: "さんすう", difficulty: 1, image: img,
      question: "🕒 とけいの はりは「なんじ」を さしているかな？",
      choices: choices, answer: 0,
      explanation: m === 0
        ? `みじかい赤い針が「${h}」、ながい青い針が「12」だから「${correctStr}」だよ！`
        : `ながい青い針が「6」のときは「30ぷん（はん）」！ こたえは「${correctStr}」だよ！`
    };
  }

  if (difficulty === 2) {
    const h = randInt(1, 12);
    const mins = [5, 10, 15, 20, 25, 35, 40, 45, 50, 55];
    const m = mins[randInt(0, mins.length - 1)];
    const img = createClockSVG(h, m);
    const correctStr = formatClockTime(h, m);
    const numOnClock = m / 5;
    const wrongSet = new Set();
    wrongSet.add(formatClockTime(h, numOnClock)); // 長針の数字をそのまま読んでしまうひっかけ
    wrongSet.add(formatClockTime(h, ((m + 5) % 60) || 10));
    wrongSet.add(formatClockTime(h, ((m + 55) % 60) || 50));
    wrongSet.add(formatClockTime(h + 1, m));
    wrongSet.delete(correctStr);
    const choices = [correctStr, ...shuffleArray(Array.from(wrongSet)).slice(0, 3)];
    return {
      id: `math_clock_d2_${h}_${m}`, genre: "さんすう", difficulty: 2, image: img,
      question: "🕒 いま「なんじ なんぷん」かな？",
      choices: choices, answer: 0,
      explanation: `ながい青い針が「${numOnClock}」をさしているね。5とびで数えて（5×${numOnClock}＝${m}）「${correctStr}」だよ！`
    };
  }

  // ★3: 経過時間の問題（〇分後はなんじ？）
  const h = randInt(1, 11);
  const startMins = [0, 10, 15, 20, 30, 40, 45];
  const m = startMins[randInt(0, startMins.length - 1)];
  const deltaList = [20, 30, 40, 45, 50];
  const delta = deltaList[randInt(0, deltaList.length - 1)];
  const img = createClockSVG(h, m);

  const totalMin = h * 60 + m + delta;
  const ansH = Math.floor(totalMin / 60);
  const ansM = totalMin % 60;
  const correctStr = formatClockTime(ansH, ansM);
  const startStr = formatClockTime(h, m);

  const wrongSet = new Set([
    formatClockTime(ansH, (ansM + 10) % 60),
    formatClockTime(ansH + 1, ansM),
    formatClockTime(ansH - 1, ansM),
    formatClockTime(h, (m + delta) % 60)
  ]);
  wrongSet.delete(correctStr);
  const choices = [correctStr, ...shuffleArray(Array.from(wrongSet)).slice(0, 3)];
  return {
    id: `math_clock_d3_${h}_${m}_plus${delta}`, genre: "さんすう", difficulty: 3, image: img,
    question: `🕒 この時計の時刻（${startStr}）から「${delta}ぷん後」は なんじなんぷん？`,
    choices: choices, answer: 0,
    explanation: `${startStr} から ながい針を ${delta}ぷん すすめると「${correctStr}」になるよ！`
  };
}

/* -------------------------------------------------------------------------
 * ⑤-2. お金（硬貨）のSVG自動生成 ＆ お買い物さんすう問題
 * ------------------------------------------------------------------------- */
function createCoinsSVG(coinsArray) {
  const cols = Math.min(coinsArray.length, 4);
  const rows = Math.ceil(coinsArray.length / 4);
  const w = Math.max(160, cols * 54 + 20);
  const h = rows * 54 + 16;

  const styles = {
    500: { fill: "#fde047", stroke: "#ca8a04", text: "#713f12", r: 22 },
    100: { fill: "#e2e8f0", stroke: "#64748b", text: "#0f172a", r: 20 },
    50:  { fill: "#cbd5e1", stroke: "#475569", text: "#0f172a", r: 18, hole: true },
    10:  { fill: "#d97706", stroke: "#78350f", text: "#ffffff", r: 20 },
    5:   { fill: "#facc15", stroke: "#a16207", text: "#422006", r: 18, hole: true },
    1:   { fill: "#f1f5f9", stroke: "#94a3b8", text: "#334155", r: 16 }
  };

  let itemsSvg = "";
  coinsArray.forEach((val, idx) => {
    const c = idx % 4;
    const r = Math.floor(idx / 4);
    const cx = 36 + c * 52;
    const cy = 34 + r * 52;
    const st = styles[val] || styles[10];
    itemsSvg += `<circle cx="${cx}" cy="${cy}" r="${st.r}" fill="${st.fill}" stroke="${st.stroke}" stroke-width="2.5"/>`;
    if (st.hole) {
      itemsSvg += `<circle cx="${cx}" cy="${cy - 8}" r="3" fill="#0f172a" stroke="${st.stroke}" stroke-width="1"/>`;
      itemsSvg += `<text x="${cx}" y="${cy + 9}" font-size="11" font-family="sans-serif" font-weight="bold" fill="${st.text}" text-anchor="middle">${val}円</text>`;
    } else {
      itemsSvg += `<text x="${cx}" y="${cy + 4}" font-size="11" font-family="sans-serif" font-weight="bold" fill="${st.text}" text-anchor="middle">${val}円</text>`;
    }
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <rect width="${w}" height="${h}" rx="16" fill="#0f172a"/>
    ${itemsSvg}
  </svg>`;
  return svgToDataUrl(svg);
}

function generateMoneyQuestion(difficulty) {
  if (difficulty === 1) {
    const useTens = Math.random() < 0.55;
    let coins = [];
    if (useTens) {
      const tens = randInt(1, 4);
      const ones = randInt(0, 3);
      for (let i = 0; i < tens; i++) coins.push(10);
      for (let i = 0; i < ones; i++) coins.push(1);
    } else {
      const fives = 1;
      const ones = randInt(1, 4);
      coins.push(5);
      for (let i = 0; i < ones; i++) coins.push(1);
    }
    const total = coins.reduce((a, b) => a + b, 0);
    const img = createCoinsSVG(coins);
    const mc = makeMathChoices(total, "えん", [-10, 10, -2, -1, 1, 2, 5, -5]);
    return {
      id: `math_money_d1_${coins.join('_')}`, genre: "さんすう", difficulty: 1, image: img,
      question: "🪙 おかねは ぜんぶで「なんえん」あるかな？",
      choices: mc.choices, answer: mc.answer,
      explanation: `${coins.map(c => c + "円").join("＋")} で、ぜんぶで ${total}えん だよ！`
    };
  }

  if (difficulty === 2) {
    const hundreds = randInt(1, 2);
    const fifty = Math.random() < 0.5 ? 1 : 0;
    const tens = randInt(1, 3);
    const five = Math.random() < 0.5 ? 1 : 0;
    let coins = [];
    for (let i = 0; i < hundreds; i++) coins.push(100);
    if (fifty) coins.push(50);
    for (let i = 0; i < tens; i++) coins.push(10);
    if (five) coins.push(5);

    const total = coins.reduce((a, b) => a + b, 0);
    const img = createCoinsSVG(coins);
    const mc = makeMathChoices(total, "円", [-50, 50, -10, 10, -20, 20, -5, 5]);
    return {
      id: `math_money_d2_${coins.join('_')}`, genre: "さんすう", difficulty: 2, image: img,
      question: "🪙 おかねは ぜんぶで「なん円」あるかな？",
      choices: mc.choices, answer: mc.answer,
      explanation: `大きいお金から順番にたすと、${total}円 になるよ！`
    };
  }

  // ★3: おつり計算（お買い物算数）
  const paidList = [100, 200, 500];
  const paid = paidList[randInt(0, paidList.length - 1)];
  let price = 0;
  let paidCoins = [];
  if (paid === 100) {
    paidCoins = [100];
    price = randInt(3, 8) * 10;
  } else if (paid === 200) {
    paidCoins = [100, 100];
    price = randInt(11, 18) * 10;
  } else {
    paidCoins = [500];
    price = randInt(12, 42) * 10;
  }
  const change = paid - price;
  const img = createCoinsSVG(paidCoins);
  const mc = makeMathChoices(change, "円", [-20, -10, 10, 20, -30, 30, 50, -50]);
  return {
    id: `math_money_d3_paid${paid}_price${price}`, genre: "さんすう", difficulty: 3, image: img,
    question: `🛒 ${price}円の アイテムを 買うために、図のお金（${paid}円）を 出しました。おつりは なん円？`,
    choices: mc.choices, answer: mc.answer,
    explanation: `ひき算「${paid} - ${price} ＝ ${change}」！ おつりは ${change}円 だよ！`
  };
}

/* -------------------------------------------------------------------------
 * ⑤-3. マイクラ風 立体ブロック数えのSVG自動生成 ＆ 空間認識問題
 * ------------------------------------------------------------------------- */
const BLOCK_PATTERNS = {
  1: [
    { id: "b1_1", grid: [[1, 1], [1, 0]], desc: "手前に3こ 並んでいるね！" },
    { id: "b1_2", grid: [[2, 1], [0, 0]], desc: "左に2段と、右に1段で 3こ あるよ！" },
    { id: "b1_3", grid: [[1, 1], [1, 1]], desc: "2×2で 平らに4こ 並んでいるね！" },
    { id: "b1_4", grid: [[2, 1], [1, 1]], desc: "1段目に4こ、2段目に1こで ぜんぶで5こ！" }
  ],
  2: [
    { id: "b2_1", grid: [[2, 1], [1, 0]], desc: "奥の2段の下に かくれているブロックも数えて 4こ！" },
    { id: "b2_2", grid: [[2, 2], [1, 1]], desc: "奥の列に4こ（2+2）、手前に2こ（1+1）で 6こ だよ！" },
    { id: "b2_3", grid: [[3, 1], [1, 1]], desc: "左奥の3段タワーと まわりの3こで ぜんぶで6こ！" },
    { id: "b2_4", grid: [[2, 2], [2, 1]], desc: "2段の柱が3つ（6こ）と 1段が1つで 7こ だよ！" }
  ],
  3: [
    { id: "b3_1", grid: [[3, 2, 1], [2, 1, 0], [1, 0, 0]], desc: "階段ピラミッド！ 奥の下にかくれたブロックも合わせて 10こ！" },
    { id: "b3_2", grid: [[2, 2, 2], [1, 1, 1]], desc: "奥の列に6こ（2×3）、手前の列に3こで 9こ だよ！" },
    { id: "b3_3", grid: [[3, 2], [2, 1]], desc: "3+2+2+1＝8こ！ 見えない土台のブロックも忘れないでね！" },
    { id: "b3_4", grid: [[3, 3], [2, 1]], desc: "奥に3段が2つ（6こ）、手前に2段と1段（3こ）で 9こ だよ！" }
  ]
};

function createBlocksSVG(grid) {
  const w = 170, h = 140;
  const dx = 22, dy = 11, dz = 18;
  const originX = 85;
  const originY = 50;

  let cubesSvg = "";
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const height = grid[r][c];
      for (let z = 0; z < height; z++) {
        const x = originX + (c - r) * dx;
        const y = originY + (c + r) * dy - z * dz;
        // マイクラ草ブロック風（上が緑、側面が茶色の土）
        const topPts = `${x},${y} ${x + dx},${y + dy} ${x},${y + 2 * dy} ${x - dx},${y + dy}`;
        const leftPts = `${x - dx},${y + dy} ${x},${y + 2 * dy} ${x},${y + 2 * dy + dz} ${x - dx},${y + dy + dz}`;
        const rightPts = `${x},${y + 2 * dy} ${x + dx},${y + dy} ${x + dx},${y + dy + dz} ${x},${y + 2 * dy + dz}`;

        cubesSvg += `
          <polygon points="${topPts}" fill="#4ade80" stroke="#14532d" stroke-width="1.5" stroke-linejoin="round"/>
          <polygon points="${leftPts}" fill="#a16207" stroke="#451a03" stroke-width="1.5" stroke-linejoin="round"/>
          <polygon points="${rightPts}" fill="#78350f" stroke="#451a03" stroke-width="1.5" stroke-linejoin="round"/>
        `;
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <rect width="${w}" height="${h}" rx="18" fill="#0f172a"/>
    ${cubesSvg}
  </svg>`;
  return svgToDataUrl(svg);
}

function generateBlockCountQuestion(difficulty) {
  const list = BLOCK_PATTERNS[difficulty] || BLOCK_PATTERNS[1];
  const pat = list[randInt(0, list.length - 1)];
  let total = 0;
  pat.grid.forEach(row => row.forEach(val => total += val));
  const img = createBlocksSVG(pat.grid);
  const mc = makeMathChoices(total, "こ", [-2, -1, 1, 2, 3, -3]);
  return {
    id: `math_block_${pat.id}`, genre: "さんすう", difficulty: difficulty, image: img,
    question: "⛏️ マイクラ風ブロックは、ぜんぶで「なんこ」つまれているかな？（見えない下のブロックも数えてね）",
    choices: mc.choices, answer: mc.answer,
    explanation: `${pat.desc}（こたえ：${total}こ）`
  };
}

/* -------------------------------------------------------------------------
 * さんすう問題 統合ジェネレーター（計算問題 65% ＋ ⑤視覚系問題 35%）
 * ------------------------------------------------------------------------- */
function generateSingleMathQuestion(difficulty) {
  // 約35%の確率で⑤「時計・お金・マイクラ風ブロック数え」の視覚問題を出題！
  const visualRoll = Math.random();
  if (visualRoll < 0.12) return generateClockQuestion(difficulty);
  if (visualRoll < 0.24) return generateMoneyQuestion(difficulty);
  if (visualRoll < 0.35) return generateBlockCountQuestion(difficulty);

  // ★1: たしざん・ひきざん（5歳向け）
  if (difficulty === 1) {
    const isAdd = Math.random() < 0.55;
    const isWordProblem = Math.random() < 0.45;
    const items = [
      { icon: "🍎", name: "りんご", unit: "こ", actAdd: "もらうと", actSub: "たべると" },
      { icon: "🍬", name: "アメ", unit: "こ", actAdd: "もらうと", actSub: "なめると" },
      { icon: "🍓", name: "いちご", unit: "こ", actAdd: "つむと", actSub: "たべると" },
      { icon: "🌰", name: "どんぐり", unit: "こ", actAdd: "ひろうと", actSub: "あげると" }
    ];
    const it = items[randInt(0, items.length - 1)];

    if (isAdd) {
      const a = randInt(1, 6);
      const b = randInt(1, 5);
      const ans = a + b;
      const qId = `math_add_${a}_${b}`;
      const mc = makeMathChoices(ans, isWordProblem ? it.unit : "");
      if (isWordProblem) {
        return {
          id: qId, genre: "さんすう", difficulty: 1, image: "",
          question: `${it.icon}${it.name}が ${a}${it.unit} あります。${b}${it.unit} ${it.actAdd}、ぜんぶで なん${it.unit}に なる？`,
          choices: mc.choices, answer: mc.answer,
          explanation: `たしざん ${a} + ${b} = ${ans}！ ぜんぶで ${ans}${it.unit} になるね！`
        };
      } else {
        return {
          id: qId, genre: "さんすう", difficulty: 1, image: "",
          question: `${a} + ${b} は いくつかな？`,
          choices: mc.choices, answer: mc.answer,
          explanation: `${a} に ${b} をたすと、こたえは ${ans} だよ！`
        };
      }
    } else {
      const a = randInt(4, 10);
      const b = randInt(1, a - 1);
      const ans = a - b;
      const qId = `math_sub_${a}_${b}`;
      const mc = makeMathChoices(ans, isWordProblem ? it.unit : "");
      if (isWordProblem) {
        return {
          id: qId, genre: "さんすう", difficulty: 1, image: "",
          question: `${it.icon}${it.name}が ${a}${it.unit} あります。${b}${it.unit} ${it.actSub}、のこりは なん${it.unit}？`,
          choices: mc.choices, answer: mc.answer,
          explanation: `ひきざん ${a} - ${b} = ${ans}！ のこりは ${ans}${it.unit} だね！`
        };
      } else {
        return {
          id: qId, genre: "さんすう", difficulty: 1, image: "",
          question: `${a} - ${b} は いくつかな？`,
          choices: mc.choices, answer: mc.answer,
          explanation: `${a} から ${b} をひくと、のこりは ${ans} だよ！`
        };
      }
    }
  }

  // ★2: かけざん（習い始め対応）＆ 2桁加減算（8歳向け）
  if (difficulty === 2) {
    const roll = Math.random();
    if (roll < 0.75) {
      const a = Math.random() < 0.7 ? randInt(2, 5) : randInt(6, 9);
      const b = randInt(1, 9);
      const ans = a * b;
      const qId = `math_mul_${a}x${b}`;
      const reading = KUKU_READING[`${a}x${b}`] || `${a} × ${b} = ${ans}`;
      const sumExpr = b <= 5 ? Array(b).fill(a).join(" + ") : `${a}を${b}回たした数`;
      const isWordProblem = Math.random() < 0.45;
      const offsets = [-a, a, -b, b, -2, 2, -1, 1, 3, -3];

      if (isWordProblem) {
        const templates = [
          { q: `🍬1ふくろに ${a}こずつ アメが 入っています。${b}ふくろ あると ぜんぶで なんこ？`, unit: "こ" },
          { q: `🍊お皿が ${b}まい あります。1まいに ${a}こずつ みかんをのせると、ぜんぶで なんこ？`, unit: "こ" },
          { q: `✏️1はこに ${a}ほんずつ えんぴつが 入っています。${b}はこ では ぜんぶで なんぼん？`, unit: "ほん" }
        ];
        const tpl = templates[randInt(0, templates.length - 1)];
        const mc = makeMathChoices(ans, tpl.unit, offsets);
        return {
          id: qId, genre: "さんすう", difficulty: 2, image: "",
          question: tpl.q,
          choices: mc.choices, answer: mc.answer,
          explanation: `かけざん ${a} × ${b} ＝ ${ans}（${reading}）だね！`
        };
      } else {
        const mc = makeMathChoices(ans, "", offsets);
        return {
          id: qId, genre: "さんすう", difficulty: 2, image: "",
          question: `${a} × ${b} は いくつに なる？`,
          choices: mc.choices, answer: mc.answer,
          explanation: `九九で「${reading}」！ ${a}を ${b}回 たした数（${sumExpr}）と同じで ${ans} だよ！`
        };
      }
    } else {
      if (Math.random() < 0.5) {
        const a = randInt(12, 35);
        const b = randInt(6, 19);
        const ans = a + b;
        const mc = makeMathChoices(ans, "", [-10, 10, -2, -1, 1, 2, 3]);
        return {
          id: `math_add2_${a}_${b}`, genre: "さんすう", difficulty: 2, image: "",
          question: `${a} + ${b} は いくつに なる？`,
          choices: mc.choices, answer: mc.answer,
          explanation: `一の位と 十の位を あわせて、${a} + ${b} = ${ans} だね！`
        };
      } else {
        const a = randInt(21, 45);
        const b = randInt(7, 18);
        const ans = a - b;
        const mc = makeMathChoices(ans, "", [-10, 10, -2, -1, 1, 2, 3]);
        return {
          id: `math_sub2_${a}_${b}`, genre: "さんすう", difficulty: 2, image: "",
          question: `${a} - ${b} は いくつに なる？`,
          choices: mc.choices, answer: mc.answer,
          explanation: `${a} から ${b} をひくと、こたえは ${ans} だね！`
        };
      }
    }
  }

  // ★3: わりざん ＆ 上級かけざん（ボス戦・高ランク）
  const isDivision = Math.random() < 0.65;
  if (isDivision) {
    const divisor = randInt(2, 7);
    const ans     = randInt(2, 9);
    const total   = divisor * ans;
    const qId     = `math_div_${total}_${divisor}`;
    const reading = KUKU_READING[`${divisor}x${ans}`] || `${divisor} × ${ans} = ${total}`;
    const isWordProblem = Math.random() < 0.5;

    if (isWordProblem) {
      const templates = [
        { q: `🍪${total}この クッキーを、${divisor}人で おなじ数ずつ 分けると、1人なんこに なる？`, unit: "こ" },
        { q: `🍓${total}この いちごを、1まいの お皿に ${divisor}こずつ のせると、お皿は なんまい いる？`, unit: "まい" },
        { q: `🎴${total}まいの カードを、${divisor}人に おなじ数ずつ 配ると、1人なんまい？`, unit: "まい" }
      ];
      const tpl = templates[randInt(0, templates.length - 1)];
      const mc = makeMathChoices(ans, tpl.unit, [-2, -1, 1, 2, 3, -3]);
      return {
        id: qId, genre: "さんすう", difficulty: 3, image: "",
        question: tpl.q,
        choices: mc.choices, answer: mc.answer,
        explanation: `わりざん ${total} ÷ ${divisor} ＝ ${ans}！ かけ算「${divisor} × ${ans} ＝ ${total}（${reading}）」の反対だね！`
      };
    } else {
      const mc = makeMathChoices(ans, "", [-2, -1, 1, 2, 3, -3]);
      return {
        id: qId, genre: "さんすう", difficulty: 3, image: "",
        question: `${total} ÷ ${divisor} は いくつに なる？`,
        choices: mc.choices, answer: mc.answer,
        explanation: `「${divisor} に 何をかけたら ${total} になるか」を考えよう！ ${divisor} × ${ans} ＝ ${total} だから、こたえは ${ans} だよ！`
      };
    }
  } else {
    const a = randInt(6, 9);
    const b = randInt(6, 9);
    const ans = a * b;
    const reading = KUKU_READING[`${a}x${b}`] || `${a} × ${b} = ${ans}`;
    const mc = makeMathChoices(ans, "", [-a, a, -b, b, -2, 2, -4, 4]);
    return {
      id: `math_mul_${a}x${b}`, genre: "さんすう", difficulty: 3, image: "",
      question: `【上級九九】 ${a} × ${b} は いくつに なる？`,
      choices: mc.choices, answer: mc.answer,
      explanation: `九九の「${reading}」！ こたえは ${ans} だね！`
    };
  }
}

function generateMathBatch(difficulty, count) {
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push(generateSingleMathQuestion(difficulty));
  }
  return list;
}

/* -------------------------------------------------------------------------
 * ⑥ こくご「ひらがな文字ならべ・頭文字・文字数・しりとり」自動生成エンジン
 * ------------------------------------------------------------------------- */
const KOKUGO_WORD_BANK = [
  // 3もじ
  { id: "ringo",    word: "りんご",     emoji: "🍎", hint: "あかくて まるい くだもの",             wrongs: ["ごりん", "んりご", "ごんり"] },
  { id: "banana",   word: "ばなな",     emoji: "🍌", hint: "きいろくて ながい くだもの",           wrongs: ["なばな", "ななば", "ばなば"] },
  { id: "ichigo",   word: "いちご",     emoji: "🍓", hint: "ケーキにのっている あかい くだもの",   wrongs: ["ごいち", "ちいご", "いごち"] },
  { id: "mikan",    word: "みかん",     emoji: "🍊", hint: "こたつで たべる オレンジ色のくだもの", wrongs: ["かみん", "かんみ", "んみか"] },
  { id: "usagi",    word: "うさぎ",     emoji: "🐰", hint: "みみが ながくて ピョンピョンはねる",   wrongs: ["さうぎ", "ぎうさ", "うぎさ"] },
  { id: "panda",    word: "ぱんだ",     emoji: "🐼", hint: "しろと くろの かわいい どうぶつ",      wrongs: ["だぱん", "んだぱ", "ぱだん"] },
  { id: "kirin",    word: "きりん",     emoji: "🦒", hint: "くびが とっても ながい どうぶつ",      wrongs: ["りきん", "りんき", "んきり"] },
  { id: "gorira",   word: "ごりら",     emoji: "🦍", hint: "むねを ドラミングする ちからもち",     wrongs: ["りごら", "らごり", "ごらり"] },
  { id: "iruka",    word: "いるか",     emoji: "🐬", hint: "うみで ジャンプする かしこい いきもの", wrongs: ["るいか", "かいる", "いかる"] },
  { id: "kujira",   word: "くじら",     emoji: "🐳", hint: "うみで いちばん おおきな いきもの",    wrongs: ["じくら", "らくじ", "くらじ"] },
  { id: "kuruma",   word: "くるま",     emoji: "🚗", hint: "タイヤが 4つある のりもの",           wrongs: ["るくま", "まくくる", "くまる"] },
  { id: "terebi",   word: "てれび",     emoji: "📺", hint: "アニメや ニュースが うつる もの",     wrongs: ["れてび", "びてれ", "てびれ"] },
  { id: "hanabi",   word: "はなび",     emoji: "🎆", hint: "なつの よぞらに ドーンと ひかる",     wrongs: ["なはび", "びはな", "はびな"] },
  // 4もじ
  { id: "raion",    word: "らいおん",   emoji: "🦁", hint: "たてがみが かっこいい 百獣の王",      wrongs: ["いおらん", "おらいん", "らんいお"] },
  { id: "pengin",   word: "ぺんぎん",   emoji: "🐧", hint: "こおりの うえを よちよち あるく鳥",   wrongs: ["ぎんぺん", "ぺぎんん", "んぺぎん"] },
  { id: "niwatori", word: "にわとり",   emoji: "🐔", hint: "あさに コケコッコーと なく 鳥",       wrongs: ["わにとり", "とりにわ", "にりわと"] },
  { id: "himawari", word: "ひまわり",   emoji: "🌻", hint: "なつに さく おおきな きいろい はな",  wrongs: ["まひわり", "わりひま", "ひりまわ"] },
  { id: "hikouki",  word: "ひこうき",   emoji: "✈️", hint: "お空を とぶ おおきな のりもの",       wrongs: ["こひうき", "きこうひ", "ひうこき"] },
  { id: "kaminari", word: "かみなり",   emoji: "⚡", hint: "ピカッ！ ゴロゴロと 空から おちる",   wrongs: ["みかなり", "なりかみ", "かりみな"] },
  { id: "donatsu",  word: "どーなつ",   emoji: "🍩", hint: "まんなかに あなが あいている おやつ", wrongs: ["なつどー", "どなーつ", "つどーな"] },
  // 5もじ（上級用）
  { id: "kabutomushi", word: "かぶとむし", emoji: "🪲", hint: "りっぱな ツノがある なつの 虫",   wrongs: ["ぶかとむし", "むしかぶと", "かとぶむし"] },
  { id: "patokaa",     word: "ぱとかー",   emoji: "🚓", hint: "おまわりさんが のる 白と黒のくるま", wrongs: ["とぱかー", "かーぱと", "ぱかとー"] },
  { id: "randoseru",   word: "らんどせる", emoji: "🎒", hint: "小学生が せ中に せおう カバン",      wrongs: ["んどらせる", "せるらんど", "らんせどる"] }
];

function makeScrambledDisplay(word) {
  const chars = Array.from(word);
  let copy = [...chars];
  for (let t = 0; t < 8; t++) {
    shuffleArray(copy);
    if (copy.join("") !== word) break;
  }
  if (copy.join("") === word && copy.length >= 2) {
    [copy[0], copy[copy.length - 1]] = [copy[copy.length - 1], copy[0]];
  }
  return copy.join("・");
}

function generateSingleKokugoQuestion(difficulty) {
  // ★1: 5歳向け（3文字のひらがな並べ替え ＆ 頭文字あて ＆ 文字数かぞえ）
  if (difficulty === 1) {
    const roll = Math.random();
    const pool3 = KOKUGO_WORD_BANK.filter(w => w.word.length === 3);
    const target = pool3[randInt(0, pool3.length - 1)];

    if (roll < 0.5) {
      // 3文字のことば並べ替えパズル
      const scrambled = makeScrambledDisplay(target.word);
      return {
        id: `kokugo_ana1_${target.id}`, genre: "こくご", difficulty: 1, image: "",
        question: `${target.emoji} もじを ならべかえて「${target.hint}」の なまえに しよう！ 【 ${scrambled} 】`,
        choices: [target.word, ...target.wrongs.slice(0, 3)], answer: 0,
        explanation: `「${scrambled}」を ただしく ならべると「${target.emoji}${target.word}」になるね！`
      };
    } else if (roll < 0.8) {
      // 頭文字（最初の文字）あてクイズ
      const firstChar = target.word[0];
      const others = KOKUGO_WORD_BANK.filter(w => w.id !== target.id && w.word[0] !== firstChar);
      const picks = shuffleArray([...others]).slice(0, 3);
      return {
        id: `kokugo_first_${target.id}`, genre: "こくご", difficulty: 1, image: "",
        question: `「${firstChar}」から はじまる ことばは どれかな？`,
        choices: [
          `${target.emoji} ${target.word}`,
          ...picks.map(p => `${p.emoji} ${p.word}`)
        ],
        answer: 0,
        explanation: `「${target.word}」の さいしょの もじは「${firstChar}」だね！`
      };
    } else {
      // 文字数（拍数）かぞえクイズ
      const anyTarget = KOKUGO_WORD_BANK[randInt(0, 18)];
      const len = anyTarget.word.length;
      const lenStr = `${len}もじ`;
      const allLens = ["2もじ", "3もじ", "4もじ", "5もじ"].filter(s => s !== lenStr);
      return {
        id: `kokugo_len_${anyTarget.id}`, genre: "こくご", difficulty: 1, image: "",
        question: `${anyTarget.emoji}「${anyTarget.word}」は、ぜんぶで なんもじ かな？（手をたたいて 数えてみよう！）`,
        choices: [lenStr, ...allLens], answer: 0,
        explanation: `「${Array.from(anyTarget.word).join("・")}」で、ぜんぶで ${len}もじ だよ！`
      };
    }
  }

  // ★2: 8歳・年中長向け（4文字の並べ替え ＆ しりとりパズル）
  if (difficulty === 2) {
    const isAnagram = Math.random() < 0.6;
    if (isAnagram) {
      const pool4 = KOKUGO_WORD_BANK.filter(w => w.word.length === 4);
      const target = pool4[randInt(0, pool4.length - 1)];
      const scrambled = makeScrambledDisplay(target.word);
      return {
        id: `kokugo_ana2_${target.id}`, genre: "こくご", difficulty: 2, image: "",
        question: `${target.emoji} バラバラの もじを ならべかえると、なにに なる？ 【 ${scrambled} 】`,
        choices: [target.word, ...target.wrongs.slice(0, 3)], answer: 0,
        explanation: `ヒントは「${target.hint}」！ こたえは「${target.emoji}${target.word}」だよ！`
      };
    } else {
      // しりとりパズル
      const shiritoriSet = [
        { prev: "🍎 りんご", last: "ご", ans: "🦍 ごりら", wrongs: ["🐰 うさぎ", "🍌 ばなな", "🚗 くるま"] },
        { prev: "🦍 ごりら", last: "ら", ans: "🎺 らっぱ", wrongs: ["🐼 ぱんだ", "🍓 いちご", "✈️ ひこうき"] },
        { prev: "🐱 ねこ",   last: "こ", ans: "🐨 こあら", wrongs: ["🐶 いぬ", "🦒 きりん", "📺 てれび"] },
        { prev: "🐳 くじら", last: "ら", ans: "🐫 らくだ", wrongs: ["🐬 いるか", "🌻 ひまわり", "🍊 みかん"] },
        { prev: "🍓 いちご", last: "ご", ans: "🍚 ごはん", wrongs: ["🍎 りんご", "🐔 にわとり", "🎆 はなび"] },
        { prev: "🚗 くるま", last: "ま", ans: "🧸 まくら", wrongs: ["✈️ ひこうき", "🐧 ぺんぎん", "🍩 どーなつ"] }
      ];
      const item = shiritoriSet[randInt(0, shiritoriSet.length - 1)];
      return {
        id: `kokugo_shiritori_${item.last}_${item.ans.slice(-2)}`, genre: "こくご", difficulty: 2, image: "",
        question: `【しりとり】「${item.prev}」の つぎに つながる ことばは どれ？`,
        choices: [item.ans, ...item.wrongs], answer: 0,
        explanation: `「${item.prev}」の さいごの もじは「${item.last}」だから、「${item.ans}」につながるよ！`
      };
    }
  }

  // ★3: 上級アナグラム（ヒントなし4〜5文字並べ替え）
  const poolHard = KOKUGO_WORD_BANK.filter(w => w.word.length >= 4);
  const target = poolHard[randInt(0, poolHard.length - 1)];
  const scrambled = makeScrambledDisplay(target.word);
  return {
    id: `kokugo_ana3_${target.id}`, genre: "こくご", difficulty: 3, image: "",
    question: `🧩 【ことばパズル】 もじを ならべかえて 正しい ことばに しよう！ 【 ${scrambled} 】`,
    choices: [target.word, ...target.wrongs.slice(0, 3)], answer: 0,
    explanation: `ならべかえると「${target.emoji}${target.word}（${target.hint}）」になるよ！`
  };
}

function generateKokugoBatch(difficulty, count) {
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push(generateSingleKokugoQuestion(difficulty));
  }
  return list;
}
