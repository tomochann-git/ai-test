// ============================================================
// options.js — オプションページのロジック
// ============================================================

const API_KEY_LINKS = {
  gemini: "https://aistudio.google.com/apikey",
  openai: "https://platform.openai.com/api-keys",
};

document.addEventListener("DOMContentLoaded", async () => {
  // 要素取得
  const providerRadios  = document.querySelectorAll('input[name="provider"]');
  const cardGemini      = document.getElementById("card-gemini");
  const cardOpenai      = document.getElementById("card-openai");
  const apiKeyInput     = document.getElementById("api-key");
  const toggleKeyBtn    = document.getElementById("toggle-key");
  const apiKeyLink      = document.getElementById("api-key-link");
  const postCountSelect = document.getElementById("post-count");
  const languageSelect  = document.getElementById("language");
  const btnSave         = document.getElementById("btn-save");
  const toast           = document.getElementById("toast");

  // ============================================================
  // 保存済み設定をロード
  // ============================================================
  const storage = await chrome.storage.sync.get([
    "apiKey",
    "provider",
    "postCount",
    "language",
  ]);

  const savedProvider = storage.provider || "gemini";
  const savedApiKey   = storage.apiKey   || "";
  const savedCount    = storage.postCount || "3";
  const savedLang     = storage.language  || "ja";

  // プロバイダーのラジオを設定
  providerRadios.forEach((radio) => {
    if (radio.value === savedProvider) radio.checked = true;
  });
  updateProviderUI(savedProvider);

  apiKeyInput.value          = savedApiKey;
  postCountSelect.value      = savedCount;
  languageSelect.value       = savedLang;

  // ============================================================
  // プロバイダー切替
  // ============================================================
  providerRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      updateProviderUI(radio.value);
      // APIキーをクリア（プロバイダー変更時）
      apiKeyInput.value = "";
    });
  });

  function updateProviderUI(provider) {
    cardGemini.classList.toggle("selected", provider === "gemini");
    cardOpenai.classList.toggle("selected", provider === "openai");
    apiKeyLink.href = API_KEY_LINKS[provider] || "#";
    apiKeyLink.textContent =
      provider === "gemini"
        ? "🔗 Google AI Studio でAPIキーを取得 →"
        : "🔗 OpenAI Platform でAPIキーを取得 →";
  }

  // ============================================================
  // APIキーの表示/非表示トグル
  // ============================================================
  let keyVisible = false;
  toggleKeyBtn.addEventListener("click", () => {
    keyVisible = !keyVisible;
    apiKeyInput.type = keyVisible ? "text" : "password";
    toggleKeyBtn.textContent = keyVisible ? "🙈" : "👁️";
    toggleKeyBtn.title = keyVisible ? "非表示にする" : "表示する";
  });

  // ============================================================
  // 設定を保存
  // ============================================================
  btnSave.addEventListener("click", async () => {
    const provider  = document.querySelector('input[name="provider"]:checked')?.value || "gemini";
    const apiKey    = apiKeyInput.value.trim();
    const postCount = postCountSelect.value;
    const language  = languageSelect.value;

    // バリデーション
    if (!apiKey) {
      showToast("⚠️ APIキーを入力してください", "error");
      apiKeyInput.focus();
      return;
    }

    if (apiKey.length < 20) {
      showToast("⚠️ APIキーが短すぎます。正しいキーを入力してください", "error");
      apiKeyInput.focus();
      return;
    }

    // 保存
    await chrome.storage.sync.set({ apiKey, provider, postCount, language });
    showToast("✅ 設定を保存しました");
    console.log("[SNS Generator] Settings saved:", { provider, postCount, language });
  });

  // ============================================================
  // トースト表示
  // ============================================================
  function showToast(message, type = "success") {
    toast.textContent = message;
    toast.className = type === "error" ? "error" : "";
    toast.classList.add("show");
    setTimeout(() => {
      toast.classList.remove("show");
    }, 3000);
  }
});

// ============================================================
// background.js への「オプションページを開く」リクエスト処理
// ============================================================
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "OPEN_OPTIONS") {
    chrome.runtime.openOptionsPage();
  }
});
