// ============================================================
// content.js — コンテンツスクリプト
// background.js からメッセージを受け取り、モーダルUIを表示する
// ============================================================

(function () {
  "use strict";

  // 既存のモーダルを削除する関数
  function removeModal() {
    const existing = document.getElementById("sns-generator-overlay");
    if (existing) existing.remove();
  }

  // トーンに対応するアイコンとクラスを返す
  function getToneStyle(index) {
    const styles = [
      { icon: "😊", cls: "sns-tone-1" },
      { icon: "💼", cls: "sns-tone-2" },
      { icon: "🔥", cls: "sns-tone-3" },
    ];
    return styles[index] || styles[0];
  }

  // 文字数に応じたクラスを返す
  function getCharCountClass(count) {
    if (count <= 120) return "sns-charcount-ok";
    if (count <= 140) return "sns-charcount-warn";
    return "sns-charcount-over";
  }

  // ============================================================
  // ローディングモーダルを表示
  // ============================================================
  function showLoading(originalText) {
    removeModal();

    const overlay = document.createElement("div");
    overlay.id = "sns-generator-overlay";
    overlay.innerHTML = `
      <div id="sns-generator-modal" role="dialog" aria-modal="true" aria-label="SNS投稿文を生成中">
        <div id="sns-generator-header">
          <div id="sns-generator-header-left">
            <div id="sns-generator-logo">✨</div>
            <div>
              <p id="sns-generator-title">SNS投稿文ジェネレーター</p>
              <p id="sns-generator-subtitle">Powered by AI</p>
            </div>
          </div>
          <button id="sns-generator-close" aria-label="閉じる" title="閉じる">✕</button>
        </div>
        <div id="sns-generator-body">
          <div id="sns-generator-loading">
            <div class="sns-spinner"></div>
            <p class="sns-loading-text">AIが投稿文を生成中...<br>少々お待ちください</p>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    bindCloseHandlers(overlay);
  }

  // ============================================================
  // 結果モーダルを表示
  // ============================================================
  function showResult(result, originalText) {
    removeModal();

    const overlay = document.createElement("div");
    overlay.id = "sns-generator-overlay";

    // 投稿カードのHTML生成
    const cardsHTML = result.posts
      .map((post, i) => {
        const toneStyle = getToneStyle(i);
        const fullText = post.text + " " + (post.hashtags || []).join(" ");
        const charCount = fullText.length;
        const charClass = getCharCountClass(charCount);

        const hashtagsHTML = (post.hashtags || [])
          .map(
            (tag) =>
              `<span class="sns-hashtag" title="${tag}をクリップボードにコピー" data-tag="${escapeAttr(tag)}">${escapeHtml(tag)}</span>`
          )
          .join("");

        // ツイートインテントURL
        const tweetText = encodeURIComponent(post.text + "\n" + (post.hashtags || []).join(" "));
        const tweetUrl = `https://x.com/intent/tweet?text=${tweetText}`;

        return `
          <div class="sns-post-card">
            <span class="sns-post-tone ${toneStyle.cls}">${toneStyle.icon} ${escapeHtml(post.tone)}</span>
            <p class="sns-post-text" id="sns-post-text-${i}">${escapeHtml(post.text)}</p>
            <p class="sns-post-charcount ${charClass}">📝 ${charCount} / 140 文字</p>
            <div class="sns-post-hashtags">${hashtagsHTML}</div>
            <div class="sns-post-actions">
              <button class="sns-btn sns-btn-copy" data-index="${i}" data-text="${escapeAttr(post.text)}" data-hashtags="${escapeAttr((post.hashtags || []).join(" "))}">
                📋 コピー
              </button>
              <a class="sns-btn sns-btn-tweet" href="${tweetUrl}" target="_blank" rel="noopener noreferrer">
                𝕏 Xで投稿
              </a>
            </div>
          </div>
        `;
      })
      .join("");

    // 要約テキスト
    const summaryHTML = result.summary
      ? `<div id="sns-generator-summary">
          <span id="sns-generator-summary-icon">💡</span>
          <p id="sns-generator-summary-text">${escapeHtml(result.summary)}</p>
        </div>`
      : "";

    overlay.innerHTML = `
      <div id="sns-generator-modal" role="dialog" aria-modal="true" aria-label="SNS投稿文生成結果">
        <div id="sns-generator-header">
          <div id="sns-generator-header-left">
            <div id="sns-generator-logo">✨</div>
            <div>
              <p id="sns-generator-title">SNS投稿文ジェネレーター</p>
              <p id="sns-generator-subtitle">${result.posts.length}パターン生成しました</p>
            </div>
          </div>
          <button id="sns-generator-close" aria-label="閉じる" title="閉じる">✕</button>
        </div>
        <div id="sns-generator-body">
          ${summaryHTML}
          <p class="sns-generator-section-label">投稿文を選んでください</p>
          ${cardsHTML}
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    bindCloseHandlers(overlay);
    bindCopyButtons(overlay);
    bindHashtagButtons(overlay);
  }

  // ============================================================
  // エラーモーダルを表示
  // ============================================================
  function showError(errorMsg) {
    removeModal();

    const isApiKeyError = errorMsg.includes("APIキーが設定されていません");

    const overlay = document.createElement("div");
    overlay.id = "sns-generator-overlay";
    overlay.innerHTML = `
      <div id="sns-generator-modal" role="dialog" aria-modal="true" aria-label="エラー">
        <div id="sns-generator-header">
          <div id="sns-generator-header-left">
            <div id="sns-generator-logo">✨</div>
            <div>
              <p id="sns-generator-title">SNS投稿文ジェネレーター</p>
              <p id="sns-generator-subtitle">エラーが発生しました</p>
            </div>
          </div>
          <button id="sns-generator-close" aria-label="閉じる" title="閉じる">✕</button>
        </div>
        <div id="sns-generator-body">
          <div id="sns-generator-error">
            <span id="sns-generator-error-icon">⚠️</span>
            <p id="sns-generator-error-msg">${escapeHtml(errorMsg)}</p>
            ${
              isApiKeyError
                ? `<p id="sns-generator-error-hint">拡張機能のアイコンをクリックして設定ページを開いてください</p>
                   <button class="sns-btn-options" id="sns-open-options">⚙️ 設定を開く</button>`
                : `<p id="sns-generator-error-hint">しばらく待ってから再度お試しください</p>`
            }
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    bindCloseHandlers(overlay);

    const optBtn = overlay.querySelector("#sns-open-options");
    if (optBtn) {
      optBtn.addEventListener("click", () => {
        chrome.runtime.sendMessage({ type: "OPEN_OPTIONS" });
        removeModal();
      });
    }
  }

  // ============================================================
  // イベントバインド
  // ============================================================
  function bindCloseHandlers(overlay) {
    // 閉じるボタン
    const closeBtn = overlay.querySelector("#sns-generator-close");
    if (closeBtn) closeBtn.addEventListener("click", removeModal);

    // オーバーレイ背景クリックで閉じる
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) removeModal();
    });

    // Escキーで閉じる
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        removeModal();
        document.removeEventListener("keydown", onKeyDown);
      }
    };
    document.addEventListener("keydown", onKeyDown);
  }

  function bindCopyButtons(overlay) {
    overlay.querySelectorAll(".sns-btn-copy").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const text = btn.dataset.text || "";
        const hashtags = btn.dataset.hashtags || "";
        const fullText = hashtags ? `${text}\n${hashtags}` : text;

        try {
          await navigator.clipboard.writeText(fullText);
          const original = btn.innerHTML;
          btn.innerHTML = "✅ コピーしました";
          btn.classList.add("sns-btn-copied");
          setTimeout(() => {
            btn.innerHTML = original;
            btn.classList.remove("sns-btn-copied");
          }, 2000);
        } catch (e) {
          console.error("[SNS Generator] Clipboard write failed:", e);
        }
      });
    });
  }

  function bindHashtagButtons(overlay) {
    overlay.querySelectorAll(".sns-hashtag").forEach((tag) => {
      tag.addEventListener("click", async () => {
        const text = tag.dataset.tag || tag.textContent;
        try {
          await navigator.clipboard.writeText(text);
          const original = tag.textContent;
          tag.textContent = "✅ コピー";
          setTimeout(() => {
            tag.textContent = original;
          }, 1500);
        } catch (e) {}
      });
    });
  }

  // ============================================================
  // ユーティリティ：XSS対策
  // ============================================================
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeAttr(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;");
  }

  // ============================================================
  // background.js からのメッセージ受信
  // ============================================================
  chrome.runtime.onMessage.addListener((message) => {
    switch (message.type) {
      case "SNS_GENERATOR_LOADING":
        showLoading(message.text);
        break;
      case "SNS_GENERATOR_RESULT":
        showResult(message.result, message.originalText);
        break;
      case "SNS_GENERATOR_ERROR":
        showError(message.error);
        break;
      default:
        break;
    }
  });
})();
