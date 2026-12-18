// El reto con IA de la landing: una frase de ejemplo se escribe sola, recibe su nota y se corrige a la vista.
// Es una demostración con respuestas fijas; aquí no se llama a ninguna IA.
import { retoWords } from './retoWords';

type Example = { input: string; better: string; score: number; feedback: string; say: string };
const STEPS = ['is-typing', 'is-checking', 'has-score', 'has-feedback', 'has-better'];
// Tramos del clip de la mascota (segundos): saluda, piensa con la mano en la barbilla y celebra con el pulgar.
const WAVE = [0, 1.45];
const THINK = [1.5, 4.9];
const CHEER = [5.15, 7.9];
// Safari (y todo navegador en iOS) pierde la transparencia del WebM: ahí va el HEVC con canal alfa.
const ua = navigator.userAgent;
const webkit = /AppleWebKit/.test(ua) && !/(Chrome|Chromium|Edg|OPR|Android)\//.test(ua);

export function initReto() {
  const panelEl = document.querySelector<HTMLElement>('[data-reto]');
  if (!panelEl) return;
  const panel: HTMLElement = panelEl;
  const examples: Example[] = JSON.parse(panel.dataset.examples || '[]');
  if (!examples.length) return;
  const typed = panel.querySelector<HTMLElement>('[data-reto-typed]')!;
  const send = panel.querySelector<HTMLElement>('.reto-send')!;
  const scoreEl = panel.querySelector<HTMLElement>('[data-reto-score]')!;
  const dots = [...panel.querySelectorAll<HTMLElement>('.reto-meter i')];
  const feedback = panel.querySelector<HTMLElement>('[data-reto-feedback]')!;
  const betterLabel = panel.querySelector<HTMLElement>('[data-reto-better-label]')!;
  const better = panel.querySelector<HTMLElement>('[data-reto-better]')!;
  const picks = [...panel.querySelectorAll<HTMLButtonElement>('[data-reto-pick]')];
  const bubble = panel.querySelector<HTMLElement>('[data-reto-say]')!;
  const mascot = panel.querySelector<HTMLVideoElement>('.reto-mascot')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let index = 0;
  let run = 0;
  let visible = false;
  let settle: (() => void) | null = null;

  // El clip se carga cuando el reto se acerca a la pantalla; si falla, queda el dibujo fijo.
  let clip: 'idle' | 'ready' | 'off' = 'idle';
  let segment = 0;
  let wanted: number[] | null = null;
  function act(part: number[]) {
    wanted = part;
    if (clip !== 'ready') return;
    const id = ++segment;
    const [from, to] = part;
    mascot.currentTime = from;
    mascot.play().catch(() => {});
    const watch = () => {
      if (id !== segment) return;
      if (mascot.currentTime >= to || mascot.ended) return mascot.pause();
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  }
  function loadClip() {
    if (clip !== 'idle') return;
    clip = 'off';
    mascot.addEventListener('error', () => (clip = 'off'));
    mascot.addEventListener(
      'loadeddata',
      () => {
        clip = 'ready';
        if (wanted && panel.classList.contains('is-live')) act(wanted);
      },
      { once: true }
    );
    mascot.preload = 'auto';
    mascot.src = webkit ? mascot.dataset.mov! : mascot.dataset.webm!;
    mascot.load();
  }

  // La mascota habla: cambia el globo y hace el gesto que toca.
  const say = (text: string, part?: number[]) => {
    if (bubble.textContent !== text) {
      bubble.textContent = text;
      bubble.classList.remove('is-pop');
      void bubble.offsetWidth;
      bubble.classList.add('is-pop');
    }
    if (part) act(part);
  };

  const setScore = (n: number) => {
    scoreEl.textContent = String(n);
    dots.forEach((dot, i) => dot.classList.toggle('is-on', i < n));
  };

  // Deja escrita la corrección. Con `swap` las palabras parten en el orden del usuario y `settle` las acomoda.
  function writeBetter(ex: Example, swap: boolean) {
    const fix = retoWords(ex.input, ex.better);
    betterLabel.textContent = ex.input === ex.better ? panel.dataset.perfect! : panel.dataset.better!;
    const spans = fix.words.map((word) => {
      const outer = document.createElement('span');
      outer.className = 'rw';
      const inner = document.createElement('span');
      inner.textContent = word;
      outer.append(inner);
      return outer;
    });
    const end = document.createElement('span');
    end.className = 'rw rw-end';
    end.textContent = fix.end;
    const moved = fix.moved.map((j) => spans[j]);
    settle = null;
    if (!swap || !moved.length) {
      moved.forEach((span) => span.classList.add('is-moved'));
      better.replaceChildren(...spans, end);
      return;
    }
    moved.forEach((span) => span.classList.add('is-off'));
    better.replaceChildren(...fix.start.map((j) => spans[j]), end);
    settle = () => {
      const before = spans.map((span) => span.getBoundingClientRect());
      spans.forEach((span) => better.insertBefore(span, end));
      spans.forEach((span, i) => {
        const after = span.getBoundingClientRect();
        const dx = before[i].left - after.left;
        const dy = before[i].top - after.top;
        if (!dx && !dy) return;
        span.style.transition = 'none';
        span.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      void better.offsetWidth;
      spans.forEach((span) => {
        span.style.transition = '';
        span.style.transform = '';
      });
      // Una palabra pasa por arriba y la otra por abajo, para que se vea el cruce.
      moved.forEach((span, i) => {
        span.classList.remove('is-off');
        span.classList.add('is-moved', i % 2 ? 'hop-down' : 'hop-up');
      });
    };
  }

  const mark = (i: number) => {
    index = i;
    picks.forEach((pick, k) => pick.setAttribute('aria-pressed', String(k === i)));
  };

  // Estado final, sin animación.
  function show(i: number) {
    run++;
    mark(i);
    const ex = examples[i];
    panel.classList.remove(...STEPS);
    typed.textContent = ex.input;
    setScore(ex.score);
    feedback.textContent = ex.feedback;
    writeBetter(ex, false);
    say(ex.say);
  }

  const pause = (ms: number, id: number) =>
    new Promise<void>((resolve) => setTimeout(() => id === run && resolve(), ms));

  async function play(i: number) {
    const id = ++run;
    const ex = examples[i];
    // Primero se apaga el resultado anterior; después se cambia el contenido, ya fuera de la vista.
    const wasShown = panel.classList.contains('has-score');
    panel.classList.remove(...STEPS);
    send.classList.remove('is-pressed');
    if (wasShown) await pause(450, id);
    mark(i);
    typed.textContent = '';
    setScore(0);
    feedback.textContent = ex.feedback;
    writeBetter(ex, true);
    say(panel.dataset.sayType!, WAVE);
    panel.classList.add('is-typing');
    await pause(450, id);
    for (const ch of ex.input) {
      typed.textContent += ch;
      await pause(ch === ' ' ? 80 : 32 + Math.random() * 40, id);
    }
    await pause(420, id);
    send.classList.add('is-pressed');
    await pause(240, id);
    send.classList.remove('is-pressed');
    panel.classList.remove('is-typing');
    panel.classList.add('is-checking');
    say(panel.dataset.sayCheck!, THINK);
    await pause(2300, id);
    panel.classList.remove('is-checking');
    panel.classList.add('has-score');
    say(ex.say, CHEER);
    for (let n = 1; n <= ex.score; n++) {
      setScore(n);
      await pause(80, id);
    }
    await pause(380, id);
    panel.classList.add('has-feedback');
    await pause(950, id);
    panel.classList.add('has-better');
    await pause(850, id);
    settle?.();
    await pause(4800, id);
    play((i + 1) % examples.length);
  }

  picks.forEach((pick, i) =>
    pick.addEventListener('click', () => {
      mark(i);
      if (panel.classList.contains('is-live')) play(i);
      else show(i);
    })
  );

  const setLive = () => {
    const live = !reduced.matches;
    panel.classList.toggle('is-live', live);
    if (!live) {
      segment++;
      mascot.pause();
      return show(index);
    }
    loadClip();
    // Espera vacío hasta que entre en pantalla.
    run++;
    panel.classList.remove(...STEPS);
    typed.textContent = '';
    setScore(0);
    say(panel.dataset.sayType!);
    if (visible) play(index);
  };
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (!panel.classList.contains('is-live')) return;
      // Fuera de pantalla se detiene; al volver, la frase empieza de nuevo.
      if (visible) play(index);
      else {
        run++;
        segment++;
        mascot.pause();
      }
    },
    { threshold: 0.35 }
  ).observe(panel.querySelector('.reto-panel')!);
  reduced.addEventListener('change', setLive);
  setLive();
}
