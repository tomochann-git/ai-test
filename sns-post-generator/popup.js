// ============================================================
// popup.js — 拡張機能ポップアップのロジック
// ============================================================

document.addEventListener("DOMContentLoaded", async () => {
  const statusDot   = document.getElementById("status-dot");
  const statusLabel = document.getElementById("status-label");
  const statusDesc  = document.getElementById("status-desc");
  const subtitle    = document.getElementById("popup-subtitle");
  const btnOptions  = document.getElementById("btn-options");

  // APIキー設定状況を確認
  const storage = await chrome.storage.sync.get(["apiKey", "provider"]);
  const hasKey = !!(storage.apiKey && storage.apiKey.trim());
  const provider = storage.provider || "gemini";
  const providerLabel = provider === "openai" ? "OpenAI" : "Gemini";

  if (hasKey) {
    statusDot.className   = "status-dot ok";
    statusLabel.textContent = "APIキー設定済み ✓";
    statusDesc.textContent  = `${providerLabel} API で利用可能です。テキストを選択して右クリックしてください。`;
    subtitle.textContent    = "準備完了";
    btnOptions.textContent  = "⚙️ 設定を変更する";
  } else {
    statusDot.className   = "status-dot error";
    statusLabel.textContent = "APIキー未設定";
    statusDesc.textContent  = "利用を開始するにはAPIキーの設定が必要です。";
    subtitle.textContent    = "設定が必要です";
  }

  // オプションページを開く
  btnOptions.addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
    window.close();
  });
});
