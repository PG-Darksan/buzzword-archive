/* ==========================================================================
   新語・流行語大賞アーカイブ（1984–2026）メインアプリケーション
   ========================================================================== */

(function () {
  "use strict";

  const ARCHIVE = [
    ...(window.BUZZWORDS_PART1 || []),
    ...(window.BUZZWORDS_PART2 || [])
  ].sort((a, b) => a.year - b.year);

  const CATEGORIES = {
    society: { label: "社会・暮らし", color: "var(--cat-society)" },
    politics: { label: "政治・経済", color: "var(--cat-politics)" },
    sports: { label: "スポーツ", color: "var(--cat-sports)" },
    entertainment: { label: "エンタメ・お笑い", color: "var(--cat-entertainment)" },
    tech: { label: "IT・ネット・AI", color: "var(--cat-tech)" },
    nature: { label: "気象・災害・環境", color: "var(--cat-nature)" }
  };

  const ERA_LABELS = {
    showa: "昭和",
    heisei: "平成",
    reiwa: "令和"
  };

  const SYSTEM_LABELS = {
    dept: "部門別 金・銀・銅賞制",
    hybrid: "年間大賞＋部門賞 併存期",
    topten: "年間大賞＆トップテン制"
  };

  const EVOLUTION_CHAINS = [
    {
      title: "気象・気候変動のことば",
      items: [
        { year: 1990, match: "気象観測史上" },
        { year: 2005, match: "クールビズ" },
        { year: 2007, match: "猛暑日" },
        { year: 2008, match: "ゲリラ豪雨" },
        { year: 2018, match: "災害級の暑さ" },
        { year: 2023, match: "地球沸騰化" },
        { year: 2025, match: "二季" },
        { year: 2026, match: "酷暑日" }
      ]
    },
    {
      title: "IT・ネット・AIの進化",
      items: [
        { year: 1986, match: "ファミコン" },
        { year: 1995, match: "インターネット" },
        { year: 1999, match: "iモード" },
        { year: 2000, match: "IT革命" },
        { year: 2005, match: "ブログ" },
        { year: 2006, match: "mixi" },
        { year: 2011, match: "スマホ" },
        { year: 2017, match: "インスタ映え" },
        { year: 2023, match: "生成AI" },
        { year: 2026, match: "AI暴走" }
      ]
    },
    {
      title: "スポーツ・日本中を沸かせた名語録",
      items: [
        { year: 1993, match: "Jリーグ" },
        { year: 1994, match: "イチロー" },
        { year: 2004, match: "チョー気持ちいい" },
        { year: 2006, match: "イナバウアー" },
        { year: 2011, match: "なでしこジャパン" },
        { year: 2019, match: "ONE TEAM" },
        { year: 2021, match: "リアル二刀流" },
        { year: 2023, match: "アレ" },
        { year: 2024, match: "50-50" },
        { year: 2026, match: "りくりゅう" }
      ]
    },
    {
      title: "働き方・暮らしの価値観",
      items: [
        { year: 1989, match: "24時間タタカエマスカ" },
        { year: 1994, match: "就職氷河期" },
        { year: 2006, match: "格差社会" },
        { year: 2008, match: "名ばかり管理職" },
        { year: 2013, match: "ブラック企業" },
        { year: 2017, match: "プレミアムフライデー" },
        { year: 2020, match: "オンライン" },
        { year: 2025, match: "働いて働いて" }
      ]
    },
    {
      title: "社会現象になったエンタメ",
      items: [
        { year: 1984, match: "オシンドローム" },
        { year: 1990, match: "ちびまる子ちゃん" },
        { year: 1997, match: "もののけ" },
        { year: 2004, match: "冬ソナ" },
        { year: 2010, match: "AKB48" },
        { year: 2013, match: "じぇじぇじぇ" },
        { year: 2020, match: "鬼滅の刃" },
        { year: 2024, match: "ふてほど" },
        { year: 2025, match: "国宝" },
        { year: 2026, match: "ちいかわ" }
      ]
    }
  ];

  // Application State
  const state = {
    era: "all",
    cat: "all",
    sort: "desc",
    view: "cards",
    query: ""
  };

  // Quiz State
  let quizQuestions = [];
  let quizIndex = 0;
  let quizScore = 0;
  let quizAnswered = false;

  // Helpers
  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function norm(str) {
    return String(str == null ? "" : str).normalize("NFKC").toLowerCase();
  }

  function highlightText(text, query) {
    const safe = escHtml(text);
    const trimmed = query.trim();
    if (!trimmed) return safe;
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    try {
      const re = new RegExp(`(${escaped})`, "gi");
      return safe.replace(re, '<mark class="hl">$1</mark>');
    } catch (_) {
      return safe;
    }
  }

  function matchesEraFilter(entry, eraFilter) {
    const y = entry.year;
    switch (eraFilter) {
      case "reiwa":
        return y >= 2019;
      case "heisei-late":
        return y >= 2009 && y <= 2018;
      case "heisei-mid":
        return y >= 1999 && y <= 2008;
      case "heisei-early":
        return y >= 1989 && y <= 1998;
      case "showa":
        return y <= 1988;
      default:
        return true;
    }
  }

  function matchesWordQuery(entry, wordObj, qNorm) {
    if (!qNorm) return true;
    const yearStr = `${entry.year} ${entry.wareki} 第${entry.edition}回 ${ERA_LABELS[entry.era] || ""}`;
    const wordStr = `${wordObj.word} ${wordObj.winner} ${wordObj.desc} ${wordObj.award} ${CATEGORIES[wordObj.category]?.label || ""}`;
    return norm(yearStr).includes(qNorm) || norm(wordStr).includes(qNorm) || norm(entry.eraSummary).includes(qNorm);
  }

  function getFilteredArchive() {
    const qNorm = norm(state.query.trim());
    const results = [];

    for (const entry of ARCHIVE) {
      if (!matchesEraFilter(entry, state.era)) continue;

      const yearHeaderMatch =
        qNorm &&
        (norm(`${entry.year} ${entry.wareki} 第${entry.edition}回 ${entry.eraSummary}`).includes(qNorm));

      const filteredWords = entry.words.filter((w) => {
        if (state.cat !== "all" && w.category !== state.cat) return false;
        if (!qNorm) return true;
        if (yearHeaderMatch) return true;
        return matchesWordQuery(entry, w, qNorm);
      });

      if (filteredWords.length > 0) {
        results.push({
          ...entry,
          matchedWords: filteredWords
        });
      }
    }

    results.sort((a, b) => (state.sort === "desc" ? b.year - a.year : a.year - b.year));
    return results;
  }

  // ---- Theme Switcher ----
  function initTheme() {
    const btn = document.getElementById("theme-toggle-btn");
    if (!btn) return;

    function updateIcon() {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      btn.innerHTML = isDark
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
      btn.title = isDark ? "和紙ライトモードに切替" : "黒紙ダークモードに切替";
    }

    btn.addEventListener("click", () => {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      const next = isDark ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("buzzword_archive_theme", next);
      } catch (_) {}
      updateIcon();
    });

    updateIcon();
  }

  // ---- Stats Initialization ----
  function renderHeroStats() {
    const totalWords = ARCHIVE.reduce((sum, y) => sum + y.words.length, 0);
    const grandWords = ARCHIVE.reduce(
      (sum, y) => sum + y.words.filter((w) => w.tier === "grand").length,
      0
    );
    const elEd = document.getElementById("stat-editions");
    const elTot = document.getElementById("stat-total-words");
    const elGr = document.getElementById("stat-grand-words");
    if (elEd) elEd.textContent = `${ARCHIVE.length}回`;
    if (elTot) elTot.textContent = `${totalWords.toLocaleString("ja-JP")}語`;
    if (elGr) elGr.textContent = `${grandWords}語`;
  }

  // ---- Render Archive ----
  function renderArchive() {
    const filtered = getFilteredArchive();
    const outEl = document.getElementById("archive-output");
    const jumpEl = document.getElementById("year-jump-strip");
    const statusEl = document.getElementById("result-status-text");
    if (!outEl || !jumpEl) return;

    const totalMatchedWords = filtered.reduce((acc, y) => acc + y.matchedWords.length, 0);
    if (statusEl) {
      statusEl.innerHTML = `<strong>${filtered.length}</strong>年・<strong>${totalMatchedWords}</strong>語を表示中`;
    }

    // Quick year jump strip
    jumpEl.innerHTML = filtered
      .map((entry) => {
        const isEraStart = entry.year === 1989 || entry.year === 2019;
        return `<button type="button" class="year-pill${isEraStart ? " is-era-start" : ""}" data-jump-year="${entry.year}" title="${escHtml(entry.year)}年（${escHtml(entry.wareki)}）へ移動">${entry.year}</button>`;
      })
      .join("");

    if (filtered.length === 0) {
      outEl.innerHTML = `
        <div class="empty-state">
          <h3>一致する流行語が見つかりませんでした</h3>
          <p>検索キーワードや年代・分野のフィルターを変更してお試しください。</p>
          <button type="button" class="btn btn-outline" id="empty-reset-btn">すべての条件をリセット</button>
        </div>
      `;
      const emptyBtn = document.getElementById("empty-reset-btn");
      if (emptyBtn) emptyBtn.addEventListener("click", resetFilters);
      return;
    }

    if (state.view === "table") {
      renderCompactTable(outEl, filtered);
    } else {
      renderYearCards(outEl, filtered);
    }
  }

  function renderYearCards(container, list) {
    const q = state.query;
    const html = list
      .map((entry) => {
        const grandList = entry.matchedWords.filter((w) => w.tier === "grand");
        const otherList = entry.matchedWords.filter((w) => w.tier !== "grand");

        const grandHtml = grandList.length
          ? `<div class="grand-group">
              ${grandList
                .map((w) => {
                  const idx = entry.words.indexOf(w);
                  const catInfo = CATEGORIES[w.category] || { label: "その他" };
                  return `
                    <button type="button" class="grand-card" data-open-year="${entry.year}" data-open-idx="${idx}">
                      <div class="grand-card-top">
                        <span class="award-pill-grand">${escHtml(w.award)}</span>
                        <span class="cat-dot cat-${escHtml(w.category)}">${escHtml(catInfo.label)}</span>
                      </div>
                      <h4 class="grand-word">${highlightText(w.word, q)}</h4>
                      <p class="grand-winner">受賞者：${highlightText(w.winner, q)}</p>
                      <p class="grand-desc">${highlightText(w.desc, q)}</p>
                    </button>
                  `;
                })
                .join("")}
            </div>`
          : "";

        const otherLabel =
          entry.system === "dept"
            ? "銀賞・銅賞・大衆賞・表現賞・特別賞"
            : entry.system === "hybrid"
            ? "各部門賞（新語・流行語・大衆・表現）・特別賞"
            : "トップテン・選考委員特別賞";

        const otherHtml = otherList.length
          ? `
            <p class="sub-awards-label">
              <span>${escHtml(otherLabel)}（${otherList.length}語）</span>
              <span>クリックで詳細解説</span>
            </p>
            <div class="words-grid">
              ${otherList
                .map((w) => {
                  const idx = entry.words.indexOf(w);
                  const catInfo = CATEGORIES[w.category] || { label: "その他" };
                  const isSpecial = w.tier === "special";
                  return `
                    <button type="button" class="word-item${isSpecial ? " is-special" : ""}" data-open-year="${entry.year}" data-open-idx="${idx}">
                      <div class="word-item-top">
                        <span class="word-award-tag">${escHtml(w.award)}</span>
                        <span class="cat-dot cat-${escHtml(w.category)}">${escHtml(catInfo.label)}</span>
                      </div>
                      <span class="word-title">${highlightText(w.word, q)}</span>
                      <span class="word-winner">${highlightText(w.winner, q)}</span>
                    </button>
                  `;
                })
                .join("")}
            </div>
          `
          : "";

        return `
          <article class="year-card" id="year-${entry.year}">
            <header class="year-card-header">
              <div class="year-id-block">
                <h3 class="year-num">${entry.year}</h3>
                <span class="year-wareki">${escHtml(entry.wareki)}</span>
                <span class="year-edition-badge">第${entry.edition}回</span>
                <span class="era-tag era-${escHtml(entry.era)}">${escHtml(ERA_LABELS[entry.era] || "")}</span>
              </div>
              <span class="year-system-note">${escHtml(SYSTEM_LABELS[entry.system] || "")} · ${escHtml(entry.sponsorName)}</span>
            </header>
            <p class="year-summary">${highlightText(entry.eraSummary, q)}</p>
            <div class="year-body">
              ${grandHtml}
              ${otherHtml}
            </div>
          </article>
        `;
      })
      .join("");

    container.innerHTML = `<div class="years-list">${html}</div>`;
  }

  function renderCompactTable(container, list) {
    const q = state.query;
    const rows = list
      .map((entry) => {
        const grandWords = entry.matchedWords.filter((w) => w.tier === "grand");
        const displayWords = grandWords.length ? grandWords : entry.matchedWords.slice(0, 3);

        const wordsCell = displayWords
          .map((w) => {
            const idx = entry.words.indexOf(w);
            return `
              <div class="table-grand-entry">
                <button type="button" class="table-word-btn" data-open-year="${entry.year}" data-open-idx="${idx}">
                  ${highlightText(w.word, q)}
                </button>
                <span class="table-winner-text">（${highlightText(w.winner, q)}）</span>
              </div>
            `;
          })
          .join("");

        return `
          <tr id="year-${entry.year}">
            <td class="tabular">
              <button type="button" class="table-year-btn" data-table-to-card="${entry.year}" title="${entry.year}年の全受賞語カードを見る">
                ${entry.year}年
              </button>
            </td>
            <td style="white-space:nowrap;">${escHtml(entry.wareki)}<br /><span style="font-size:11.5px;color:var(--ink-muted);">第${entry.edition}回</span></td>
            <td><div class="table-grand-list">${wordsCell}</div></td>
            <td style="font-size:13px;color:var(--ink-2);">${highlightText(entry.eraSummary, q)}</td>
          </tr>
        `;
      })
      .join("");

    container.innerHTML = `
      <div class="compact-table-wrap">
        <table class="compact-table">
          <thead>
            <tr>
              <th>西暦</th>
              <th>和暦・回</th>
              <th>年間大賞（1984–1990年は新語・流行語金賞）</th>
              <th>その年の世相</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  // ---- Modal Logic ----
  const modalEl = document.getElementById("word-modal");

  function openWordModal(year, wordIndex) {
    const entry = ARCHIVE.find((y) => y.year === Number(year));
    if (!entry) return;
    const w = entry.words[wordIndex];
    if (!w || !modalEl) return;

    const catInfo = CATEGORIES[w.category] || { label: "その他" };

    document.getElementById("modal-meta-row").innerHTML = `
      <span class="year-edition-badge">${entry.year}年（${escHtml(entry.wareki)}）· 第${entry.edition}回</span>
      <span class="era-tag era-${escHtml(entry.era)}">${escHtml(w.award)}</span>
      <span class="cat-dot cat-${escHtml(w.category)}">${escHtml(catInfo.label)}</span>
    `;
    document.getElementById("modal-word-title").textContent = w.word;
    document.getElementById("modal-winner-text").textContent = w.winner;
    document.getElementById("modal-desc-text").textContent = w.desc;
    document.getElementById("modal-context-label").textContent = `${entry.year}年（${entry.wareki}）の世相 — ${entry.sponsorName}`;
    document.getElementById("modal-context-text").textContent = entry.eraSummary;
    document.getElementById("modal-siblings-title").textContent = `${entry.year}年の全受賞語（${entry.words.length}語）`;

    document.getElementById("modal-siblings").innerHTML = entry.words
      .map((sib, i) => {
        const isCurrent = i === wordIndex;
        const prefix = sib.tier === "grand" ? "★ " : "";
        return `<button type="button" class="sibling-btn${isCurrent ? " is-current" : ""}" data-open-year="${entry.year}" data-open-idx="${i}">${prefix}${escHtml(sib.word)}</button>`;
      })
      .join("");

    modalEl.classList.add("is-open");
    document.body.style.overflow = "hidden";
    const closeBtn = document.getElementById("modal-close-btn");
    if (closeBtn) closeBtn.focus();
  }

  function closeWordModal() {
    if (!modalEl) return;
    modalEl.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  // ---- Trends & Evolution Visualization ----
  function renderTrends() {
    const barsEl = document.getElementById("decade-bars");
    const legendEl = document.getElementById("decade-legend");
    const evoEl = document.getElementById("evolution-list");

    const decades = [
      { key: "1980s", label: "1984–89" },
      { key: "1990s", label: "1990–99" },
      { key: "2000s", label: "2000–09" },
      { key: "2010s", label: "2010–19" },
      { key: "2020s", label: "2020–26" }
    ];

    const catKeys = Object.keys(CATEGORIES);

    if (barsEl) {
      barsEl.innerHTML = decades
        .map((dec) => {
          const words = ARCHIVE.filter((y) => y.decade === dec.key).flatMap((y) => y.words);
          const total = words.length || 1;
          const segs = catKeys
            .map((ck) => {
              const count = words.filter((w) => w.category === ck).length;
              const pct = ((count / total) * 100).toFixed(1);
              if (count === 0) return "";
              return `<div class="decade-seg" style="width:${pct}%;background:${CATEGORIES[ck].color};" title="${dec.label} · ${CATEGORIES[ck].label}: ${count}語 (${pct}%)"></div>`;
            })
            .join("");

          return `
            <div class="decade-bar-row">
              <span class="decade-bar-label">${dec.label}</span>
              <div class="decade-stack" role="img" aria-label="${dec.label}のジャンル構成（計${words.length}語）">${segs}</div>
              <span class="decade-bar-count">${words.length}語</span>
            </div>
          `;
        })
        .join("");
    }

    if (legendEl) {
      legendEl.innerHTML = catKeys
        .map(
          (ck) =>
            `<span class="legend-item"><span class="legend-swatch" style="background:${CATEGORIES[ck].color};"></span>${escHtml(CATEGORIES[ck].label)}</span>`
        )
        .join("");
    }

    if (evoEl) {
      evoEl.innerHTML = EVOLUTION_CHAINS.map((chain) => {
        const chips = chain.items
          .map((item, idx) => {
            const yearEntry = ARCHIVE.find((y) => y.year === item.year);
            if (!yearEntry) return "";
            const wIdx = yearEntry.words.findIndex((w) => w.word.includes(item.match));
            if (wIdx < 0) return "";
            const wObj = yearEntry.words[wIdx];
            const arrow = idx < chain.items.length - 1 ? '<span class="evo-arrow" aria-hidden="true">→</span>' : "";
            return `<button type="button" class="evo-chip" data-open-year="${item.year}" data-open-idx="${wIdx}">${escHtml(wObj.word.split("（")[0].split("／")[0])} <span class="tabular" style="opacity:0.7;">${item.year}</span></button>${arrow}`;
          })
          .join("");

        return `
          <div class="evo-block">
            <p class="evo-title">${escHtml(chain.title)}</p>
            <div class="evo-chain">${chips}</div>
          </div>
        `;
      }).join("");
    }
  }

  // ---- Interactive Quiz (10 Random Questions) ----
  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildQuizQuestions() {
    const grandPool = [];
    for (const entry of ARCHIVE) {
      for (const w of entry.words) {
        if (w.tier === "grand") {
          grandPool.push({ entry, word: w });
        }
      }
    }

    const picked = shuffle(grandPool).slice(0, 10);
    return picked.map((item, idx) => {
      const mode = idx % 2; // 0: Which year? / 1: Which grand prize in year X?
      if (mode === 0) {
        const distractorYears = shuffle(
          ARCHIVE.filter((y) => y.year !== item.entry.year && Math.abs(y.year - item.entry.year) <= 12)
        )
          .slice(0, 3)
          .map((y) => `${y.year}年（${y.wareki}）`);
        const correct = `${item.entry.year}年（${item.entry.wareki}）`;
        return {
          prompt: `「${item.word.word}」が${item.word.award}を受賞したのは何年？`,
          options: shuffle([correct, ...distractorYears]),
          correct,
          explanation: `${item.entry.year}年（${item.entry.wareki}・第${item.entry.edition}回）の${item.word.award}（受賞者：${item.word.winner}）。${item.word.desc}`
        };
      } else {
        const sameYearGrandWords = new Set(
          item.entry.words.filter((w) => w.tier === "grand").map((w) => w.word)
        );
        const distractors = shuffle(
          grandPool.filter((g) => g.entry.year !== item.entry.year && !sameYearGrandWords.has(g.word.word))
        )
          .slice(0, 3)
          .map((g) => g.word.word);
        const correct = item.word.word;
        return {
          prompt: `${item.entry.year}年（${item.entry.wareki}・第${item.entry.edition}回）の${item.word.award}に輝いた言葉はどれ？`,
          options: shuffle([correct, ...distractors]),
          correct,
          explanation: `正解は「${correct}」（受賞者：${item.word.winner}）。${item.word.desc}`
        };
      }
    });
  }

  function startQuiz() {
    quizQuestions = buildQuizQuestions();
    quizIndex = 0;
    quizScore = 0;
    quizAnswered = false;
    renderQuiz();
  }

  function renderQuiz() {
    const container = document.getElementById("quiz-container");
    if (!container) return;

    if (quizIndex >= quizQuestions.length) {
      let rank = "ことば見習い";
      let comment = "年別アーカイブを振り返って、懐かしい流行語を再発見してみましょう！";
      if (quizScore >= 9) {
        rank = "現代用語マスター";
        comment = "昭和・平成・令和の世相を知り尽くした圧倒的な知識量です！";
      } else if (quizScore >= 7) {
        rank = "時代ウォッチャー";
        comment = "各年代のトピックをしっかり押さえています。素晴らしい成績です！";
      } else if (quizScore >= 5) {
        rank = "流行語コレクター";
        comment = "記憶に残る名フレーズの数々をよく覚えていますね！";
      }

      container.innerHTML = `
        <div class="quiz-result-box">
          <span class="quiz-rank-badge">称号：${escHtml(rank)}</span>
          <p class="quiz-final-score">${quizScore} / ${quizQuestions.length}</p>
          <p style="margin:0 0 20px;color:var(--ink-2);">${escHtml(comment)}</p>
          <button type="button" class="btn btn-primary" id="quiz-restart-btn">新しい10問に挑戦する</button>
        </div>
      `;
      document.getElementById("quiz-restart-btn").addEventListener("click", startQuiz);
      return;
    }

    const q = quizQuestions[quizIndex];
    container.innerHTML = `
      <div class="quiz-header-bar">
        <span class="quiz-progress-text">QUESTION ${quizIndex + 1} / ${quizQuestions.length}</span>
        <span class="quiz-score-pill">現在の正解数：${quizScore}</span>
      </div>
      <h3 class="quiz-question">${escHtml(q.prompt)}</h3>
      <div class="quiz-options">
        ${q.options
          .map(
            (opt, i) =>
              `<button type="button" class="quiz-opt-btn" data-quiz-opt="${i}">${escHtml(opt)}</button>`
          )
          .join("")}
      </div>
      <div id="quiz-feedback-slot"></div>
    `;

    container.querySelectorAll("[data-quiz-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (quizAnswered) return;
        quizAnswered = true;
        const chosen = q.options[Number(btn.getAttribute("data-quiz-opt"))];
        const isCorrect = chosen === q.correct;
        if (isCorrect) quizScore += 1;

        container.querySelectorAll("[data-quiz-opt]").forEach((b) => {
          b.disabled = true;
          const val = q.options[Number(b.getAttribute("data-quiz-opt"))];
          if (val === q.correct) b.classList.add("is-correct");
          else if (b === btn && !isCorrect) b.classList.add("is-wrong");
        });

        const fbSlot = document.getElementById("quiz-feedback-slot");
        fbSlot.innerHTML = `
          <div class="quiz-feedback">
            <p class="quiz-feedback-head">${isCorrect ? "○ 正解！" : "× 惜しい！"}</p>
            <p class="quiz-feedback-desc">${escHtml(q.explanation)}</p>
            <button type="button" class="btn btn-primary" id="quiz-next-btn">
              ${quizIndex + 1 < quizQuestions.length ? "次の問題へ →" : "結果を見る →"}
            </button>
          </div>
        `;
        document.getElementById("quiz-next-btn").addEventListener("click", () => {
          quizIndex += 1;
          quizAnswered = false;
          renderQuiz();
        });
      });
    });
  }

  // ---- Controls & Event Wiring ----
  function syncFilterButtons() {
    document.querySelectorAll("[data-era]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-era") === state.era);
    });
    document.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-cat") === state.cat);
    });
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-view") === state.view);
    });
    const sortEl = document.getElementById("sort-select");
    if (sortEl) sortEl.value = state.sort;
    const clearBtn = document.getElementById("global-search-clear");
    if (clearBtn) clearBtn.classList.toggle("is-visible", state.query.length > 0);
  }

  function resetFilters() {
    state.era = "all";
    state.cat = "all";
    state.query = "";
    const input = document.getElementById("global-search-input");
    if (input) input.value = "";
    syncFilterButtons();
    renderArchive();
  }

  function bindEvents() {
    // Search form & live input
    const searchForm = document.getElementById("global-search-form");
    const searchInput = document.getElementById("global-search-input");
    const searchClear = document.getElementById("global-search-clear");

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        state.query = searchInput.value;
        syncFilterButtons();
        renderArchive();
      });
    }

    if (searchForm) {
      searchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        state.query = searchInput ? searchInput.value : "";
        syncFilterButtons();
        renderArchive();
        const arch = document.getElementById("archive-section");
        if (arch) arch.scrollIntoView({ behavior: "smooth" });
      });
    }

    if (searchClear) {
      searchClear.addEventListener("click", () => {
        state.query = "";
        if (searchInput) {
          searchInput.value = "";
          searchInput.focus();
        }
        syncFilterButtons();
        renderArchive();
      });
    }

    // Search suggestion chips
    document.querySelectorAll("[data-query]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const q = chip.getAttribute("data-query") || "";
        state.era = "all";
        state.cat = "all";
        state.query = q;
        if (searchInput) searchInput.value = q;
        syncFilterButtons();
        renderArchive();
        const arch = document.getElementById("archive-section");
        if (arch) arch.scrollIntoView({ behavior: "smooth" });
      });
    });

    // Era filters
    document.querySelectorAll("[data-era]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.era = btn.getAttribute("data-era") || "all";
        syncFilterButtons();
        renderArchive();
      });
    });

    // Category filters
    document.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.cat = btn.getAttribute("data-cat") || "all";
        syncFilterButtons();
        renderArchive();
      });
    });

    // Sort select
    const sortEl = document.getElementById("sort-select");
    if (sortEl) {
      sortEl.addEventListener("change", () => {
        state.sort = sortEl.value === "asc" ? "asc" : "desc";
        renderArchive();
      });
    }

    // View mode switch
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.view = btn.getAttribute("data-view") === "table" ? "table" : "cards";
        syncFilterButtons();
        renderArchive();
      });
    });

    // Reset button
    const resetBtn = document.getElementById("reset-filters-btn");
    if (resetBtn) resetBtn.addEventListener("click", resetFilters);

    // Quick year jump delegation
    document.getElementById("year-jump-strip")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-jump-year]");
      if (!btn) return;
      const year = btn.getAttribute("data-jump-year");
      const target = document.getElementById(`year-${year}`);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // Global click delegation for opening word modals & table-to-card jump
    document.addEventListener("click", (e) => {
      const openBtn = e.target.closest("[data-open-year]");
      if (openBtn) {
        const y = Number(openBtn.getAttribute("data-open-year"));
        const idx = Number(openBtn.getAttribute("data-open-idx"));
        openWordModal(y, idx);
        return;
      }

      const jumpCardBtn = e.target.closest("[data-table-to-card]");
      if (jumpCardBtn) {
        const y = jumpCardBtn.getAttribute("data-table-to-card");
        state.view = "cards";
        syncFilterButtons();
        renderArchive();
        window.requestAnimationFrame(() => {
          const el = document.getElementById(`year-${y}`);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
    });

    // Modal close events
    document.getElementById("modal-close-btn")?.addEventListener("click", closeWordModal);
    modalEl?.addEventListener("click", (e) => {
      if (e.target === modalEl) closeWordModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalEl?.classList.contains("is-open")) {
        closeWordModal();
      }
    });

    // Spotlight jump to 2026 ensures filters show 2026
    document.getElementById("spotlight-jump-2026")?.addEventListener("click", (e) => {
      e.preventDefault();
      state.era = "all";
      state.cat = "all";
      state.query = "";
      state.view = "cards";
      state.sort = "desc";
      if (searchInput) searchInput.value = "";
      syncFilterButtons();
      renderArchive();
      window.requestAnimationFrame(() => {
        const el = document.getElementById("year-2026");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    // Back to top button
    const topBtn = document.getElementById("back-to-top-btn");
    if (topBtn) {
      window.addEventListener(
        "scroll",
        () => {
          topBtn.classList.toggle("is-visible", window.scrollY > 480);
        },
        { passive: true }
      );
      topBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  // ---- Boot ----
  function init() {
    initTheme();
    renderHeroStats();
    syncFilterButtons();
    renderArchive();
    renderTrends();
    startQuiz();
    bindEvents();
    if (typeof window.initBuzzwordVisitorCounter === "function") {
      window.initBuzzwordVisitorCounter();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
