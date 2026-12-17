// Native scrolling drives the whole example. Nothing is recorded or saved to an account.
const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function initEpisode() {
  const root = document.querySelector<HTMLElement>('.episode');
  if (!root) return;
  const screen = root.querySelector<HTMLElement>('.episode-screen')!;
  const pause = root.querySelector<HTMLButtonElement>('.motion-button')!;
  const stops = [...root.querySelectorAll<HTMLElement>('.stops li')];
  const media = [...document.querySelectorAll<HTMLVideoElement>('[data-character]')];
  const viewer = root.querySelector<HTMLVideoElement>('.viewer')!;
  const speaker = root.querySelector<HTMLVideoElement>('.speaker')!;
  const visible = new Set<HTMLVideoElement>();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !reduced.matches;
  let stage = 0;

  function refreshMedia() {
    const active = playing && !document.hidden;
    document.documentElement.classList.toggle('still', !active);
    pause.setAttribute('aria-label', playing ? pause.dataset.pause! : pause.dataset.play!);
    for (const video of media) {
      if (
        !active ||
        !visible.has(video) ||
        (video === viewer && stage === 3) ||
        (video === speaker && stage < 3)
      ) {
        video.pause();
      } else {
        video.loop = true;
        video.muted = true;
        video.play().catch(() => {
          /* The poster stays visible if autoplay is unavailable. */
        });
      }
    }
  }
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (target === viewer) root.classList.toggle('out-of-view', !isIntersecting);
      if (isIntersecting) visible.add(target as HTMLVideoElement);
      else visible.delete(target as HTMLVideoElement);
    }
    refreshMedia();
  });
  media.forEach((video) => {
    // A decoder can play VP9 but discard transparency. Keep the illustrated poster in that case.
    video.addEventListener(
      'loadeddata',
      () => {
        const ctx = document.createElement('canvas').getContext('2d');
        if (!ctx) return;
        ctx.drawImage(video, 0, 0, 1, 1, 0, 0, 1, 1);
        if (ctx.getImageData(0, 0, 1, 1).data[3] > 200) {
          observer.unobserve(video);
          visible.delete(video);
          video.pause();
          video.querySelector('source')?.remove();
          video.load();
        }
      },
      { once: true }
    );
    observer.observe(video);
  });

  // Measured in fractions of the sticky section, so resize and backtracking use the same path.
  const marks = [0, 0.28, 0.515, 0.855];
  const pose = [0, 0.4, 0.58, 1];
  let lastProgress = -1;
  let scheduled = false;
  const render = () => {
    scheduled = false;
    const distance = root.offsetHeight - screen.offsetHeight;
    const offset = parseFloat(getComputedStyle(screen).top) - root.getBoundingClientRect().top;
    const progress = distance > 0 ? clamp(offset / distance) : 0;
    if (lastProgress === progress) return;
    lastProgress = progress;
    const next = marks.filter((start) => progress >= start).length - 1;
    if (next !== stage) {
      stage = next;
      root.dataset.stage = String(stage);
      viewer.parentElement!.setAttribute('aria-hidden', String(stage === 3));
      speaker.parentElement!.setAttribute('aria-hidden', String(stage !== 3));
      stops.forEach((stop, i) => {
        if (i === stage) stop.setAttribute('aria-current', 'step');
        else stop.removeAttribute('aria-current');
      });
      refreshMedia();
    }

    // Reduced motion keeps all the reading stops, including the solved exercise.
    const p = playing && !reduced.matches ? progress : stage === 2 && progress >= 0.69 ? 0.77 : pose[stage];
    const between = (start: number, end: number) => clamp((p - start) / (end - start));
    const set = (name: string, value: number) => screen.style.setProperty('--' + name, String(value));
    const flight = between(0.08, 0.34);
    root.toggleAttribute('data-in-flight', p >= 0.16);
    root.toggleAttribute('data-solved', p >= 0.705);
    // Quadratic arc in the same 100 × 75 coordinate system as the dotted SVG trail.
    set('flight', flight);
    set('lift', 4 * flight * (1 - flight));
    set('appear', between(0.035, 0.1));
    set('caption', 1 - between(0.07, 0.16));
    set('phone', 1 - (1 - between(0.176, 0.315)) ** 2);
    const pullBack = between(0.1, 0.245);
    set('room', pullBack * pullBack * (3 - 2 * pullBack));
    set('save', between(0.31, 0.38));
    set('quiz', between(0.48, 0.55));
    set('select', between(0.6, 0.625));
    set('solve', between(0.625, 0.7));
    set('unlock', between(0.69, 0.765));
    set('voice', between(0.815, 0.895));
    set('spoken', between(0.875, 0.99));
    stops.forEach((stop, i) => {
      if (i + 1 < marks.length) stop.style.setProperty('--fill', String(between(marks[i], marks[i + 1])));
    });
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(render);
  };
  function setMotion(enabled: boolean) {
    playing = enabled;
    lastProgress = -1;
    refreshMedia();
    render();
  }

  document.addEventListener('visibilitychange', refreshMedia);
  reduced.addEventListener('change', () => setMotion(!reduced.matches));
  pause.addEventListener('click', () => setMotion(!playing));
  window.addEventListener('scroll', schedule, { passive: true });
  // Only measure when layout changes. The token moves inside the option, leaving both anchors fixed.
  const slot = screen.querySelector<HTMLElement>('.blank')!;
  const option = screen.querySelector<HTMLElement>('.solution')!;
  const exercise = screen.querySelector<HTMLElement>('.exercise')!;
  // offset coordinates ignore the rotation and scale of the phone as it enters.
  const center = (el: HTMLElement) => {
    let x = el.offsetWidth / 2;
    let y = el.offsetHeight / 2;
    for (
      let node: HTMLElement | null = el;
      node && node !== exercise;
      node = node.offsetParent as HTMLElement | null
    ) {
      x += node.offsetLeft;
      y += node.offsetTop;
    }
    return { x, y };
  };
  const fitAnswer = () => {
    const target = center(slot);
    const start = center(option);
    option.style.setProperty('--dx', target.x - start.x + 'px');
    option.style.setProperty('--dy', target.y - start.y + 'px');
    schedule();
  };
  const layout = new ResizeObserver(fitAnswer);
  layout.observe(screen);
  layout.observe(option);
  document.fonts.ready.then(fitAnswer);
  window.addEventListener('pageshow', schedule);
  root.classList.add('scroll-story');
  setMotion(playing);
}
