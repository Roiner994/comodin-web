import { DEMO_CARDS, BOOK_SAMPLES, type DemoCard } from '../data/demoData';

interface DemoCopy {
  lang: 'es' | 'en';
  saveBtn: string;
  savedBtn: string;
  deckUnit: string;
  deckUnitOne: string;
  wrong: string;
  right: string;
  perfect: string;
  resultPrefix: string;
  scheduled: string;
  audioUnavailable: string;
  tapFlip: string;
  tapBack: string;
  scoreLabel: string;
  tipPrefix: string;
  ratings: { label: string; next: string }[];
}

function normalizeWords(str: string): string[] {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function initFlashcardiaDemo(copy: DemoCopy) {
  const root = document.documentElement;
  const isEs = copy.lang === 'es';
  const cardsById = new Map<string, DemoCard>(DEMO_CARDS.map((c) => [c.id, c]));

  const savedIds = new Set<string>(['turn-down']);
  let activeCardId = 'turn-down';
  let activeAudioBtn: HTMLButtonElement | null = null;
  let audioErrorTimer: number | undefined;
  let heroEqTimer: number | undefined;
  let waveTimer: number | undefined;
  let lastAddedCardId: string | null = null;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function retrigger(el: Element | null | undefined, className: string, clearAfterMs?: number) {
    if (!el) return;
    el.classList.remove(className);
    void (el as HTMLElement).offsetWidth;
    el.classList.add(className);
    if (clearAfterMs) {
      window.setTimeout(() => el.classList.remove(className), clearAfterMs);
    }
  }

  // --- Theme toggle ---
  const themeBtn = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
  themeBtn?.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    retrigger(themeBtn, 'is-theme-switching', 400);
    try {
      localStorage.setItem('fc-theme', next);
    } catch {}
  });

  // --- Header scroll state, progress hairline & scroll-spy ---
  const siteHeader = document.querySelector<HTMLElement>('[data-site-header]');
  const scrollProgress = document.querySelector<HTMLElement>('[data-scroll-progress]');
  let scrollRaf = 0;
  function updateScrollUi() {
    scrollRaf = 0;
    const y = window.scrollY || 0;
    siteHeader?.classList.toggle('is-scrolled', y > 18);
    if (scrollProgress) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, y / maxScroll));
      scrollProgress.style.setProperty('--scroll-pct', pct.toFixed(4));
    }
  }
  window.addEventListener(
    'scroll',
    () => {
      if (!scrollRaf) scrollRaf = window.requestAnimationFrame(updateScrollUi);
    },
    { passive: true }
  );
  updateScrollUi();

  const navSectionLinks = document.querySelectorAll<HTMLAnchorElement>('[data-nav-section]');
  let activeCaptureKey = 'series';
  function setCurrentNav(sectionId: string) {
    navSectionLinks.forEach((link) => {
      const key = link.dataset.navSection;
      const isMatch =
        sectionId === 'capturar'
          ? activeCaptureKey === 'books'
            ? key === 'libros'
            : key === 'capturar'
          : key === sectionId;
      link.classList.toggle('is-current', isMatch);
    });
  }
  if ('IntersectionObserver' in window && navSectionLinks.length > 0) {
    const spySections = ['capturar', 'practicar', 'ritmo', 'faq']
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    const spyObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setCurrentNav(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.05, 0.25, 0.5] }
    );
    spySections.forEach((sec) => spyObserver.observe(sec));
  }

  // --- Ambient animation pause when offscreen or hidden tab ---
  const ambientEls = document.querySelectorAll<HTMLElement>('[data-ambient-watch]');
  if ('IntersectionObserver' in window && ambientEls.length > 0) {
    const ambientObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('is-inview', entry.isIntersecting);
        });
      },
      { threshold: 0.05 }
    );
    ambientEls.forEach((el) => ambientObserver.observe(el));
  } else {
    ambientEls.forEach((el) => el.classList.add('is-inview'));
  }

  document.addEventListener('visibilitychange', () => {
    root.classList.toggle('fc-page-hidden', document.hidden);
  });

  // --- Progressive scroll arrival choreography (content is always visible at rest) ---
  const revealEls = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (!prefersReduced && 'IntersectionObserver' in window && revealEls.length > 0) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-arrived');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: '0px 0px -20px 0px' }
    );
    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.92) {
        revealObserver.observe(el);
      }
    });
  }

  // --- Live equalizer & waveform pulse helpers ---
  const heroEq = document.querySelector<HTMLElement>('[data-hero-eq]');
  const waveBars = document.querySelector<HTMLElement>('[data-wave-bars]');

  function pulseHeroEq(durationMs = 1700) {
    if (!heroEq) return;
    heroEq.classList.add('is-active');
    window.clearTimeout(heroEqTimer);
    heroEqTimer = window.setTimeout(() => heroEq.classList.remove('is-active'), durationMs);
  }

  function pulseWaveBars(durationMs = 1800) {
    if (!waveBars) return;
    waveBars.classList.add('is-speaking-wave');
    window.clearTimeout(waveTimer);
    waveTimer = window.setTimeout(() => waveBars.classList.remove('is-speaking-wave'), durationMs);
  }

  // --- Mobile nav ---
  const navToggle = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
  const navMenu = document.querySelector<HTMLElement>('[data-nav-menu]');
  const setMenu = (open: boolean) => {
    if (!navToggle || !navMenu) return;
    navToggle.setAttribute('aria-expanded', String(open));
    navMenu.classList.toggle('is-open', open);
  };
  navToggle?.addEventListener('click', () => {
    setMenu(!navMenu?.classList.contains('is-open'));
  });
  navMenu?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navMenu?.classList.contains('is-open')) {
      setMenu(false);
      navToggle?.focus();
    }
  });

  // --- Web Speech Audio ---
  const audioStatus = document.querySelector<HTMLElement>('[data-audio-status]');
  function showAudioError() {
    if (!audioStatus) return;
    audioStatus.textContent = copy.audioUnavailable;
    audioStatus.hidden = false;
    window.clearTimeout(audioErrorTimer);
    audioErrorTimer = window.setTimeout(() => {
      audioStatus.hidden = true;
    }, 4500);
  }

  function speakText(text: string, rate = 1, btn?: HTMLButtonElement | null) {
    const isHeroTrigger = Boolean(btn?.closest('[data-hero-stage]'));
    const isPronTrigger = Boolean(btn?.closest('[data-practice-panel="pronunciation"]'));
    if (isHeroTrigger) pulseHeroEq(2200);
    if (isPronTrigger) pulseWaveBars(2400);

    if (!('speechSynthesis' in window)) {
      showAudioError();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      if (activeAudioBtn) {
        activeAudioBtn.classList.remove('is-speaking');
        activeAudioBtn = null;
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = rate;
      const voices = window.speechSynthesis.getVoices();
      const enVoice =
        voices.find((v) => v.lang.startsWith('en-US') && /samantha|google|aria|alex|natural/i.test(v.name)) ||
        voices.find((v) => v.lang.startsWith('en'));
      if (enVoice) utter.voice = enVoice;
      if (btn) {
        activeAudioBtn = btn;
        btn.classList.add('is-speaking');
      }
      const done = () => {
        if (btn) btn.classList.remove('is-speaking');
        if (activeAudioBtn === btn) activeAudioBtn = null;
        if (isHeroTrigger) heroEq?.classList.remove('is-active');
        if (isPronTrigger) waveBars?.classList.remove('is-speaking-wave');
      };
      utter.onend = done;
      utter.onerror = () => {
        done();
        showAudioError();
      };
      window.speechSynthesis.speak(utter);
    } catch {
      showAudioError();
    }
  }

  document.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-speak]');
    if (!btn) return;
    const text = btn.dataset.speak || '';
    const rate = btn.dataset.rate ? parseFloat(btn.dataset.rate) : 1;
    if (text) speakText(text, rate, btn);
  });

  // --- Saved Deck State & Practice Sync ---
  function getActiveCard(): DemoCard {
    return cardsById.get(activeCardId) || DEMO_CARDS[0];
  }

  function updateDeckCounters() {
    const count = savedIds.size;
    const label = count === 1 ? copy.deckUnitOne : copy.deckUnit;
    const savedNames = Array.from(savedIds)
      .map((id) => cardsById.get(id)?.word)
      .filter(Boolean)
      .join(', ');

    document.querySelectorAll<HTMLElement>('[data-deck-count]').forEach((el) => {
      el.textContent = `${count} ${label}`;
    });
    document.querySelectorAll<HTMLElement>('[data-deck-summary]').forEach((el) => {
      el.textContent = savedNames ? `${count} ${label} (${savedNames})` : `${count} ${label}`;
    });
    document.querySelectorAll<HTMLElement>('[data-deck-chips]').forEach((wrap) => {
      wrap.innerHTML = '';
      Array.from(savedIds).forEach((id) => {
        const card = cardsById.get(id);
        if (!card) return;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className =
          'deck-chip' +
          (id === activeCardId ? ' is-active' : '') +
          (id === lastAddedCardId ? ' is-new' : '');
        chip.textContent = card.word;
        chip.addEventListener('click', () => {
          activeCardId = id;
          updateDeckCounters();
          syncPracticeLab(true);
        });
        wrap.appendChild(chip);
      });
    });
    lastAddedCardId = null;

    document.querySelectorAll<HTMLButtonElement>('[data-save-card]').forEach((btn) => {
      const id = btn.dataset.saveCard || '';
      const isSaved = savedIds.has(id);
      btn.classList.toggle('is-saved', isSaved);
      btn.setAttribute('aria-pressed', String(isSaved));
      const textSpan = btn.querySelector<HTMLElement>('[data-save-label]');
      if (textSpan) {
        textSpan.textContent = isSaved ? copy.savedBtn : copy.saveBtn;
      }
    });
  }

  function saveCard(id: string) {
    if (!cardsById.has(id)) return;
    const wasNew = !savedIds.has(id);
    savedIds.add(id);
    activeCardId = id;
    if (wasNew) lastAddedCardId = id;
    updateDeckCounters();
    syncPracticeLab(true);

    document.querySelectorAll<HTMLElement>('[data-deck-count], [data-deck-summary]').forEach((el) => {
      retrigger(el, 'is-count-tick', 380);
    });
    if (wasNew) {
      document.querySelectorAll<HTMLElement>('[data-deck-burst]').forEach((el) => {
        retrigger(el, 'is-bursting', 820);
      });
      retrigger(document.querySelector('[data-hero-practice-link]'), 'is-nudged', 650);
    }
  }

  document.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-save-card]');
    if (!btn) return;
    const id = btn.dataset.saveCard || '';
    if (id) saveCard(id);
  });

  // --- Hero Boss Live "¿Qué dijo?" Scene Cycler ---
  const heroBossCyclerBtn = document.querySelector<HTMLButtonElement>('[data-hero-what-said]');
  const heroTvLine = document.querySelector<HTMLElement>('[data-hero-tv-line]');
  const heroCardPane = document.querySelector<HTMLElement>('[data-hero-card-pane]');
  const heroTelemetry = document.querySelector<HTMLElement>('[data-hero-telemetry]');
  const heroWord = document.querySelector<HTMLElement>('[data-hero-word]');
  const heroIpa = document.querySelector<HTMLElement>('[data-hero-ipa]');
  const heroMeaning = document.querySelector<HTMLElement>('[data-hero-meaning]');
  const heroQuote = document.querySelector<HTMLElement>('[data-hero-quote]');
  const heroSpeakBtn = document.querySelector<HTMLButtonElement>('[data-hero-speak]');
  const heroSaveBtn = document.querySelector<HTMLButtonElement>('[data-hero-save]');
  const heroCycleOrder = ['hang-on', 'turn-down', 'check-out'];
  let heroCycleIdx = 0;

  function renderHeroScene(cardId: string, animate = false) {
    const card = cardsById.get(cardId);
    if (!card) return;
    if (heroTvLine) {
      heroTvLine.textContent = `“${card.sentence}”`;
      if (animate) {
        retrigger(heroTvLine, 'is-revealed', 460);
      }
    }
    if (heroWord) heroWord.textContent = card.word;
    if (heroIpa) heroIpa.textContent = card.ipa;
    if (heroMeaning) heroMeaning.textContent = isEs ? card.meaningEs : card.meaningEn;
    if (heroQuote) heroQuote.textContent = `«${card.sentence}»`;
    if (heroSpeakBtn) heroSpeakBtn.dataset.speak = card.sentence;
    if (heroSaveBtn) heroSaveBtn.dataset.saveCard = card.id;
    if (animate) {
      retrigger(heroCardPane, 'is-swapping', 420);
      retrigger(heroTelemetry, 'is-sweeping', 900);
      pulseHeroEq(1800);
    }
    updateDeckCounters();
  }

  heroBossCyclerBtn?.addEventListener('click', () => {
    heroCycleIdx = (heroCycleIdx + 1) % heroCycleOrder.length;
    const nextId = heroCycleOrder[heroCycleIdx];
    renderHeroScene(nextId, true);
    const card = cardsById.get(nextId);
    if (card) speakText(card.sentence, 1, heroBossCyclerBtn);
  });

  // --- Hero Quick Tabs (for Propuesta B session board) ---
  const heroTabs = document.querySelectorAll<HTMLButtonElement>('[data-hero-tab]');
  const heroPanels = document.querySelectorAll<HTMLElement>('[data-hero-panel]');
  heroTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.heroTab;
      heroTabs.forEach((t) => {
        const active = t.dataset.heroTab === target;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      heroPanels.forEach((panel) => {
        panel.hidden = panel.dataset.heroPanel !== target;
      });
    });
  });

  // --- Capture Source Switcher + Nav Deep-Link Support ---
  const captureTabs = document.querySelectorAll<HTMLButtonElement>('[data-capture-tab]');
  const capturePanels = document.querySelectorAll<HTMLElement>('[data-capture-panel]');
  function activateCaptureTab(target: string) {
    activeCaptureKey = target;
    captureTabs.forEach((t) => {
      const active = t.dataset.captureTab === target;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    capturePanels.forEach((panel) => {
      const isMatch = panel.dataset.capturePanel === target;
      panel.hidden = !isMatch;
      if (isMatch) retrigger(panel, 'is-panel-entering', 320);
    });
  }
  captureTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      if (tab.dataset.captureTab) activateCaptureTab(tab.dataset.captureTab);
    });
  });
  document.querySelectorAll<HTMLAnchorElement>('[data-open-capture]').forEach((link) => {
    link.addEventListener('click', () => {
      const target = link.dataset.openCapture;
      if (target) activateCaptureTab(target);
    });
  });

  // --- Ver tu serie: "¿Qué dijo?" live lines & word sheet ---
  const seriesWhatSaidBtn = document.querySelector<HTMLButtonElement>('[data-what-said-btn]');
  const seriesLinesBox = document.querySelector<HTMLElement>('[data-series-lines]');
  const seriesWordBtns = document.querySelectorAll<HTMLButtonElement>('[data-series-word]');
  const seriesSheetWord = document.querySelector<HTMLElement>('[data-series-sheet-word]');
  const seriesSheetIpa = document.querySelector<HTMLElement>('[data-series-sheet-ipa]');
  const seriesSheetMeaning = document.querySelector<HTMLElement>('[data-series-sheet-meaning]');
  const seriesSheetSpeak = document.querySelector<HTMLButtonElement>('[data-series-sheet-speak]');
  const seriesSheetSave = document.querySelector<HTMLButtonElement>('[data-series-sheet-save]');

  seriesWhatSaidBtn?.addEventListener('click', () => {
    if (seriesLinesBox) {
      seriesLinesBox.classList.remove('is-revealed');
      void seriesLinesBox.offsetWidth;
      seriesLinesBox.classList.add('is-revealed');
    }
    seriesWhatSaidBtn.classList.remove('is-triggered');
    void seriesWhatSaidBtn.offsetWidth;
    seriesWhatSaidBtn.classList.add('is-triggered');
    const card = cardsById.get('turn-down')!;
    speakText(card.sentence, 1, seriesWhatSaidBtn);
  });

  function selectSeriesWord(cardId: string, animate = false) {
    const card = cardsById.get(cardId);
    if (!card) return;
    seriesWordBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.seriesWord === cardId));
    if (seriesSheetWord) seriesSheetWord.textContent = card.word;
    if (seriesSheetIpa) seriesSheetIpa.textContent = card.ipa;
    if (seriesSheetMeaning) seriesSheetMeaning.textContent = isEs ? card.meaningEs : card.meaningEn;
    if (seriesSheetSpeak) seriesSheetSpeak.dataset.speak = card.sentence;
    if (seriesSheetSave) seriesSheetSave.dataset.saveCard = card.id;
    if (animate) retrigger(seriesSheetWord?.closest('.word-sheet-row'), 'is-swapping', 300);
    updateDeckCounters();
  }

  seriesWordBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.seriesWord) selectSeriesWord(btn.dataset.seriesWord, true);
    });
  });

  // --- YouTube Dual Subtitles: Visible / Borroso / Oculto ---
  function setupSubTrack(trackAttr: string, textSelector: string) {
    const buttons = document.querySelectorAll<HTMLButtonElement>(`[data-sub-${trackAttr}]`);
    const textEl = document.querySelector<HTMLElement>(textSelector);
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute(`data-sub-${trackAttr}`) || 'visible';
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        if (textEl) {
          textEl.dataset.subState = mode;
          textEl.classList.remove('is-peeking');
        }
      });
    });
    textEl?.addEventListener('click', () => {
      if (textEl.dataset.subState === 'blur') {
        textEl.classList.toggle('is-peeking');
      }
    });
  }
  setupSubTrack('en', '[data-yt-en]');
  setupSubTrack('es', '[data-yt-es]');

  document.querySelectorAll<HTMLElement>('[data-blur-toggle]').forEach((el) => {
    const toggle = () => el.classList.toggle('is-peeking');
    el.addEventListener('click', toggle);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });
  });

  // --- 20 Books Interactive Chapter Reader ---
  const bookBtns = document.querySelectorAll<HTMLButtonElement>('[data-book-id]');
  const bookTitle = document.querySelector<HTMLElement>('[data-book-title]');
  const bookMeta = document.querySelector<HTMLElement>('[data-book-meta]');
  const bookBefore = document.querySelector<HTMLElement>('[data-book-before]');
  const bookWordBtn = document.querySelector<HTMLButtonElement>('[data-book-word-btn]');
  const bookAfter = document.querySelector<HTMLElement>('[data-book-after]');
  const bookDictWord = document.querySelector<HTMLElement>('[data-book-dict-word]');
  const bookDictIpa = document.querySelector<HTMLElement>('[data-book-dict-ipa]');
  const bookDictMeaning = document.querySelector<HTMLElement>('[data-book-dict-meaning]');
  const bookDictSpeak = document.querySelector<HTMLButtonElement>('[data-book-dict-speak]');
  const bookDictSave = document.querySelector<HTMLButtonElement>('[data-book-dict-save]');
  const bookAudioNormal = document.querySelector<HTMLButtonElement>('[data-book-audio-normal]');
  const bookAudioSlow = document.querySelector<HTMLButtonElement>('[data-book-audio-slow]');

  function renderBook(bookId: string, animate = false) {
    const book = BOOK_SAMPLES.find((b) => b.id === bookId) || BOOK_SAMPLES[0];
    bookBtns.forEach((b) => {
      const active = b.dataset.bookId === book.id;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    const fullLine = `${book.excerptBefore}${book.excerptWord}${book.excerptAfter}`;
    if (bookTitle) bookTitle.textContent = book.title;
    if (bookMeta) {
      bookMeta.textContent = isEs
        ? `${book.author} · Nivel ${book.level} · ${book.chapters} capítulos`
        : `${book.author} · Level ${book.level} · ${book.chapters} chapters`;
    }
    if (bookBefore) bookBefore.textContent = book.excerptBefore;
    if (bookWordBtn) bookWordBtn.textContent = book.excerptWord;
    if (bookAfter) bookAfter.textContent = book.excerptAfter;
    if (bookDictWord) bookDictWord.textContent = book.excerptWord;
    if (bookDictIpa) bookDictIpa.textContent = book.wordIpa;
    if (bookDictMeaning) bookDictMeaning.textContent = isEs ? book.wordMeaningEs : book.wordMeaningEn;
    if (bookDictSpeak) bookDictSpeak.dataset.speak = book.excerptWord;
    if (bookDictSave) bookDictSave.dataset.saveCard = book.cardId;
    if (bookAudioNormal) bookAudioNormal.dataset.speak = fullLine;
    if (bookAudioSlow) bookAudioSlow.dataset.speak = fullLine;
    if (animate) {
      retrigger(bookTitle?.closest('.reader-excerpt'), 'is-swapping', 300);
      retrigger(bookDictWord?.closest('.word-sheet-row'), 'is-swapping', 300);
    }
    updateDeckCounters();
  }

  bookBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.bookId) renderBook(btn.dataset.bookId, true);
    });
  });
  bookWordBtn?.addEventListener('click', () => {
    bookWordBtn.classList.remove('is-pulsed');
    void bookWordBtn.offsetWidth;
    bookWordBtn.classList.add('is-pulsed');
    speakText(bookWordBtn.textContent || '', 1);
  });

  // --- Extension Site Switcher ---
  const extSiteBtns = document.querySelectorAll<HTMLButtonElement>('[data-ext-site]');
  const extSiteBadge = document.querySelector<HTMLElement>('[data-ext-badge]');
  const extLineEn = document.querySelector<HTMLElement>('[data-ext-en]');
  const extLineEs = document.querySelector<HTMLElement>('[data-ext-es]');
  const extWord = document.querySelector<HTMLElement>('[data-ext-word]');
  const extIpa = document.querySelector<HTMLElement>('[data-ext-ipa]');
  const extMeaning = document.querySelector<HTMLElement>('[data-ext-meaning]');
  const extSpeak = document.querySelector<HTMLButtonElement>('[data-ext-speak]');
  const extSave = document.querySelector<HTMLButtonElement>('[data-ext-save]');

  const extPresets: Record<string, { cardId: string; badge: string }> = {
    netflix: { cardId: 'put-off', badge: 'Netflix · S02E04 · 19:08' },
    youtube: { cardId: 'check-out', badge: 'YouTube · 04:18' },
    disney: { cardId: 'hang-on', badge: 'Disney+ · 11:45' },
    hbo: { cardId: 'turn-down', badge: 'HBO Max · 32:10' },
    web: { cardId: 'run-into', badge: isEs ? 'Artículo web · Selección' : 'Web article · Selection' }
  };

  function renderExtensionSite(key: string, animate = false) {
    const preset = extPresets[key] || extPresets.netflix;
    const card = cardsById.get(preset.cardId) || DEMO_CARDS[0];
    extSiteBtns.forEach((b) => {
      const active = b.dataset.extSite === key;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    if (extSiteBadge) extSiteBadge.textContent = preset.badge;
    if (extLineEn) extLineEn.textContent = card.sentence;
    if (extLineEs) extLineEs.textContent = card.translationEs;
    if (extWord) extWord.textContent = card.word;
    if (extIpa) extIpa.textContent = card.ipa;
    if (extMeaning) extMeaning.textContent = isEs ? card.meaningEs : card.meaningEn;
    if (extSpeak) extSpeak.dataset.speak = card.sentence;
    if (extSave) extSave.dataset.saveCard = card.id;
    if (animate) {
      retrigger(extSiteBadge?.closest('.ext-viewport'), 'is-swapping', 300);
      retrigger(extWord?.closest('.word-sheet-row'), 'is-swapping', 300);
    }
    updateDeckCounters();
  }

  extSiteBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.extSite) renderExtensionSite(btn.dataset.extSite, true);
    });
  });

  // --- AI Word Preview Switcher ---
  const aiWordBtns = document.querySelectorAll<HTMLButtonElement>('[data-ai-word]');
  const aiOutWord = document.querySelector<HTMLElement>('[data-ai-out-word]');
  const aiOutIpa = document.querySelector<HTMLElement>('[data-ai-out-ipa]');
  const aiOutMeaning = document.querySelector<HTMLElement>('[data-ai-out-meaning]');
  const aiOutEx1 = document.querySelector<HTMLElement>('[data-ai-out-ex1]');
  const aiOutEx2 = document.querySelector<HTMLElement>('[data-ai-out-ex2]');
  const aiOutSpeak = document.querySelector<HTMLButtonElement>('[data-ai-out-speak]');
  const aiPresets: Record<string, { word: string; ipa: string; es: string; en: string; ex1: string; ex2: string }> = {
    overwhelmed: {
      word: 'overwhelmed',
      ipa: '/ˌoʊvərˈwelmd/',
      es: 'abrumado · superado por algo',
      en: 'feeling buried under too much at once',
      ex1: 'I felt completely overwhelmed on my first day in London.',
      ex2: 'Take a breath when work gets overwhelming.'
    },
    'piece-of-cake': {
      word: 'piece of cake',
      ipa: '/piːs əv keɪk/',
      es: 'pan comido · facilísimo',
      en: 'something effortless to do',
      ex1: 'After practicing out loud, the interview was a piece of cake.',
      ex2: 'Don’t worry about the setup — it’s a piece of cake.'
    },
    'bring-up': {
      word: 'bring up',
      ipa: '/brɪŋ ʌp/',
      es: 'sacar un tema en una conversación',
      en: 'mention a topic during a conversation',
      ex1: 'Glad you brought that up before we closed the call.',
      ex2: 'I didn’t want to bring up work during dinner.'
    }
  };
  aiWordBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.aiWord || 'overwhelmed';
      const item = aiPresets[key] || aiPresets.overwhelmed;
      aiWordBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (aiOutWord) aiOutWord.textContent = item.word;
      if (aiOutIpa) aiOutIpa.textContent = item.ipa;
      if (aiOutMeaning) aiOutMeaning.textContent = isEs ? item.es : item.en;
      if (aiOutEx1) aiOutEx1.textContent = item.ex1;
      if (aiOutEx2) aiOutEx2.textContent = item.ex2;
      if (aiOutSpeak) aiOutSpeak.dataset.speak = `${item.word}. ${item.ex1}`;
      retrigger(aiOutWord?.closest('.ext-viewport'), 'is-swapping', 300);
    });
  });

  // --- Practice Mode Tabs ---
  const practiceTabs = document.querySelectorAll<HTMLButtonElement>('[data-practice-tab]');
  const practicePanels = document.querySelectorAll<HTMLElement>('[data-practice-panel]');
  practiceTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.practiceTab;
      practiceTabs.forEach((t) => {
        const active = t.dataset.practiceTab === target;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      practicePanels.forEach((panel) => {
        const isMatch = panel.dataset.practicePanel === target;
        panel.hidden = !isMatch;
        if (isMatch) retrigger(panel, 'is-panel-entering', 320);
      });
    });
  });

  // --- Cycle Active Card Button ---
  document.querySelector<HTMLButtonElement>('[data-next-practice-card]')?.addEventListener('click', () => {
    const pool = Array.from(savedIds);
    const list = pool.length > 1 ? pool : DEMO_CARDS.map((c) => c.id);
    const idx = list.indexOf(activeCardId);
    activeCardId = list[(idx + 1) % list.length];
    updateDeckCounters();
    syncPracticeLab(true);
  });

  // --- Practice Lab Sync ---
  const activeWordDisplay = document.querySelector<HTMLElement>('[data-active-word]');
  const activeSourceDisplay = document.querySelector<HTMLElement>('[data-active-source]');

  const pronSentence = document.querySelector<HTMLElement>('[data-pron-sentence]');
  const pronIpa = document.querySelector<HTMLElement>('[data-pron-ipa]');
  const pronSpeakNormal = document.querySelector<HTMLButtonElement>('[data-pron-speak-normal]');
  const pronSpeakSlow = document.querySelector<HTMLButtonElement>('[data-pron-speak-slow]');
  const pronResult = document.querySelector<HTMLElement>('[data-pron-result]');
  const pronTryBtn = document.querySelector<HTMLButtonElement>('[data-pron-try]');

  const dictSpeak = document.querySelector<HTMLButtonElement>('[data-dict-speak]');
  const dictInput = document.querySelector<HTMLInputElement>('[data-dict-input]');
  const dictCheckBtn = document.querySelector<HTMLButtonElement>('[data-dict-check]');
  const dictSampleBtn = document.querySelector<HTMLButtonElement>('[data-dict-sample]');
  const dictResult = document.querySelector<HTMLElement>('[data-dict-result]');

  const gameSentence = document.querySelector<HTMLElement>('[data-game-sentence]');
  const gameOptionsWrap = document.querySelector<HTMLElement>('[data-game-options]');
  const gameStatus = document.querySelector<HTMLElement>('[data-game-status]');
  const gameNextBtn = document.querySelector<HTMLButtonElement>('[data-game-next]');

  const srsCardBtn = document.querySelector<HTMLElement>('[data-srs-card]');
  const srsWord = document.querySelector<HTMLElement>('[data-srs-word]');
  const srsIpa = document.querySelector<HTMLElement>('[data-srs-ipa]');
  const srsMeaning = document.querySelector<HTMLElement>('[data-srs-meaning]');
  const srsSentence = document.querySelector<HTMLElement>('[data-srs-sentence]');
  const srsSource = document.querySelector<HTMLElement>('[data-srs-source]');
  const srsSpeak = document.querySelector<HTMLButtonElement>('[data-srs-speak]');
  const srsFlipHint = document.querySelector<HTMLElement>('[data-srs-flip-hint]');
  const srsScheduleOut = document.querySelector<HTMLElement>('[data-srs-schedule]');

  const chalWord = document.querySelector<HTMLElement>('[data-chal-word]');
  const chalInput = document.querySelector<HTMLTextAreaElement>('[data-chal-input]');
  const chalEvalBtn = document.querySelector<HTMLButtonElement>('[data-chal-eval]');
  const chalSampleBtn = document.querySelector<HTMLButtonElement>('[data-chal-sample]');
  const chalResult = document.querySelector<HTMLElement>('[data-chal-result]');
  const chalScore = document.querySelector<HTMLElement>('[data-chal-score]');
  const chalFeedback = document.querySelector<HTMLElement>('[data-chal-feedback]');
  const chalBetter = document.querySelector<HTMLElement>('[data-chal-better]');

  function renderPronunciationFeedback(card: DemoCard, spokenText?: string) {
    if (!pronResult) return;
    pulseWaveBars(1500);
    const words = card.sentence.split(' ');
    const spokenSet = spokenText ? new Set(normalizeWords(spokenText)) : null;
    let hits = 0;
    const tokensHtml = words
      .map((raw, i) => {
        const clean = raw.toLowerCase().replace(/[^a-z0-9']/g, '');
        const missed = spokenSet
          ? !spokenSet.has(clean)
          : clean === card.pronunciationWeakWord.toLowerCase();
        if (!missed) hits++;
        const tokIdx = Math.min(i, 11);
        return `<span class="pron-token ${missed ? 'is-miss' : 'is-hit'}" style="--tok-i: ${tokIdx}">${raw}</span>`;
      })
      .join(' ');
    const pct = Math.round((hits / words.length) * 100);
    const tip = isEs ? card.pronunciationTipEs : card.pronunciationTipEn;
    pronResult.innerHTML = `
      <div class="pron-score-row">
        <span class="pron-badge">${copy.scoreLabel}: <strong>${pct}%</strong></span>
        <span class="pron-tokens">${tokensHtml}</span>
      </div>
      <p class="pron-tip"><strong>${copy.tipPrefix}</strong> ${tip}</p>
    `;
    pronResult.hidden = false;
  }

  function evaluateDictation(card: DemoCard) {
    if (!dictInput || !dictResult) return;
    const typed = dictInput.value.trim();
    if (!typed) {
      dictInput.focus();
      return;
    }
    const targetTokens = card.sentence.split(' ');
    const typedWords = normalizeWords(typed);
    let matches = 0;
    const html = targetTokens
      .map((raw, i) => {
        const expected = raw.toLowerCase().replace(/[^a-z0-9']/g, '');
        const got = typedWords[i] || '';
        const tokIdx = Math.min(i, 11);
        if (got === expected) {
          matches++;
          return `<span class="diff-word is-hit" style="--tok-i: ${tokIdx}">${raw}</span>`;
        }
        return `<span class="diff-word is-miss" style="--tok-i: ${tokIdx}">${got ? `<del>${got}</del>` : '<del>—</del>'}<ins>${raw}</ins></span>`;
      })
      .join(' ');
    const pct = Math.round((matches / targetTokens.length) * 100);
    dictResult.innerHTML = `
      <div class="diff-summary">${pct === 100 ? copy.perfect : `${copy.resultPrefix} <strong>${pct}%</strong>`}</div>
      <div class="diff-line" lang="en">${html}</div>
    `;
    dictResult.hidden = false;
  }

  function syncPracticeLab(animate = false) {
    const card = getActiveCard();
    if (activeWordDisplay) activeWordDisplay.textContent = card.word;
    if (activeSourceDisplay) activeSourceDisplay.textContent = isEs ? card.sourceEs : card.sourceEn;
    if (animate) {
      retrigger(activeWordDisplay, 'is-word-swapping', 340);
      retrigger(activeSourceDisplay, 'is-word-swapping', 340);
    }

    if (pronSentence) pronSentence.textContent = card.sentence;
    if (pronIpa) pronIpa.textContent = `${card.word} · ${card.ipa}`;
    if (pronSpeakNormal) pronSpeakNormal.dataset.speak = card.sentence;
    if (pronSpeakSlow) pronSpeakSlow.dataset.speak = card.sentence;
    if (pronResult) pronResult.hidden = true;

    if (dictSpeak) dictSpeak.dataset.speak = card.sentence;
    if (dictInput) dictInput.value = '';
    if (dictResult) dictResult.hidden = true;

    if (gameSentence) {
      gameSentence.innerHTML = card.gameBlank.replace('_____', '<span class="game-slot">_____</span>');
    }
    if (gameStatus) {
      gameStatus.textContent = '';
      gameStatus.className = 'game-status';
    }
    if (gameNextBtn) gameNextBtn.hidden = true;
    if (gameOptionsWrap) {
      gameOptionsWrap.innerHTML = '';
      const correct = card.gameOptions[0];
      const shuffled = [...card.gameOptions].sort((a, b) => a.localeCompare(b));
      shuffled.forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'game-choice';
        b.lang = 'en';
        b.textContent = opt;
        b.addEventListener('click', () => {
          if (opt.toLowerCase() === correct.toLowerCase()) {
            b.classList.add('is-hit');
            gameOptionsWrap.querySelectorAll('button').forEach((other) => {
              (other as HTMLButtonElement).disabled = true;
            });
            if (gameSentence) {
              gameSentence.innerHTML = card.gameBlank.replace(
                '_____',
                `<span class="game-slot is-filled">${opt}</span>`
              );
            }
            if (gameStatus) {
              gameStatus.textContent = copy.right;
              gameStatus.className = 'game-status is-hit';
            }
            if (gameNextBtn) gameNextBtn.hidden = false;
            speakText(card.gameBlank.replace('_____', opt), 1);
          } else {
            b.classList.add('is-miss');
            b.disabled = true;
            if (gameStatus) {
              gameStatus.textContent = copy.wrong;
              gameStatus.className = 'game-status is-miss';
            }
          }
        });
        gameOptionsWrap.appendChild(b);
      });
    }

    if (srsCardBtn) {
      srsCardBtn.classList.remove('is-flipped');
      srsCardBtn.setAttribute('aria-pressed', 'false');
    }
    if (srsFlipHint) srsFlipHint.textContent = copy.tapFlip;
    if (srsWord) srsWord.textContent = card.word;
    if (srsIpa) srsIpa.textContent = card.ipa;
    if (srsMeaning) srsMeaning.textContent = isEs ? card.meaningEs : card.meaningEn;
    if (srsSentence) srsSentence.textContent = card.sentence;
    if (srsSource) srsSource.textContent = isEs ? card.sourceEs : card.sourceEn;
    if (srsSpeak) srsSpeak.dataset.speak = card.sentence;
    if (srsScheduleOut) srsScheduleOut.textContent = '';

    if (chalWord) chalWord.textContent = card.word;
    if (chalInput) chalInput.value = card.challengeInput;
    if (chalResult) chalResult.hidden = true;
  }

  pronTryBtn?.addEventListener('click', () => renderPronunciationFeedback(getActiveCard()));

  dictCheckBtn?.addEventListener('click', () => evaluateDictation(getActiveCard()));
  dictInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      evaluateDictation(getActiveCard());
    }
  });
  dictSampleBtn?.addEventListener('click', () => {
    const card = getActiveCard();
    if (dictInput) dictInput.value = card.dictationSampleTypo;
    evaluateDictation(card);
  });

  gameNextBtn?.addEventListener('click', () => {
    const idx = DEMO_CARDS.findIndex((c) => c.id === activeCardId);
    activeCardId = DEMO_CARDS[(idx + 1) % DEMO_CARDS.length].id;
    updateDeckCounters();
    syncPracticeLab(true);
  });

  const flipSrsCard = (e?: Event) => {
    if (e && (e.target as HTMLElement).closest('[data-speak]')) return;
    if (!srsCardBtn) return;
    const flipped = srsCardBtn.classList.toggle('is-flipped');
    srsCardBtn.setAttribute('aria-pressed', String(flipped));
    retrigger(srsCardBtn, 'is-flipping', 380);
    if (srsFlipHint) srsFlipHint.textContent = flipped ? copy.tapBack : copy.tapFlip;
  };
  srsCardBtn?.addEventListener('click', (e) => flipSrsCard(e));
  srsCardBtn?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      if ((e.target as HTMLElement).closest('[data-speak]')) return;
      e.preventDefault();
      flipSrsCard();
    }
  });

  document.querySelectorAll<HTMLButtonElement>('[data-srs-rate]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.srsRate || 0);
      const rating = copy.ratings[idx];
      if (srsScheduleOut && rating) {
        srsScheduleOut.textContent = `${copy.scheduled} ${rating.next}`;
        retrigger(srsScheduleOut, 'is-count-tick', 360);
      }
      document.querySelectorAll<HTMLButtonElement>('[data-srs-rate]').forEach((b) => {
        b.classList.toggle('is-selected', b === btn);
      });
    });
  });

  chalSampleBtn?.addEventListener('click', () => {
    const card = getActiveCard();
    if (chalInput) chalInput.value = card.challengeInput;
  });

  chalEvalBtn?.addEventListener('click', () => {
    const card = getActiveCard();
    const text = (chalInput?.value || '').trim();
    if (!text) {
      chalInput?.focus();
      return;
    }
    const usedWord = text.toLowerCase().includes(card.word.split(' ')[0].toLowerCase());
    if (chalScore) chalScore.textContent = usedWord ? card.challengeScore : '5.5 / 10';
    if (chalFeedback) {
      chalFeedback.textContent = usedWord
        ? isEs
          ? card.challengeFeedbackEs
          : card.challengeFeedbackEn
        : isEs
          ? `Intenta incluir «${card.word}» dentro de tu oración para practicarla en contexto real.`
          : `Try including “${card.word}” directly in your sentence to practice it in context.`;
    }
    if (chalBetter) chalBetter.textContent = card.challengeBetter;
    if (chalResult) chalResult.hidden = false;
  });

  // Initial sync
  renderHeroScene('hang-on', false);
  renderBook(BOOK_SAMPLES[0].id);
  selectSeriesWord('turn-down');
  renderExtensionSite('netflix');
  updateDeckCounters();
  syncPracticeLab();
}
