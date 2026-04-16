/* ============================================================
   chatbot.js — FAQチャットボット
   - ルールベースのキーワードマッチでFAQに応答
   - 自由入力とクイック選択ボタンの両方に対応
   - マッチしない場合はお問い合わせフォームへ誘導
   ============================================================ */

(() => {
  'use strict';

  // DOM 参照
  const toggleBtn = document.getElementById('chatbotToggle');
  const windowEl = document.getElementById('chatbotWindow');
  const closeBtn = document.getElementById('chatbotClose');
  const messagesEl = document.getElementById('chatbotMessages');
  const quickEl = document.getElementById('chatbotQuick');
  const formEl = document.getElementById('chatbotForm');
  const inputEl = document.getElementById('chatbotInput');

  if (!toggleBtn || !windowEl || !messagesEl || !quickEl || !formEl || !inputEl) return;

  // FAQデータ（fetch失敗時のフォールバック用）
  const FALLBACK_FAQ = {
    categories: [
      { id: 'service', label: 'サービス' },
      { id: 'price', label: '料金' },
      { id: 'delivery', label: '導入' }
    ],
    faqs: [
      {
        id: 1,
        category: 'service',
        question: 'どのような企業向けですか？',
        answer: 'スタートアップから大企業まで、あらゆる規模の企業にAI活用をご支援しています。',
        keywords: ['企業', '規模']
      }
    ]
  };

  let faqData = FALLBACK_FAQ;

  // ------------------------------------------------------------
  // ユーティリティ
  // ------------------------------------------------------------

  /** HTMLエスケープ */
  const escapeHtml = (str) =>
    String(str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));

  /** メッセージを追加（bot / user） */
  const addMessage = (text, type = 'bot', { html = false } = {}) => {
    const el = document.createElement('div');
    el.className = `msg ${type}`;
    if (html) {
      el.innerHTML = text; // 呼び出し側で信頼できる HTML のみ渡す
    } else {
      el.textContent = text;
    }
    messagesEl.appendChild(el);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return el;
  };

  /** タイピングインジケーターを表示 */
  const showTyping = () => {
    const el = document.createElement('div');
    el.className = 'msg typing';
    el.innerHTML = '<span></span><span></span><span></span>';
    messagesEl.appendChild(el);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return el;
  };

  /** 指定ミリ秒後にコールバック実行する Promise */
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /** ボットの返答を自然なテンポで表示 */
  const botReply = async (text, { html = false } = {}) => {
    const typing = showTyping();
    await wait(600 + Math.random() * 400);
    typing.remove();
    addMessage(text, 'bot', { html });
  };

  // ------------------------------------------------------------
  // クイック選択ボタンの描画
  // ------------------------------------------------------------

  /** カテゴリ選択ボタンを描画 */
  const renderCategoryButtons = () => {
    quickEl.innerHTML = '';
    faqData.categories.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-btn';
      btn.textContent = cat.label;
      btn.addEventListener('click', () => handleCategorySelect(cat.id, cat.label));
      quickEl.appendChild(btn);
    });
  };

  /** 特定カテゴリの質問ボタンを描画 */
  const renderQuestionButtons = (categoryId) => {
    quickEl.innerHTML = '';
    const questions = faqData.faqs.filter((f) => f.category === categoryId);
    questions.forEach((faq) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-btn';
      btn.textContent = faq.question;
      btn.addEventListener('click', () => handleQuestionSelect(faq));
      quickEl.appendChild(btn);
    });
    // カテゴリに戻るボタン
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'quick-btn';
    backBtn.textContent = '← カテゴリに戻る';
    backBtn.addEventListener('click', () => {
      addMessage('カテゴリを選び直すよ', 'user');
      renderCategoryButtons();
    });
    quickEl.appendChild(backBtn);
  };

  // ------------------------------------------------------------
  // ハンドラ
  // ------------------------------------------------------------

  /** カテゴリを選択した時の処理 */
  const handleCategorySelect = async (categoryId, label) => {
    addMessage(label, 'user');
    await botReply(`「${label}」に関するよくあるご質問はこちらです。気になるものを選んでください。`);
    renderQuestionButtons(categoryId);
  };

  /** 個別の質問を選択した時の処理 */
  const handleQuestionSelect = async (faq) => {
    addMessage(faq.question, 'user');
    await botReply(faq.answer);
    // 再度カテゴリ選択へ戻す
    setTimeout(() => {
      addMessage('他にご質問はありますか？', 'bot');
      renderCategoryButtons();
    }, 400);
  };

  // ------------------------------------------------------------
  // キーワードマッチング（自由入力用）
  // ------------------------------------------------------------

  /** 入力文とFAQのキーワードのマッチスコアを計算 */
  const matchFaq = (userText) => {
    const normalized = userText.toLowerCase();
    let best = null;
    let bestScore = 0;

    for (const faq of faqData.faqs) {
      let score = 0;
      // キーワードマッチ
      for (const kw of faq.keywords) {
        if (normalized.includes(kw.toLowerCase())) {
          score += kw.length; // 長いキーワードほど重み大
        }
      }
      // 質問文の部分一致も加点
      if (normalized.length >= 3 && faq.question.toLowerCase().includes(normalized)) {
        score += 5;
      }
      if (score > bestScore) {
        bestScore = score;
        best = faq;
      }
    }
    // 閾値以上のスコアでなければマッチなしとする
    return bestScore >= 2 ? best : null;
  };

  /** 自由入力された質問を処理 */
  const handleFreeInput = async (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    addMessage(trimmed, 'user');
    const match = matchFaq(trimmed);

    if (match) {
      await botReply(match.answer);
      setTimeout(() => {
        addMessage('他にご質問があれば、下のボタンからお選びください。', 'bot');
        renderCategoryButtons();
      }, 400);
    } else {
      // ノーマッチ → お問い合わせフォームへ誘導
      await botReply(
        'ご質問ありがとうございます。より正確にお答えするため、<a href="#contact" data-chatbot-close="true">お問い合わせフォーム</a>からご連絡いただけますと幸いです。',
        { html: true }
      );
      setTimeout(() => renderCategoryButtons(), 400);
    }
  };

  // ------------------------------------------------------------
  // ウィンドウの開閉
  // ------------------------------------------------------------

  let hasInitialized = false;

  /** チャットウィンドウを開く */
  const openWindow = () => {
    windowEl.classList.add('is-open');
    windowEl.setAttribute('aria-hidden', 'false');
    toggleBtn.classList.add('is-active');
    toggleBtn.setAttribute('aria-expanded', 'true');
    toggleBtn.setAttribute('aria-label', 'チャットボットを閉じる');

    // 初回オープン時にウェルカムメッセージを表示
    if (!hasInitialized) {
      hasInitialized = true;
      initializeChat();
    }
    // 少し遅らせてフォーカス（スマホでキーボード即出現を避けるためモバイルは入力欄にフォーカスしない）
    if (window.innerWidth >= 768) {
      setTimeout(() => inputEl.focus(), 300);
    }
  };

  /** チャットウィンドウを閉じる */
  const closeWindow = () => {
    windowEl.classList.remove('is-open');
    windowEl.setAttribute('aria-hidden', 'true');
    toggleBtn.classList.remove('is-active');
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.setAttribute('aria-label', 'チャットボットを開く');
  };

  /** 初回オープン時のウェルカム処理 */
  const initializeChat = async () => {
    await botReply('こんにちは！ Aurora AI Consultingのサポートボットです。🎉');
    await botReply('よくあるご質問のカテゴリからお選びいただくか、下の入力欄から直接ご質問ください。');
    renderCategoryButtons();
  };

  // ------------------------------------------------------------
  // イベント登録
  // ------------------------------------------------------------

  toggleBtn.addEventListener('click', () => {
    if (windowEl.classList.contains('is-open')) {
      closeWindow();
    } else {
      openWindow();
    }
  });

  closeBtn?.addEventListener('click', closeWindow);

  // 入力フォーム送信
  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = inputEl.value;
    inputEl.value = '';
    handleFreeInput(value);
  });

  // メッセージ内の「お問い合わせフォーム」リンクがクリックされたらウィンドウを閉じる
  messagesEl.addEventListener('click', (e) => {
    const target = e.target;
    if (target instanceof HTMLElement && target.dataset.chatbotClose === 'true') {
      closeWindow();
    }
  });

  // Escキーで閉じる
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && windowEl.classList.contains('is-open')) {
      closeWindow();
    }
  });

  // ------------------------------------------------------------
  // FAQ データの読み込み
  // ------------------------------------------------------------
  const loadFaq = async () => {
    try {
      const res = await fetch('assets/data/faq.json');
      if (!res.ok) throw new Error('faq.json 取得失敗');
      faqData = await res.json();
    } catch (err) {
      // file:// プロトコルでは fetch が失敗するため、その場合はフォールバックを使用
      console.warn('FAQ取得に失敗したためフォールバックデータを使用します:', err);
      faqData = FALLBACK_FAQ;
    }
  };
  loadFaq();
})();
