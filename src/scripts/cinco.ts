// «¿Tienes cinco minutos?»: la pantalla Hoy se juega sola. Cuatro momentos (abrir, repasar, seguir leyendo, racha)
// con un reloj que corre de 0:00 a 5:00. Es una demostración con datos fijos.

const START = { streak: 6, due: 12, learned: 248 };
const SHOWN = 3; // tarjetas que se ven una por una; el resto pasa en cámara rápida
const AT = [0, 30, 210, 300]; // segundos del reloj al empezar cada momento
const CHEER = [5.6, 7.9]; // tramo del clip de la mascota: pulgar arriba
const ua = navigator.userAgent;
const webkit = /AppleWebKit/.test(ua) && !/(Chrome|Chromium|Edg|OPR|Android)\//.test(ua);

export function initCinco() {
  const found = document.querySelector<HTMLElement>('[data-cinco]');
  if (!found) return;
  const stage: HTMLElement = found;
  const q = <T extends HTMLElement>(sel: string) => stage.querySelector<T>(sel)!;
  const cards: string[][] = JSON.parse(stage.dataset.cards || '[]');
  const names: string[][] = JSON.parse(stage.dataset.steps || '[]');
  const steps = [...document.querySelectorAll<HTMLElement>('[data-cinco-step]')];
  const time = q('[data-cinco-time]');
  const arc = stage.querySelector<SVGCircleElement>('[data-cinco-arc]')!;
  const hand = stage.querySelector<SVGGElement>('[data-cinco-hand]')!;
  const nowTime = q('[data-cinco-now-time]');
  const timeline = document.querySelector<HTMLElement>('.cinco-timeline')!;
  const rail = timeline.querySelector<HTMLElement>('[data-cinco-rail]')!;
  const dots = steps.map((step) => step.querySelector<HTMLElement>('.cinco-dot')!);
  const now = q('[data-cinco-now]');
  const streak = q('[data-cinco-streak]');
  const pill = q('[data-cinco-pill]');
  const due = q('[data-cinco-due]');
  const unit = q('[data-cinco-unit]');
  const learned = q('[data-cinco-learned]');
  const card = q('[data-cinco-card]');
  const front = q('[data-cinco-front]');
  const back = q('[data-cinco-back]');
  const knew = q('[data-cinco-knew]');
  const progress = q('[data-cinco-progress]');
  const mascot = q<HTMLVideoElement>('.cinco-mascot');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const MODES = ['is-review', 'is-clear', 'is-party', 'is-fast', 'is-reading', 'is-cheer'];

  let run = 0;
  let visible = false;
  let at = 0;
  let clock = 300;

  const setClock = (sec: number) => {
    clock = sec;
    time.textContent = `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
    arc.style.strokeDashoffset = String(100 - (sec / 300) * 100);
    hand.setAttribute('transform', `rotate(${(sec / 300) * 360} 48 58)`);
    // El recorrido de la línea de tiempo avanza con el mismo reloj, de punto a punto.
    let k = AT.length - 1;
    while (k > 0 && sec < AT[k]) k--;
    const next = Math.min(k + 1, AT.length - 1);
    const part = next === k ? 0 : (sec - AT[k]) / (AT[next] - AT[k]);
    const y = spots[k] + (spots[next] - spots[k]) * part;
    const span = spots[spots.length - 1] - spots[0];
    rail.style.setProperty('--fill', span > 0 ? String((y - spots[0]) / span) : '1');
  };
  // Mide dónde cae cada punto para tender el riel entre el primero y el último.
  let spots: number[] = dots.map(() => 0);
  const measure = () => {
    const box = timeline.getBoundingClientRect();
    const rects = dots.map((dot) => dot.getBoundingClientRect());
    spots = rects.map((r) => r.top + r.height / 2 - box.top);
    rail.style.top = `${spots[0]}px`;
    rail.style.height = `${spots[spots.length - 1] - spots[0]}px`;
    rail.style.left = `${rects[0].left + rects[0].width / 2 - box.left}px`;
    setClock(clock);
  };
  const setDue = (n: number) => {
    due.textContent = String(n);
    unit.textContent = n ? stage.dataset.unit! : stage.dataset.clear!;
  };
  const setCard = (i: number) => {
    card.classList.remove('is-flipped', 'is-out');
    front.textContent = cards[i][0];
    back.textContent = cards[i][1];
  };
  const mode = (...on: string[]) => {
    stage.classList.remove(...MODES);
    stage.classList.add(...on);
  };
  const mark = (i: number) => {
    at = i;
    steps.forEach((step, k) => {
      step.classList.toggle('is-done', k < i);
      step.classList.toggle('is-now', k === i);
    });
    nowTime.textContent = names[i][0];
    now.textContent = names[i][1];
  };

  // La mascota: se carga la primera vez que hace falta y asoma con el pulgar arriba.
  let clip: 'idle' | 'loading' | 'ready' = 'idle';
  let segment = 0;
  function cheer() {
    stage.classList.add('is-cheer');
    if (clip === 'idle') {
      clip = 'loading';
      mascot.addEventListener('loadeddata', () => { clip = 'ready'; if (stage.classList.contains('is-cheer')) cheer(); }, { once: true });
      mascot.preload = 'auto';
      mascot.src = webkit ? mascot.dataset.mov! : mascot.dataset.webm!;
      mascot.load();
      return;
    }
    if (clip !== 'ready') return;
    const id = ++segment;
    mascot.currentTime = CHEER[0];
    mascot.play().catch(() => {});
    const watch = () => {
      if (id !== segment) return;
      if (mascot.currentTime >= CHEER[1] || mascot.ended) return mascot.pause();
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  }
  const hush = () => {
    segment++;
    mascot.pause();
  };

  // Deja la pantalla como está al empezar el momento `i` (4 = final).
  function place(i: number) {
    hush();
    const reviewed = i >= 2;
    streak.textContent = String(i >= 4 ? START.streak + 1 : START.streak);
    setDue(reviewed ? 0 : START.due);
    learned.textContent = String(reviewed ? START.learned + 2 : START.learned);
    progress.style.transform = `scaleX(${i >= 3 ? 0.64 : 0.4})`;
    setCard(0);
    setClock(AT[Math.min(i, 3)]);
    mode(i >= 4 ? 'is-party' : reviewed ? 'is-clear' : 'is-review', ...(i >= 4 ? ['is-cheer'] : []));
    mark(Math.min(i, 3));
  }

  const pause = (ms: number, id: number) =>
    new Promise<void>((resolve) => setTimeout(() => id === run && resolve(), ms));
  const tick = (to: number, ms: number, id: number) =>
    new Promise<void>((resolve) => {
      const from = clock;
      const t0 = performance.now();
      const frame = (t: number) => {
        if (id !== run) return;
        const k = Math.min(1, (t - t0) / ms);
        setClock(from + (to - from) * k);
        if (k < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });

  async function review(id: number) {
    let left = START.due;
    for (let i = 0; i < SHOWN; i++) {
      setCard(i);
      await pause(560, id);
      card.classList.add('is-flipped');
      await pause(780, id);
      knew.classList.add('is-pressed');
      await pause(190, id);
      knew.classList.remove('is-pressed');
      card.classList.add('is-out');
      setDue(--left);
      if (i > 0) learned.textContent = String(START.learned + i);
      await pause(340, id);
    }
    // El resto del mazo pasa en cámara rápida.
    stage.classList.add('is-fast');
    while (left > 0) {
      setDue(--left);
      await pause(105, id);
    }
  }

  async function play(from: number) {
    const id = ++run;
    place(from);
    if (from <= 0) await pause(1500, id);
    if (from <= 1) {
      mark(1);
      await Promise.all([review(id), tick(AT[2], 6400, id)]);
      mode('is-clear');
      await pause(750, id);
    }
    if (from <= 2) {
      mark(2);
      stage.classList.add('is-reading');
      progress.style.transform = 'scaleX(0.64)';
      await tick(AT[3], 2000, id);
      stage.classList.remove('is-reading');
      await pause(260, id);
    }
    mark(3);
    streak.textContent = String(START.streak + 1);
    pill.classList.remove('is-pop');
    void pill.offsetWidth;
    pill.classList.add('is-pop');
    mode('is-party');
    cheer();
    await pause(4300, id);
    stage.classList.remove('is-cheer');
    await pause(520, id);
    play(0);
  }

  steps.forEach((step, i) =>
    step.querySelector('button')!.addEventListener('click', () => {
      if (stage.classList.contains('is-live')) play(i);
    })
  );

  const setLive = () => {
    const live = !reduced.matches;
    stage.classList.toggle('is-live', live);
    timeline.classList.toggle('is-live', live);
    run++;
    if (!live) {
      place(4);
      steps.forEach((step) => step.classList.replace('is-now', 'is-done'));
      steps.forEach((step) => step.classList.add('is-done'));
      return;
    }
    place(0);
    if (visible) play(0);
  };
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (!stage.classList.contains('is-live')) return;
      // Fuera de pantalla se detiene; al volver sigue desde el momento en que iba.
      if (visible) play(at);
      else {
        run++;
        hush();
      }
    },
    { threshold: 0.35 }
  ).observe(q('.cinco-phone'));
  reduced.addEventListener('change', setLive);
  new ResizeObserver(measure).observe(timeline);
  measure();
  setLive();
}
