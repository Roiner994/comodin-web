// Intro de la página: la mascota, dibujada pose a pose, saluda con la mano junto al nombre, se agacha y salta
// con un giro. Cuando queda de canto pasa a ser el logo, que termina la vuelta, cae a su sitio y vuela a la
// cabecera mientras aparece la landing. Corre en cada carga; cualquier toque, tecla o scroll la salta.
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
// Medidas de los dibujos (lienzo de 900 × 960): pies, alto de la figura, hasta dónde llega la mano y la carta.
const ART = { ratio: 900 / 960, feet: 0.969, tall: 0.646, hand: 0.863, arm: 0.16 };
const CARD = { x: 0.5, y: 0.63, w: 0.34 }; // la carta en la pose del salto
const MARK_CARD = 0.42; // ancho de la carta dentro del logo
const WAVE = ['saludo-3', 'saludo-2', 'saludo-1', 'saludo-2', 'saludo-3', 'saludo-2', 'saludo-1', 'saludo-2'];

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
  const buddy = intro.querySelector<HTMLElement>('.intro-buddy')!;
  // ?intro=lenta la pasa en cámara lenta, para revisarla.
  const slow = location.search.includes('intro=lenta') ? 6 : 1;

  // El logo de la intro es una copia del de la cabecera: mismas medidas en cualquier ancho.
  const lockup = brand.cloneNode(true) as HTMLElement;
  lockup.removeAttribute('href');
  lockup.removeAttribute('aria-label');
  lockup.classList.add('intro-lockup');
  stack.append(lockup);
  html.classList.add('intro-run');
  const mark = lockup.querySelector('img')!;

  const lw = lockup.offsetWidth;
  const lh = lockup.offsetHeight;
  // La mascota va parada a la izquierda del nombre, donde después queda el logo, con los pies en la línea del texto.
  const mw = mark.offsetWidth;
  const bh = (mw * 3.1) / ART.tall;
  const bw = bh * ART.ratio;
  const bx = mark.offsetLeft + mw + 3 - bw * ART.hand;
  const by = mark.offsetTop + mark.offsetHeight + 2 - bh * ART.feet;
  // Lo que sobresale a la izquierda del nombre cuenta para centrar y para que quepa en un teléfono.
  const over = Math.max(0, mark.offsetLeft - (bx + bw * ART.arm));
  const k = Math.max(1.1, Math.min(2.7, (innerWidth * 0.84) / (lw + over)));
  buddy.style.width = `${bw}px`;
  buddy.style.left = `${bx}px`;
  buddy.style.top = `${by}px`;

  const at = (x: number, y: number, s: number) => `translate(${x}px, ${y}px) scale(${s})`;
  const centered = () => {
    const cx = lockup.offsetLeft + (lw - over) / 2;
    const cy = lockup.offsetTop + lh / 2 - bh * 0.22;
    return at(innerWidth / 2 - cx * k, innerHeight * 0.5 - cy * k, k);
  };
  const docked = () => {
    const r = brand.getBoundingClientRect();
    return at(r.left - lockup.offsetLeft, r.top - lockup.offsetTop, 1);
  };
  stack.style.transform = centered();

  let flying = false;
  let skipped = false;
  const pose = (name: string) => (buddy.dataset.pose = name);

  // Aparece de un brinco y saluda: la mano va y viene cambiando de dibujo; el cuerpo no se mueve.
  async function greet() {
    stack.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 * slow, easing: 'ease-out', fill: 'forwards' });
    await buddy.animate(
      [
        { transform: 'scale(0.3)', easing: 'cubic-bezier(0.2, 1.5, 0.4, 1)' },
        { transform: 'scale(1)' },
      ],
      { duration: 380 * slow, fill: 'forwards' }
    ).finished.catch(() => {});
    await sleep(140 * slow);
    for (const name of WAVE) {
      if (skipped) return;
      pose(name);
      await sleep(115 * slow);
    }
    await sleep(160 * slow);
  }

  // Se agacha, salta girando sobre sí misma y, de canto, deja paso al logo, que termina la vuelta y cae.
  async function leap() {
    pose('agachada');
    await buddy.animate(
      [
        { transform: 'scale(1, 1)', easing: 'ease-out' },
        { transform: 'scale(1.05, 0.9)', easing: 'ease-in' },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 260 * slow, fill: 'forwards' }
    ).finished.catch(() => {});
    if (skipped) return;
    pose('salto');
    buddy.style.transformOrigin = `${CARD.x * 100}% ${CARD.y * 100}%`;
    const markX = mark.offsetLeft + mw / 2;
    const markY = mark.offsetTop + mark.offsetHeight / 2;
    const dx = markX - (bx + bw * CARD.x); // del centro de la carta al sitio del logo
    const dy = markY - (by + bh * CARD.y);
    const jump = bh * 0.62;
    const shrink = 0.7;
    const big = (bw * CARD.w * shrink) / (mw * MARK_CARD); // el logo arranca con su carta del tamaño de la mascota
    const turn = (x: number, y: number, deg: number, sx: number, sy = sx) =>
      `translate(${x}px, ${y}px) perspective(${bw * 5}px) rotateY(${deg}deg) scale(${sx}, ${sy})`;
    const ms = 760 * slow;
    const SWAP = 0.46;
    buddy.animate(
      [
        { transform: turn(0, 0, 0, 1), easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
        { transform: turn(dx, dy - jump, 90, shrink), offset: SWAP, visibility: 'visible', easing: 'step-end' },
        { transform: turn(dx, dy - jump, 90, shrink), visibility: 'hidden' },
      ],
      { duration: ms, fill: 'forwards' }
    );
    await mark.animate(
      [
        { transform: turn(0, -jump, -90, big), opacity: 0, easing: 'step-end' },
        { transform: turn(0, -jump, -90, big), opacity: 1, offset: SWAP, easing: 'cubic-bezier(0.45, 0, 0.9, 0.6)' },
        { transform: turn(0, 0, 0, 1), opacity: 1, offset: 0.84, easing: 'ease-out' },
        { transform: turn(0, mw * 0.06, 0, 1.16, 0.84), opacity: 1, offset: 0.92, easing: 'ease-in-out' },
        { transform: turn(0, 0, 0, 1), opacity: 1 },
      ],
      { duration: ms, fill: 'forwards' }
    ).finished.catch(() => {});
    await sleep(170 * slow);
  }

  async function fly(fast: boolean) {
    if (flying) return;
    flying = true;
    const ms = (fast ? 300 : 640) * (fast ? 1 : slow);
    if (!fast) await leap();
    intro.classList.add('is-marked');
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
    if (flying && !skipped) {
      skipped = true;
      return;
    }
    skipped = true;
    fly(true);
  };
  const opts = { once: true, passive: true } as const;
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((type) => addEventListener(type, skip, opts));
  // Pase lo que pase, la landing queda a la vista.
  setTimeout(() => !flying && fly(true), 6500 * slow);

  (async () => {
    const imgs = [...buddy.querySelectorAll('img')];
    await Promise.race([Promise.all(imgs.map((img) => img.decode().catch(() => {}))), sleep(1200)]);
    if (skipped) return;
    await greet();
    if (!skipped) fly(false);
  })();
}
