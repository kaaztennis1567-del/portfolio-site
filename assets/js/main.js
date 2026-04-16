/* ============================================================
   main.js — サイト共通の振る舞い
   - ヘッダーのスクロール連動
   - モバイルメニューの開閉
   - スクロールに応じたフェードイン（Intersection Observer）
   - ニュースカードの動的描画
   - お問い合わせフォームのダミー送信
   ============================================================ */

(() => {
  'use strict';

  // ------------------------------------------------------------
  // ヘッダー：スクロール量に応じて背景を変える
  // ------------------------------------------------------------
  const header = document.getElementById('siteHeader');
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ------------------------------------------------------------
  // モバイルメニューの開閉
  // ------------------------------------------------------------
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobileNav');

  const closeMobileNav = () => {
    if (!hamburger || !mobileNav) return;
    hamburger.classList.remove('is-open');
    hamburger.setAttribute('aria-expanded', 'false');
    mobileNav.classList.remove('is-open');
    mobileNav.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-nav-open');
  };

  if (hamburger && mobileNav) {
    hamburger.addEventListener('click', () => {
      const isOpen = hamburger.classList.toggle('is-open');
      hamburger.setAttribute('aria-expanded', String(isOpen));
      mobileNav.classList.toggle('is-open', isOpen);
      mobileNav.setAttribute('aria-hidden', String(!isOpen));
      document.body.classList.toggle('is-nav-open', isOpen);
      if (isOpen) {
        hamburger.setAttribute('aria-label', 'メニューを閉じる');
      } else {
        hamburger.setAttribute('aria-label', 'メニューを開く');
      }
    });

    // モバイルメニュー内のリンクをタップしたら閉じる
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileNav);
    });
  }

  // Escキーでモバイルメニューを閉じる
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMobileNav();
  });

  // ------------------------------------------------------------
  // スクロールフェードイン（Intersection Observer）
  // ------------------------------------------------------------
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length > 0) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    // Intersection Observer 未対応時は即時表示
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // ------------------------------------------------------------
  // ニュースカードの動的描画（news.json から読み込む）
  // ------------------------------------------------------------
  const newsGrid = document.getElementById('newsGrid');

  /** 日付を日本語表記に変換（例: 2026-04-10 → 2026.04.10） */
  const formatDate = (iso) => {
    const [y, m, d] = iso.split('-');
    return `${y}.${m}.${d}`;
  };

  /** HTMLエスケープ（XSS防止） */
  const escapeHtml = (str) =>
    String(str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));

  /** ニュースカードのHTMLを生成 */
  const renderNews = (items) => {
    if (!newsGrid) return;
    newsGrid.innerHTML = items
      .map(
        (item) => `
        <article class="news-card reveal">
          <div class="news-meta">
            <time class="news-date" datetime="${escapeHtml(item.date)}">${formatDate(item.date)}</time>
            <span class="news-category">${escapeHtml(item.category)}</span>
          </div>
          <h3 class="news-title">${escapeHtml(item.title)}</h3>
          <p class="news-excerpt">${escapeHtml(item.excerpt)}</p>
        </article>
      `
      )
      .join('');

    // 後から追加した .reveal 要素も監視対象に追加
    const latestReveal = newsGrid.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      latestReveal.forEach((el) => io.observe(el));
    } else {
      latestReveal.forEach((el) => el.classList.add('is-visible'));
    }
  };

  /** ニュースデータを fetch で取得 */
  const loadNews = async () => {
    if (!newsGrid) return;
    try {
      const res = await fetch('assets/data/news.json');
      if (!res.ok) throw new Error('news.json 取得失敗');
      const data = await res.json();
      renderNews(data);
    } catch (err) {
      // fetch はローカルファイル(file://)だと失敗することがあるため、
      // その場合はフォールバックでダミー表示する
      console.warn('ニュース取得に失敗したためフォールバック表示します:', err);
      renderNews([
        {
          id: 0,
          date: '2026-04-10',
          category: 'お知らせ',
          title: 'ニュースをJSONから読み込むには、ローカルサーバー経由でアクセスしてください',
          excerpt: '例）プロジェクトルートで "python3 -m http.server 8080" を実行し、http://localhost:8080 を開いてください。'
        }
      ]);
    }
  };
  loadNews();

  // ------------------------------------------------------------
  // お問い合わせフォーム（ダミー送信）
  // ------------------------------------------------------------
  const contactForm = document.getElementById('contactForm');
  const formNote = document.getElementById('formNote');

  if (contactForm && formNote) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      // 必須項目のチェック
      const required = contactForm.querySelectorAll('[required]');
      for (const field of required) {
        if (!field.value.trim()) {
          formNote.textContent = `※ ${field.previousElementSibling?.textContent?.replace('*', '').trim() ?? '未入力'} を入力してください。`;
          formNote.style.color = 'var(--color-secondary)';
          field.focus();
          return;
        }
      }

      // メール形式の簡易チェック
      const email = contactForm.querySelector('[name="email"]');
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
        formNote.textContent = '※ メールアドレスの形式が正しくありません。';
        formNote.style.color = 'var(--color-secondary)';
        email.focus();
        return;
      }

      // ダミー送信（実運用ではここで API / メール送信 / フォームサービス連携）
      formNote.style.color = 'var(--color-primary)';
      formNote.textContent = '送信中…';
      setTimeout(() => {
        formNote.textContent = '✓ お問い合わせを受け付けました。2営業日以内にご返信いたします。';
        contactForm.reset();
      }, 800);
    });
  }

  // ------------------------------------------------------------
  // アンカーリンクのスムーススクロール（ヘッダー分のオフセットを考慮）
  // ------------------------------------------------------------
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const headerOffset = header ? header.offsetHeight : 0;
      const top = target.getBoundingClientRect().top + window.scrollY - headerOffset + 1;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
})();
