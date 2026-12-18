import { initCharacters, initPortada } from './portada';
import { initReto } from './reto';
import { initCinco } from './cinco';
import { initIntro } from './intro';
import { BOOK_SAMPLES, DEMO_CARDS } from '../data/demoData';

interface StoryConfig {
  lang: 'es' | 'en';
  audioUnavailable: string;
  gameRight: string;
  gameWrong: string;
  srsFlip: string;
  srsBack: string;
}

function readConfig(): StoryConfig {
  const el = document.getElementById('story-config');
  if (el?.textContent) {
    try {
      return JSON.parse(el.textContent) as StoryConfig;
    } catch {
      // fall through to defaults
    }
  }
  return {
    lang: 'es',
    audioUnavailable: 'No English voice available in this browser.',
    gameRight: 'Correct!',
    gameWrong: 'Try another option.',
    srsFlip: 'Tap to flip',
    srsBack: 'Back to front'
  };
}

let toastTimer: number | undefined;
function showToast(msg: string) {
  let toast = document.querySelector<HTMLElement>('.story-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'story-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast?.classList.remove('is-visible');
  }, 3400);
}

function speakEnglish(text: string, config: StoryConfig, rate = 0.96, trigger?: HTMLElement | null) {
  if (!('speechSynthesis' in window)) {
    showToast(config.audioUnavailable);
    return;
  }
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = rate;
    const voices = synth.getVoices();
    const enVoice =
      voices.find((v) => v.lang.startsWith('en-US') && /natural|samantha|google|aria|ava/i.test(v.name)) ||
      voices.find((v) => v.lang.startsWith('en'));
    if (enVoice) utter.voice = enVoice;

    if (trigger) {
      trigger.classList.add('is-speaking');
      utter.onend = () => trigger.classList.remove('is-speaking');
      utter.onerror = (event) => {
        trigger.classList.remove('is-speaking');
        if (!['canceled', 'interrupted'].includes(event.error)) showToast(config.audioUnavailable);
      };
    }
    synth.speak(utter);
  } catch {
    showToast(config.audioUnavailable);
  }
}

function initThemeToggle() {
  const btns = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const isLight = document.documentElement.dataset.theme === 'light';
      const next = isLight ? 'dark' : 'light';
      if (next === 'light') {
        document.documentElement.dataset.theme = 'light';
      } else {
        delete document.documentElement.dataset.theme;
      }
      try {
        localStorage.setItem('fc-theme', next);
      } catch {
        // ignore storage restrictions
      }
    });
  });
}

function initMobileMenu() {
  const toggle = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
  const drawer = document.getElementById('mobile-nav');
  if (!toggle || !drawer) return;

  const setOpen = (open: boolean) => {
    drawer.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  };

  toggle.addEventListener('click', () => {
    setOpen(drawer.hidden);
  });

  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !drawer.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
}

function initSpeakButtons(config: StoryConfig) {
  document.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-speak]');
    if (!target) return;
    const text = target.getAttribute('data-speak');
    if (!text) return;
    const rateAttr = target.getAttribute('data-rate');
    const rate = rateAttr ? parseFloat(rateAttr) : 0.96;
    speakEnglish(text, config, Number.isFinite(rate) ? rate : 0.96, target);
  });
}

function initWatchShowcase(config: StoryConfig) {
  const watchIds = ['turn-down', 'hang-on', 'check-out'];
  const watchCards = watchIds
    .map((id) => DEMO_CARDS.find((c) => c.id === id))
    .filter((c): c is (typeof DEMO_CARDS)[number] => Boolean(c));
  if (watchCards.length === 0) return;

  let idx = -1;
  const cycleBtn = document.querySelector<HTMLButtonElement>('[data-watch-cycle]');
  const blurBtn = document.querySelector<HTMLButtonElement>('[data-blur-reveal]');
  const lineEl = document.querySelector<HTMLElement>('[data-watch-line]');
  const esEl = document.querySelector<HTMLElement>('[data-watch-es]');
  const wordEl = document.querySelector<HTMLElement>('[data-watch-word]');
  const ipaEl = document.querySelector<HTMLElement>('[data-watch-ipa]');
  const meaningEl = document.querySelector<HTMLElement>('[data-watch-meaning]');
  const liveEl = document.querySelector<HTMLElement>('[data-watch-live]');

  if (blurBtn) {
    blurBtn.addEventListener('click', () => {
      const revealed = blurBtn.classList.toggle('is-revealed');
      blurBtn.setAttribute('aria-pressed', String(revealed));
    });
  }

  const renderCard = (card: (typeof DEMO_CARDS)[number]) => {
    if (lineEl) {
      const escapedWord = card.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(${escapedWord})`, 'i');
      const parts = card.sentence.split(regex);
      lineEl.innerHTML = '';
      parts.forEach((part) => {
        if (part.toLowerCase() === card.word.toLowerCase()) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'subtitle-hit';
          btn.setAttribute('data-speak', card.sentence);
          btn.textContent = part;
          lineEl.appendChild(btn);
        } else {
          lineEl.appendChild(document.createTextNode(part));
        }
      });
    }
    if (esEl) esEl.textContent = card.translationEs;
    if (blurBtn) {
      blurBtn.classList.remove('is-revealed');
      blurBtn.setAttribute('aria-pressed', 'false');
    }
    if (wordEl) wordEl.textContent = card.word;
    if (ipaEl) ipaEl.textContent = card.ipa;
    if (meaningEl) meaningEl.textContent = config.lang === 'es' ? card.meaningEs : card.meaningEn;
    if (liveEl) liveEl.textContent = config.lang === 'es' ? card.sourceEs : card.sourceEn;
  };

  if (cycleBtn && watchCards.length) {
    cycleBtn.addEventListener('click', () => {
      idx = (idx + 1) % watchCards.length;
      const card = watchCards[idx];
      renderCard(card);
      speakEnglish(card.sentence, config, 0.96, cycleBtn);
    });
  }
}

function initBooksShowcase(config: StoryConfig) {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-book-pick]');
  if (buttons.length === 0) return;

  const titleEl = document.querySelector<HTMLElement>('[data-book-title]');
  const metaEl = document.querySelector<HTMLElement>('[data-book-meta]');
  const beforeEl = document.querySelector<HTMLElement>('[data-book-before]');
  const wordBtn = document.querySelector<HTMLButtonElement>('[data-book-word]');
  const afterEl = document.querySelector<HTMLElement>('[data-book-after]');
  const glossWordEl = document.querySelector<HTMLElement>('[data-book-gloss-word]');
  const glossIpaEl = document.querySelector<HTMLElement>('[data-book-gloss-ipa]');
  const glossMeaningEl = document.querySelector<HTMLElement>('[data-book-gloss-meaning]');

  const selectBook = (bookId: string, speak = false) => {
    const book = BOOK_SAMPLES.find((b) => b.id === bookId) || BOOK_SAMPLES[0];
    buttons.forEach((btn) => {
      const active = btn.getAttribute('data-book-pick') === book.id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (titleEl) titleEl.textContent = book.title;
    if (metaEl) {
      metaEl.textContent =
        config.lang === 'es'
          ? `${book.level} · ${book.chapters} capítulos`
          : `${book.level} · ${book.chapters} chapters`;
    }
    if (beforeEl) beforeEl.textContent = book.excerptBefore;
    if (wordBtn) {
      wordBtn.textContent = book.excerptWord;
      wordBtn.setAttribute('data-speak', `${book.excerptBefore}${book.excerptWord}${book.excerptAfter}`);
    }
    if (afterEl) afterEl.textContent = book.excerptAfter;
    if (glossWordEl) glossWordEl.textContent = book.excerptWord;
    if (glossIpaEl) glossIpaEl.textContent = book.wordIpa;
    if (glossMeaningEl) {
      glossMeaningEl.textContent = config.lang === 'es' ? book.wordMeaningEs : book.wordMeaningEn;
    }

    if (speak) {
      speakEnglish(book.excerptWord, config, 0.94);
    }
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-book-pick');
      if (id) selectBook(id, false);
    });
  });
}

function initMiniGame(config: StoryConfig) {
  const choices = document.querySelectorAll<HTMLButtonElement>('[data-game-choice]');
  const blank = document.querySelector<HTMLElement>('[data-game-blank]');
  const feedback = document.querySelector<HTMLElement>('[data-game-feedback]');
  if (choices.length === 0 || !blank || !feedback) return;

  const answer = blank.dataset.answer;
  if (!answer) return;

  choices.forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.getAttribute('data-game-choice') || '';
      const isRight = value.toLowerCase() === answer.toLowerCase();

      choices.forEach((b) => b.classList.remove('is-right', 'is-wrong'));
      btn.classList.add(isRight ? 'is-right' : 'is-wrong');

      if (isRight) {
        blank.textContent = value;
        blank.classList.add('is-solved');
        feedback.textContent = config.gameRight;
        feedback.className = 'game-feedback is-right';
        speakEnglish(`Let’s ${value} what happened.`, config, 0.96);
      } else {
        blank.textContent = '_____';
        blank.classList.remove('is-solved');
        feedback.textContent = config.gameWrong;
        feedback.className = 'game-feedback is-wrong';
      }
    });
  });
}

function initSrsCard(config: StoryConfig) {
  const card = document.querySelector<HTMLButtonElement>('[data-srs-flip]');
  const hint = document.querySelector<HTMLElement>('[data-srs-hint]');
  if (!card) return;

  card.addEventListener('click', () => {
    const flipped = card.classList.toggle('is-flipped');
    card.setAttribute('aria-pressed', String(flipped));
    if (hint) {
      hint.textContent = flipped ? config.srsBack : config.srsFlip;
    }
  });
}

function initDictation() {
  const form = document.querySelector<HTMLFormElement>('[data-dictation]');
  if (!form) return;
  const input = form.querySelector('input')!;
  const status = form.querySelector<HTMLElement>('[role="status"]')!;
  const submit = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
  const reset = form.querySelector<HTMLButtonElement>('[type="reset"]')!;
  const reveal = form.querySelector<HTMLButtonElement>('[data-reveal]')!;

  function result(state: 'right' | 'wrong' | 'solution' | 'empty') {
    const done = state === 'right' || state === 'solution';
    status.textContent = form!.dataset[state] || '';
    input.readOnly = done;
    input.setAttribute('aria-invalid', String(state === 'wrong'));
    submit.hidden = reveal.hidden = done;
    reset.hidden = !done;
    if (done) {
      input.value = 'out';
      reset.focus({ preventScroll: true });
    } else if (state === 'wrong') input.select();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    result(input.value.trim().toLowerCase() === 'out' ? 'right' : 'wrong');
  });
  input.addEventListener('input', () => result('empty'));
  reveal.addEventListener('click', () => result('solution'));
  form.addEventListener('reset', () => {
    result('empty');
    input.focus({ preventScroll: true });
  });
}

function initSubtleScrollMotion() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  let userScrolled = false;
  const targets = document.querySelectorAll<HTMLElement>('[data-story-rise]');
  if (targets.length === 0) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          if (userScrolled) {
            entry.target.classList.add('is-entered');
          }
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14 }
  );

  window.addEventListener(
    'scroll',
    () => {
      userScrolled = true;
    },
    { passive: true, once: true }
  );

  targets.forEach((el) => observer.observe(el));
}

function boot() {
  const config = readConfig();
  initPortada();
  initIntro();
  initCharacters();
  initReto();
  initCinco();
  initThemeToggle();
  initMobileMenu();
  initSpeakButtons(config);
  initWatchShowcase(config);
  initBooksShowcase(config);
  initMiniGame(config);
  initSrsCard(config);
  initDictation();
  initSubtleScrollMotion();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
