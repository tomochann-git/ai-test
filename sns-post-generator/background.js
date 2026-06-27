// ============================================================
// background.js — Service Worker
// コンテキストメニューの登録・AI API呼び出し・結果の送信
// ============================================================

const MENU_ID = "sns-post-generator";

// --- コンテキストメニューの登録 ---
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "✨ SNS投稿文を生成",
    contexts: ["selection"],
  });
  console.log("[SNS Generator] Context menu registered.");
});

// --- メニュークリック時の処理 ---
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID) return;

  const selectedText = info.selectionText?.trim();
  if (!selectedText) return;

  // ローディング表示をコンテンツスクリプトに通知
  try {
    await chrome.tabs.sendMessage(tab.id, {
      type: "SNS_GENERATOR_LOADING",
      text: selectedText,
    });
  } catch (e) {
    console.error("[SNS Generator] Failed to send loading message:", e);
  }

  // ストレージからAPIキーとプロバイダーを取得
  const storage = await chrome.storage.sync.get([
    "apiKey",
    "provider",
    "postCount",
    "language",
  ]);

  const apiKey = storage.apiKey || "";
  const provider = storage.provider || "gemini";
  const postCount = parseInt(storage.postCount || "3", 10);
  const language = storage.language || "ja";

  if (!apiKey) {
    await chrome.tabs.sendMessage(tab.id, {
      type: "SNS_GENERATOR_ERROR",
      error: "APIキーが設定されていません。拡張機能のオプションページからAPIキーを設定してください。",
    });
    return;
  }

  try {
    let result;
    if (provider === "openai") {
      result = await callOpenAI(selectedText, apiKey, postCount, language);
    } else {
      result = await callGemini(selectedText, apiKey, postCount, language);
    }

    await chrome.tabs.sendMessage(tab.id, {
      type: "SNS_GENERATOR_RESULT",
      result: result,
      originalText: selectedText,
    });
  } catch (error) {
    console.error("[SNS Generator] API call failed:", error);
    await chrome.tabs.sendMessage(tab.id, {
      type: "SNS_GENERATOR_ERROR",
      error: `生成に失敗しました: ${error.message}`,
    });
  }
});

// ============================================================
// プロンプト生成
// ============================================================
function buildPrompt(text, postCount, language) {
  const langInstruction =
    language === "ja"
      ? "日本語"
      : language === "en"
      ? "英語"
      : "日本語（必要に応じて英語も可）";

  const tones =
    postCount >= 3
      ? ["カジュアル・親しみやすい", "プロフェッショナル・知的", "インパクト重視・バズ狙い"]
      : postCount === 2
      ? ["カジュアル・親しみやすい", "プロフェッショナル・知的"]
      : ["カジュアル・親しみやすい"];

  return `あなたはSNSマーケティングの専門家です。以下のテキストを分析し、X（Twitter）向けの投稿文を生成してください。

【制約】
- 各投稿文は140文字以内（${langInstruction}）
- 絵文字を適切に使用して視覚的に魅力的にする
- 読者の興味・関心を引く書き方
- 各投稿文に3〜5個の関連ハッシュタグを付ける
- トーンのバリエーションを持たせる

【元テキスト】
${text}

【出力形式】
必ず以下のJSON形式のみで返答してください。他のテキストは含めないこと：
{
  "summary": "元テキストの要約（50文字以内）",
  "posts": [
    ${tones
      .map(
        (tone, i) => `{
      "id": ${i + 1},
      "tone": "${tone}",
      "text": "投稿文（140文字以内）",
      "hashtags": ["#ハッシュタグ1", "#ハッシュタグ2", "#ハッシュタグ3"]
    }`
      )
      .join(",\n    ")}
  ]
}`;
}

// ============================================================
// Google Gemini API 呼び出し
// ============================================================
async function callGemini(text, apiKey, postCount, language) {
  const prompt = buildPrompt(text, postCount, language);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.9,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048,
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Gemini API エラー (${response.status}): ${errBody}`);
  }

  const data = await response.json();
  const rawText =
    data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

  return parseAIResponse(rawText);
}

// ============================================================
// OpenAI API 呼び出し
// ============================================================
async function callOpenAI(text, apiKey, postCount, language) {
  const prompt = buildPrompt(text, postCount, language);
  const url = "https://api.openai.com/v1/chat/completions";

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.9,
      max_tokens: 2048,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`OpenAI API エラー (${response.status}): ${errBody}`);
  }

  const data = await response.json();
  const rawText = data?.choices?.[0]?.message?.content || "";

  return parseAIResponse(rawText);
}

// ============================================================
// AIレスポンスのパース
// ============================================================
function parseAIResponse(rawText) {
  // Markdownコードブロックを除去
  const cleaned = rawText
    .replace(/```json\n?/gi, "")
    .replace(/```\n?/gi, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (!parsed.posts || !Array.isArray(parsed.posts)) {
      throw new Error("Invalid response format");
    }
    return parsed;
  } catch (e) {
    throw new Error("AIの返答をパースできませんでした。再度お試しください。");
  }
}
