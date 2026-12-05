/* ==========================================================================
   来客数カウンター（Visitor Counter）
   Abacus Counter API（https://abacus.jasoncameron.dev）を利用し、
   「サイト累計来客数」「本日の来客数（JST）」「あなたの訪問回数」を表示します。

   - 同一ブラウザセッション内のリロード重複カウントを sessionStorage で防止
   - ローカルプレビュー（localhost / file:）では /get のみ参照し本番値を水増ししない
   - オフライン・通信タイムアウト・ブロッカー動作時は localStorage キャッシュへ安全フォールバック
   ========================================================================== */

window.VISITOR_COUNTER_CONFIG = {
  baseUrl: "https://abacus.jasoncameron.dev",
  namespace: "pg-darksan.github.io",
  totalKey: "buzzword-archive-total",
  dailyKeyPrefix: "buzzword-archive-day-",
  timeoutMs: 6500
};

(function () {
  "use strict";

  const CFG = window.VISITOR_COUNTER_CONFIG;
  const SESSION_FLAG = "buzzword_archive_session_counted_v1";
  const PERSONAL_KEY = "buzzword_archive_personal_visits_v1";
  const CACHE_TOTAL_KEY = "buzzword_archive_cache_total_v1";
  const CACHE_DAILY_KEY = "buzzword_archive_cache_daily_v1";

  function getJstDateKey() {
    try {
      const fmt = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Tokyo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      });
      return fmt.format(new Date());
    } catch (_) {
      const now = new Date();
      const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
      const y = jst.getUTCFullYear();
      const m = String(jst.getUTCMonth() + 1).padStart(2, "0");
      const d = String(jst.getUTCDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
  }

  function safeGet(store, key) {
    try {
      return store.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSet(store, key, val) {
    try {
      store.setItem(key, val);
    } catch (_) {
      // Ignore private browsing or storage quota errors
    }
  }

  function renderOdometer(el, totalVal) {
    if (!el) return;
    const digits = String(Math.max(0, Math.floor(Number(totalVal) || 0))).padStart(6, "0");
    let html = "";
    for (let i = 0; i < digits.length; i++) {
      if (i > 0 && (digits.length - i) % 3 === 0) {
        html += '<span class="vc-odo-sep" aria-hidden="true">,</span>';
      }
      html += `<span class="vc-odo-digit">${digits[i]}</span>`;
    }
    el.innerHTML = html;
    el.setAttribute("aria-label", `${Number(totalVal).toLocaleString("ja-JP")} 名`);
  }

  function fetchJson(url, timeoutMs) {
    return new Promise((resolve, reject) => {
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timer = window.setTimeout(() => {
        if (controller) controller.abort();
        reject(new Error("timeout"));
      }, timeoutMs);

      window
        .fetch(url, {
          method: "GET",
          mode: "cors",
          cache: "no-store",
          credentials: "omit",
          signal: controller ? controller.signal : undefined
        })
        .then((res) => {
          window.clearTimeout(timer);
          if (!res.ok) {
            const err = new Error(`HTTP ${res.status}`);
            err.status = res.status;
            throw err;
          }
          return res.json();
        })
        .then(resolve)
        .catch((err) => {
          window.clearTimeout(timer);
          reject(err);
        });
    });
  }

  function queryAbacus(key, shouldIncrement, isLocal) {
    const action = shouldIncrement ? "hit" : "get";
    const url = `${CFG.baseUrl}/${action}/${encodeURIComponent(CFG.namespace)}/${encodeURIComponent(key)}`;

    return fetchJson(url, CFG.timeoutMs)
      .then((data) => {
        const raw = data && (data.value !== undefined ? data.value : data.count);
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0) throw new Error("invalid count");
        return Math.floor(n);
      })
      .catch((err) => {
        if (err && err.status === 404 && action === "get") {
          if (isLocal) return 0;
          return queryAbacus(key, true, false);
        }
        throw err;
      });
  }

  function initVisitorCounter() {
    const headerCountEl = document.getElementById("header-visitor-count");
    const headerDotEl = document.getElementById("header-vc-dot");
    const odoEl = document.getElementById("vc-odometer");
    const todayEl = document.getElementById("vc-today-count");
    const personalEl = document.getElementById("vc-personal-count");
    const statusDotEl = document.getElementById("vc-status-dot");
    const statusTextEl = document.getElementById("vc-status-text");
    const jstDateEl = document.getElementById("vc-jst-date");

    const jstDay = getJstDateKey();
    const dailyKey = `${CFG.dailyKeyPrefix}${jstDay}`;
    const alreadyCountedSession = Boolean(safeGet(window.sessionStorage, SESSION_FLAG));

    if (jstDateEl) {
      jstDateEl.textContent = jstDay.replace(/-/g, "/");
    }

    // 1. Personal visit counter in localStorage
    let personalVisits = parseInt(safeGet(window.localStorage, PERSONAL_KEY) || "0", 10);
    if (!Number.isFinite(personalVisits) || personalVisits < 0) personalVisits = 0;
    if (!alreadyCountedSession || personalVisits === 0) {
      personalVisits += 1;
      safeSet(window.localStorage, PERSONAL_KEY, String(personalVisits));
    }
    if (personalEl) {
      personalEl.textContent = `${personalVisits.toLocaleString("ja-JP")} 回`;
    }

    function updateUi(totalVal, todayVal, isLive, note) {
      const safeTotal = Math.max(1, Math.floor(totalVal));
      const safeToday = Math.max(0, Math.floor(todayVal));
      if (headerCountEl) headerCountEl.textContent = safeTotal.toLocaleString("ja-JP");
      renderOdometer(odoEl, safeTotal);
      if (todayEl) todayEl.textContent = `${safeToday.toLocaleString("ja-JP")} 名`;
      if (headerDotEl) headerDotEl.classList.toggle("is-live", isLive);
      if (statusDotEl) statusDotEl.classList.toggle("is-live", isLive);
      if (statusTextEl) statusTextEl.textContent = note;
    }

    const isLocalHost =
      !/^https?:$/.test(window.location.protocol) ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    const cachedTotal = parseInt(safeGet(window.localStorage, CACHE_TOTAL_KEY) || "0", 10);
    let cachedToday = 1;
    try {
      const rawDaily = JSON.parse(safeGet(window.localStorage, CACHE_DAILY_KEY) || "null");
      if (rawDaily && rawDaily.day === jstDay && Number.isFinite(rawDaily.val)) {
        cachedToday = rawDaily.val;
      }
    } catch (_) {}

    function applyFallback() {
      const fallbackTotal = Math.max(cachedTotal || 0, personalVisits, 1);
      const fallbackToday = Math.max(cachedToday || 1, 1);
      updateUi(
        fallbackTotal,
        fallbackToday,
        false,
        isLocalHost ? "ローカル計測モード（公開後に全体集計）" : "キャッシュ表示モード"
      );
    }

    if (typeof window.fetch !== "function" || !/^https?:$/.test(window.location.protocol)) {
      applyFallback();
      return;
    }

    const shouldIncrement = !isLocalHost && !alreadyCountedSession;

    Promise.all([
      queryAbacus(CFG.totalKey, shouldIncrement, isLocalHost),
      queryAbacus(dailyKey, shouldIncrement, isLocalHost)
    ])
      .then(([totalCount, todayCount]) => {
        const displayTotal = Math.max(1, totalCount);
        const displayToday = Math.max(isLocalHost ? 0 : 1, todayCount);
        updateUi(
          displayTotal,
          displayToday,
          true,
          isLocalHost ? "全体集計参照中（ローカル非加算）" : "全訪問者リアルタイム集計中"
        );
        safeSet(window.localStorage, CACHE_TOTAL_KEY, String(displayTotal));
        safeSet(window.localStorage, CACHE_DAILY_KEY, JSON.stringify({ day: jstDay, val: displayToday }));
        if (shouldIncrement) {
          safeSet(window.sessionStorage, SESSION_FLAG, "1");
        }
      })
      .catch(() => {
        applyFallback();
      });
  }

  window.initBuzzwordVisitorCounter = initVisitorCounter;
})();
