# ✨ SNS投稿文ジェネレーター

Webページ上のテキストを選択するだけで、X（Twitter）向けのSNS投稿文とハッシュタグをAIが自動生成するChrome拡張機能です。

## 🚀 主な機能

- **右クリックから即生成** — テキストを選択して右クリックするだけで投稿文を生成
- **デュアルAI対応** — Google Gemini / OpenAI GPT-4o-mini を選択可能
- **3パターン生成** — カジュアル・プロフェッショナル・インパクト重視のトーン
- **自動ハッシュタグ** — 内容に合ったハッシュタグを3〜5個自動生成
- **140文字カウンター** — Twitter制限に合わせたリアルタイムカウント
- **Xダイレクト投稿** — 生成した投稿文をそのままXに投稿可能
- **グラスモーフィズムUI** — ダークモード×モダンデザインのモーダル表示

## 📂 ファイル構成

```
sns-post-generator/
├── manifest.json        # 拡張機能の設定（Manifest V3）
├── background.js        # Service Worker（AI API呼び出し）
├── content.js           # コンテンツスクリプト（モーダルUI表示）
├── popup.html           # ポップアップUI
├── popup.js             # ポップアップロジック
├── options.html         # 設定ページUI
├── options.js           # 設定ページロジック
├── generate-icons.js    # アイコン生成スクリプト（Node.js）
├── styles/
│   └── modal.css        # モーダルスタイル
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

## 🛠️ インストール方法

1. ChromeブラウザでURL欄に `chrome://extensions` と入力
2. 右上の「デベロッパーモード」をONにする
3. 「パッケージ化されていない拡張機能を読み込む」をクリック
4. この `sns-post-generator` フォルダを選択

## ⚙️ 設定

1. 拡張機能のアイコンをクリック
2. 「APIキーを設定する」ボタンをクリック
3. 使用するAIプロバイダーを選択（Gemini推奨・無料枠あり）
4. APIキーを入力して「設定を保存する」

### APIキーの取得先

- **Google Gemini**: [Google AI Studio](https://aistudio.google.com/apikey)
- **OpenAI**: [OpenAI Platform](https://platform.openai.com/api-keys)

## 📖 使い方

1. Webページ上で投稿したいテキストを選択
2. 右クリック →「✨ SNS投稿文を生成」をクリック
3. AIが投稿文を生成するまで少し待つ
4. 3パターンの投稿文から好みのものを選んで「コピー」または「Xで投稿」

## 🧰 技術スタック

- Chrome Extensions Manifest V3
- Vanilla JavaScript
- Google Gemini API (`gemini-2.0-flash`)
- OpenAI API (`gpt-4o-mini`)
- CSS（グラスモーフィズム × ダークモード）
