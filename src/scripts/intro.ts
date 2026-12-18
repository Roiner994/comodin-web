// Intro de la página: la mascota asoma detrás del nombre, saluda, se agacha y el logo vuela a la cabecera
// mientras aparece la landing. Corre una vez por visita; cualquier toque, tecla o scroll la salta.
const WAVE_END = 1.45;
const ua = navigator.userAgent;
const webkit = /AppleWebKit/.test(ua) && !/(Chrome|Chromium|Edg|OPR|Android)\//.test(ua);
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function initIntro() {
  const html = document.documentElement;
  const introEl = document.querySelector<HTMLElement>('.intro');
  const brand = document.querySelector<HTMLElement>('.site-header .brand');
  const release = () => {
    if (!html.hasAttribute('data-intro-hold')) return;
    html.removeAttribute('data-intro-hold');
    document.dispatchEvent(new CustomEvent('fc:intro-reveal'));
  };
  const end = () => {
    html.classList.remove('intro-on', 'intro-run');
    release();
  };
  if (!html.classList.contains('intro-on')) return;
  if (!introEl || !brand || window.scrollY > 40) return end();
  const intro: HTMLElement = introEl;

  const bg = intro.querySelector<HTMLElement>('.intro-bg')!;
  const stack = intro.querySelector<HTMLElement>('.intro-stack')!;
  const peek = intro.querySelector<HTMLElement>('.intro-peek')!;
  const video = intro.querySelector<HTMLVideoElement>('.intro-mascot')!;

  // El logo de la intro es una copia del de la cabecera: mismas medidas en cualquier ancho.
  const lockup = brand.cloneNode(true) as HTMLElement;
  lockup.removeAttribute('href');
  lockup.removeAttribute('aria-label');
  lockup.classList.add('intro-lockup');
  stack.append(lockup);
  html.classList.add('intro-run');

  const lw = lockup.offsetWidth;
  const lh = lockup.offsetHeight;
  peek.style.width = `${Math.round(lw * 0.66)}px`;
  const k = Math.max(1.4, Math.min(2.7, (innerWidth * 0.76) / lw));
  const at = (x: number, y: number, s: number) => `translate(${x}px, ${y}px) scale(${s})`;
  const centered = () => {
    const lx = lockup.offsetLeft;
    const ly = lockup.offsetTop;
    return at(innerWidth / 2 - (lx + lw / 2) * k, innerHeight * 0.52 - (ly + lh / 2) * k, k);
  };
  const docked = () => {
    const r = brand.getBoundingClientRect();
    return at(r.left - lockup.offsetLeft, r.top - lockup.offsetTop, 1);
  };
  stack.style.transform = centered();

  let flying = false;
  let skipped = false;
  async function fly(fast: boolean) {
    if (flying) return;
    flying = true;
    intro.classList.remove('is-up');
    intro.classList.add('is-marked');
    video.pause();
    const ms = fast ? 300 : 640;
    if (!fast) await sleep(430);
    setTimeout(release, fast ? 0 : 180);
    bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms * 0.85, easing: 'ease-out', fill: 'forwards' });
    await stack.animate([{ transform: stack.style.transform }, { transform: docked() }], {
      duration: ms,
      easing: 'cubic-bezier(0.62, 0, 0.2, 1)',
      fill: 'forwards',
    }).finished.catch(() => {});
    end();
  }
  const skip = () => {
    skipped = true;
    fly(true);
  };
  const opts = { once: true, passive: true } as const;
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((type) => addEventListener(type, skip, opts));
  // Pase lo que pase, la landing queda a la vista.
  setTimeout(() => !flying && fly(true), 5000);

  (async () => {
    // El clip se pide ya; si tarda, saluda el dibujo fijo.
    const ready = new Promise<boolean>((resolve) => {
      video.addEventListener('canplay', () => resolve(true), { once: true });
      video.addEventListener('error', () => resolve(false), { once: true });
      setTimeout(() => resolve(video.readyState >= 2), 700);
    });
    video.preload = 'auto';
    video.src = (webkit ? video.dataset.mov : video.dataset.webm)!;
    video.load();
    // En iOS los datos no llegan hasta que empieza la reproducción: se arranca y se deja en el primer cuadro.
    let waving = false;
    video
      .play()
      .then(() => {
        if (waving) return;
        video.pause();
        video.currentTime = 0;
      })
      .catch(() => {});
    stack.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
    const ok = await ready;
    if (skipped) return;
    intro.classList.add('is-up');
    await sleep(240);
    if (skipped) return;
    if (ok) {
      waving = true;
      video.currentTime = 0;
      video.play().catch(() => {});
      const stop = () => {
        if (video.currentTime >= WAVE_END) video.pause();
        else if (!video.paused) requestAnimationFrame(stop);
      };
      requestAnimationFrame(stop);
    }
    await sleep(ok ? 1500 : 900);
    if (!skipped) fly(false);
  })();
}
