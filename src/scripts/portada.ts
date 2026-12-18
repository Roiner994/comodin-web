// La historia de la página: la escena de la portada corre una sola vez y una misma carta viaja con el
// scroll nativo, de la tele al teléfono del lector y de ahí a la frase que se dice en voz alta.
// Los clips de esas dos secciones se repiten mientras estén a la vista.
// Nada se graba ni se guarda en una cuenta.
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const between = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Dónde queda la carta en la mano del chico, medido sobre el último cuadro de watch-in (720 × 540).
const HAND = { cx: 377 / 720, cy: 236 / 540, w: 158 / 720, rot: -2.6 };
// El teléfono del lector en capture.webm: no se mueve durante el clip.
const PHONE = { cx: 0.645, cy: 0.57, w: 0.075 };
// Segundos del clip en que cada carta dibujada («by the way», «no way!», «once upon a time») entra al teléfono.
const ARRIVALS = [1.2, 1.9, 3.0];
type Format = 'webm' | 'mov';
// Safari (y todo navegador en iOS) reproduce el WebM sin transparencia y el lienzo no lo delata,
// así que ahí va directo el archivo HEVC con canal alfa (hecho con avconvert; el de ffmpeg sale opaco).
const ua = navigator.userAgent;
const webkit = /AppleWebKit/.test(ua) && !/(Chrome|Chromium|Edg|OPR|Android)\//.test(ua);

// Arranca el clip de un personaje (una vuelta). Devuelve false si ahí se queda el dibujo fijo.
function playOnce(video: HTMLVideoElement) {
  // En Safari estos clips solo existen en WebM, que ahí pierde la transparencia.
  if (webkit || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  video.loop = false;
  video.muted = true;
  video.addEventListener(
    'loadeddata',
    () => {
      // Si el navegador descarta la transparencia, se queda el dibujo fijo.
      const ctx = document.createElement('canvas').getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, 1, 1, 0, 0, 1, 1);
      if (ctx.getImageData(0, 0, 1, 1).data[3] > 200) {
        video.pause();
        video.querySelector('source')?.remove();
        video.load();
      }
    },
    { once: true }
  );
  video.play().catch(() => {});
  return true;
}

// Repite el clip mientras su sección esté a la vista, con un respiro entre vuelta y vuelta.
function loopWhileVisible(video: HTMLVideoElement, host: HTMLElement, gap: number, onLap: () => void) {
  let visible = true;
  let waiting = false;
  const lap = () => {
    waiting = false;
    onLap();
    video.currentTime = 0;
    video.play().catch(() => {});
  };
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible && waiting) lap();
    },
    { threshold: 0.2 }
  ).observe(host);
  video.addEventListener('ended', () => {
    setTimeout(() => {
      if (visible) lap();
      else waiting = true;
    }, gap);
  });
}

export function initPortada() {
  const rootEl = document.querySelector<HTMLElement>('.portada');
  const capturaEl = document.querySelector<HTMLElement>('.captura');
  const vozEl = document.querySelector<HTMLElement>('.voz');
  const vcard = document.querySelector<HTMLElement>('.vcard');
  if (!rootEl || !capturaEl || !vozEl || !vcard) return;
  const root: HTMLElement = rootEl;
  const captura: HTMLElement = capturaEl;
  const voz: HTMLElement = vozEl;
  const screen = root.querySelector<HTMLElement>('.portada-screen')!;
  const set = root.querySelector<HTMLElement>('.portada-set')!;
  const clipIn = root.querySelector<HTMLVideoElement>('.clip-in')!;
  const clipOut = root.querySelector<HTMLVideoElement>('.clip-out')!;
  const replay = root.querySelector<HTMLButtonElement>('.replay')!;
  const flipEl = vcard.querySelector<HTMLElement>('.vcard-flip')!;
  const reader = captura.querySelector<HTMLVideoElement>('.captura-art')!;
  const countEl = captura.querySelector<HTMLElement>('.captura-count')!;
  const countText = countEl.querySelector<HTMLElement>('span')!;
  const slot = voz.querySelector<HTMLElement>('.voz-card')!;
  const speaker = voz.querySelector<HTMLVideoElement>('.voz-art')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- la escena, una sola vez ---------- */
  let mode: 'pending' | 'video' | 'still' = 'pending';
  let airborne = false;
  let seen = false;
  const setMode = (next: typeof mode) => {
    mode = next;
    root.dataset.mode = next;
  };
  const hold = () => root.classList.add('is-held', 'is-heard');
  const toStill = () => {
    setMode('still');
    hold();
  };

  // Un decodificador puede reproducir el archivo y descartar la transparencia; ahí no sirve.
  function hasAlpha(video: HTMLVideoElement) {
    try {
      const ctx = document.createElement('canvas').getContext('2d');
      if (!ctx) return false;
      ctx.drawImage(video, 0, 0, 1, 1, 0, 0, 1, 1);
      return ctx.getImageData(0, 0, 1, 1).data[3] < 200;
    } catch {
      return false;
    }
  }
  function probe(video: HTMLVideoElement, src: string, trustAlpha: boolean) {
    return new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        video.removeEventListener('loadeddata', onData);
        video.removeEventListener('error', onError);
        video.pause();
        resolve(ok);
      };
      const onData = () => finish(trustAlpha || hasAlpha(video));
      const onError = () => finish(false);
      const timer = setTimeout(() => finish(false), 5000);
      video.addEventListener('loadeddata', onData);
      video.addEventListener('error', onError);
      video.src = src;
      video.load();
      // En iOS los datos no llegan hasta que empieza la reproducción.
      video.play().catch(() => {});
    });
  }
  async function pickFormat(): Promise<Format | null> {
    if (webkit) return (await probe(clipIn, clipIn.dataset.mov!, true)) ? 'mov' : null;
    return (await probe(clipIn, clipIn.dataset.webm!, false)) ? 'webm' : null;
  }

  function playIntro() {
    if (mode !== 'video' || airborne) return;
    // La escena espera a que la intro deje ver la página.
    if (document.documentElement.hasAttribute('data-intro-hold')) return;
    root.classList.remove('is-held', 'is-heard');
    clipIn.currentTime = 0;
    clipIn.play().catch(toStill);
  }
  clipIn.addEventListener('timeupdate', () => {
    if (mode === 'video' && clipIn.currentTime > 0.85) root.classList.add('is-heard');
  });
  clipIn.addEventListener('ended', hold);
  clipOut.addEventListener('playing', () => airborne && root.classList.add('out-playing'));
  replay.addEventListener('click', playIntro);
  document.addEventListener('fc:intro-reveal', () => seen && playIntro());

  function setAirborne(on: boolean) {
    if (on === airborne) return;
    airborne = on;
    root.dataset.clip = on ? 'out' : 'in';
    if (mode !== 'video') return;
    if (on) {
      clipIn.pause();
      clipOut.currentTime = 0;
      clipOut.play().catch(() => {});
    } else {
      root.classList.remove('out-playing');
      clipOut.pause();
      if (!clipIn.ended && Number.isFinite(clipIn.duration)) clipIn.currentTime = clipIn.duration;
      hold();
    }
  }

  root.dataset.clip = 'in';
  if (reduced.matches) {
    toStill();
  } else {
    setMode('pending');
    pickFormat().then((format) => {
      if (!format) return toStill();
      clipOut.src = clipOut.dataset[format]!;
      clipOut.load();
      setMode('video');
      if (seen) playIntro();
    });
    new IntersectionObserver(
      ([entry], observer) => {
        if (!entry.isIntersecting) return;
        seen = true;
        observer.disconnect();
        playIntro();
      },
      { threshold: 0.35 }
    ).observe(set);
  }

  /* ---------- sección 2: todo cae en el teléfono ---------- */
  const story = () => root.classList.contains('scroll-story');
  let count = 0;
  const setCount = (n: number, restart = false) => {
    if (n <= count && !restart) return;
    count = n;
    countText.textContent = n === 1 ? countEl.dataset.one! : countEl.dataset.many!.replace('{n}', String(n));
    countEl.classList.remove('is-bump');
    void countEl.offsetWidth;
    countEl.classList.add('is-bump');
  };
  // Llega «figure out» y arranca el clip del lector, que ya trae dibujadas las demás cartas.
  const feed = () => {
    if (captura.classList.contains('is-fed')) return;
    captura.classList.add('is-fed');
    setCount(1);
    if (playOnce(reader)) {
      reader.addEventListener('timeupdate', () => ARRIVALS.forEach((at, i) => reader.currentTime >= at && setCount(i + 2)));
      reader.addEventListener('ended', () => setCount(4));
      // Si el clip nunca llegó a cargar, el contador no se queda en 1.
      setTimeout(() => reader.readyState < 2 && setCount(4), 7000);
      // Cada vuelta vuelve a empezar con «figure out» ya guardada.
      loopWhileVisible(reader, captura, 2200, () => setCount(1, true));
    } else {
      [2, 3, 4].forEach((n, i) => setTimeout(() => setCount(n), 480 * (i + 1)));
    }
  };

  /* ---------- sección 3: la frase se dice ---------- */
  const say = () => {
    if (voz.classList.contains('is-said')) return;
    voz.classList.add('is-said', 'is-speaking');
    if (!playOnce(speaker)) return;
    // En cada vuelta la frase se vuelve a encender palabra por palabra, al ritmo de la chica.
    loopWhileVisible(speaker, voz, 2600, () => {
      voz.classList.remove('is-speaking');
      void voz.offsetWidth;
      voz.classList.add('is-speaking');
    });
  };

  /* ---------- la carta que viaja ---------- */
  // El scroll fija la meta; la carta la persigue cuadro a cuadro, así no salta con cada golpe de rueda.
  type State = { x: number; y: number; w: number; rot: number; flip: number; a: number; dim: number };
  const KEYS = ['x', 'y', 'w', 'rot', 'flip', 'a', 'dim'] as const;
  const EPS: State = { x: 0.3, y: 0.3, w: 0.3, rot: 0.05, flip: 0.3, a: 0.004, dim: 0.004 };
  const cur: State = { x: 0, y: 0, w: 0, rot: 0, flip: 0, a: 0, dim: 0 };
  const goal: State = { ...cur };
  let shown = false;
  let tau = 100;
  let cardW = 0;
  let ticking = false;
  let lastTick = 0;
  const paint = () => {
    screen.style.setProperty('--dim', cur.dim.toFixed(3));
    if (!shown) return;
    vcard.style.opacity = cur.a.toFixed(3);
    vcard.style.transform = `translate3d(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${cur.rot.toFixed(2)}deg) scale(${(cur.w / cardW).toFixed(4)})`;
    flipEl.style.transform = `rotateY(${cur.flip.toFixed(1)}deg)`;
  };
  const tick = (now: number) => {
    ticking = false;
    // Tras una pausa el primer cuadro cuenta como uno normal; si no, la carta arrancaría con un salto.
    const dt = now - lastTick > 120 ? 16 : Math.min(now - lastTick, 48);
    const k = 1 - Math.exp(-dt / tau);
    lastTick = now;
    let moving = false;
    for (const key of KEYS) {
      const d = goal[key] - cur[key];
      if (Math.abs(d) > EPS[key]) {
        cur[key] += d * k;
        moving = true;
      } else {
        cur[key] = goal[key];
      }
    }
    paint();
    if (moving) chase();
  };
  const chase = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(tick);
  };
  const show = (on: boolean) => {
    if (on === shown) return;
    shown = on;
    vcard.classList.toggle('is-on', on);
  };

  let scheduled = false;
  let lastBeat = '';
  const render = () => {
    scheduled = false;
    if (!story()) return;
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const navTop = parseFloat(getComputedStyle(screen).top) || 0;
    const rootRect = root.getBoundingClientRect();
    const distance = root.offsetHeight - screen.offsetHeight;
    const p = distance > 0 ? clamp((navTop - rootRect.top) / distance) : 0;

    const beat = p < 0.2 ? '0' : '1';
    if (beat !== lastBeat) {
      lastBeat = beat;
      root.dataset.beat = beat;
      root.querySelectorAll<HTMLElement>('.pbeat').forEach((el) => el.setAttribute('aria-hidden', String(el.dataset.beat !== beat)));
    }
    if (p > 0.06) setAirborne(true);
    else if (p < 0.03) setAirborne(false);

    const fly = smooth(between(p, 0.06, 0.42));
    const flip = smooth(between(p, 0.5, 0.8));

    // Geometría con la pantalla fija: el set no se transforma, así que su caja sirve de referencia.
    const screenRect = screen.getBoundingClientRect();
    const setRect = set.getBoundingClientRect();
    const pinnedTop = navTop + (setRect.top - screenRect.top);
    const sceneH = setRect.width * 0.75;
    const hand = { x: setRect.left + setRect.width * HAND.cx, y: pinnedTop + sceneH * HAND.cy, w: setRect.width * HAND.w };
    const focusW = Math.round(Math.min(setRect.width * 0.86, 470, vw * 0.86));
    const focus = { x: setRect.left + setRect.width / 2, y: pinnedTop + sceneH * 0.5, w: focusW };
    if (focusW !== cardW) {
      cardW = focusW;
      vcard.style.setProperty('--cw', focusW + 'px');
    }

    // Tramo A: de la portada al teléfono del lector. Empieza cuando la pantalla se suelta.
    const readerRect = reader.getBoundingClientRect();
    const phone = {
      x: readerRect.left + readerRect.width * PHONE.cx,
      y: readerRect.top + readerRect.height * PHONE.cy,
      w: Math.max(18, readerRect.width * PHONE.w)
    };
    const phoneAtRelease = navTop + screen.offsetHeight + (phone.y - rootRect.bottom);
    const aEnd = vh * 0.6;
    const aStart = Math.max(aEnd + 80, Math.min(vh * 1.35, phoneAtRelease));
    const aRaw = p >= 1 ? clamp((aStart - phone.y) / (aStart - aEnd)) : 0;
    const inPhone = aRaw >= 1;
    if (inPhone) feed();

    // Tramo B: la carta vuelve a salir del teléfono y baja hasta su lugar junto a la frase.
    const slotRect = slot.getBoundingClientRect();
    const slotX = slotRect.left + slotRect.width / 2;
    const slotY = slotRect.top + slotRect.height / 2;
    const bStart = Math.min(vh * 1.12, vh * 0.5 + (slotY - phone.y));
    const bEnd = Math.min(vh * 0.62, bStart - 120);
    const bRaw = inPhone ? clamp((bStart - slotY) / (bStart - bEnd)) : 0;
    const landed = bRaw >= 1;
    if (landed !== voz.classList.contains('is-docked')) {
      voz.classList.toggle('is-docked', landed);
      if (landed) {
        slot.classList.remove('is-landing');
        void slot.offsetWidth;
        slot.classList.add('is-landing');
      }
    }
    if (landed) say();

    goal.dim = fly;
    const mini = clamp(vw * 0.2, 92, 150);
    // En una sola columna la carta pasaría sobre el texto: a mitad de camino se abre hacia el margen derecho.
    const aside = (t: number, w: number, x: number) =>
      vw < 860 ? Math.min(x + Math.sin(Math.PI * t) * Math.min(vw * 0.3, 130), vw - w / 2 - 10) : x;
    let on = false;
    if (airborne && !landed && bRaw > 0) {
      on = true;
      tau = 55;
      const t = smooth(bRaw);
      const peak = vw < 860 ? slotRect.width : Math.max(slotRect.width * 1.25, mini * 1.2);
      goal.w = lerp(lerp(phone.w, peak, smooth(between(bRaw, 0, 0.3))), slotRect.width, smooth(between(bRaw, 0.55, 1)));
      goal.x = aside(t, goal.w, lerp(phone.x, slotX, t));
      // Si el teléfono ya salió por arriba, la carta entra desde el borde.
      goal.y = lerp(Math.max(phone.y, navTop - 30), slotY, t);
      goal.rot = (slotX < phone.x ? 6 : -6) * Math.sin(Math.PI * t);
      goal.flip = 360;
      goal.a = between(bRaw, 0, 0.08);
    } else if (airborne && !inPhone) {
      on = true;
      tau = aRaw > 0 ? 55 : 100;
      const s = smooth(aRaw);
      const x0 = lerp(hand.x, focus.x, fly);
      const y0 = lerp(hand.y, focus.y, fly) - Math.sin(Math.PI * fly) * sceneH * 0.07;
      const w0 = lerp(hand.w, focus.w, fly);
      // Primero se encoge a una carta chica; al final se mete en el teléfono.
      goal.w = lerp(lerp(w0, mini, smooth(between(aRaw, 0, 0.5))), phone.w, smooth(between(aRaw, 0.72, 1)));
      goal.x = aside(s, goal.w, lerp(x0, phone.x, s));
      goal.y = lerp(y0, phone.y, s);
      goal.rot = lerp(HAND.rot, 0, fly) - 5 * Math.sin(Math.PI * s);
      goal.flip = 180 * flip + 180 * smooth(between(aRaw, 0, 0.45));
      goal.a = 1 - between(aRaw, 0.9, 1);
    }
    if (on && !shown) Object.assign(cur, goal);
    show(on);
    chase();
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(render);
  };
  const setStory = () => {
    const on = !reduced.matches;
    root.classList.toggle('scroll-story', on);
    captura.classList.toggle('story', on);
    voz.classList.toggle('story', on);
    if (!on) {
      show(false);
      root.dataset.beat = '0';
      goal.dim = cur.dim = 0;
      screen.style.setProperty('--dim', '0');
    }
    schedule();
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  const resized = new ResizeObserver(schedule);
  resized.observe(captura);
  resized.observe(voz);
  reduced.addEventListener('change', setStory);
  document.fonts.ready.then(schedule);
  setStory();
}

// Otros personajes que se agreguen a la página: se mueven una vez, cuando entran en pantalla.
export function initCharacters() {
  const videos = [...document.querySelectorAll<HTMLVideoElement>('video[data-character]:not([data-manual])')];
  if (!videos.length || webkit || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        playOnce(target as HTMLVideoElement);
      }
    },
    { threshold: 0.5 }
  );
  videos.forEach((video) => observer.observe(video));
}
