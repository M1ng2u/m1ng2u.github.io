function createAvatarLaunch(avatar) {
  const overlay = document.createElement('dialog');
  overlay.className = 'genshin-overlay';
  overlay.setAttribute('aria-label', '原神，启动！');

  const spinner = document.createElement('img');
  spinner.className = 'genshin-overlay-avatar';
  spinner.alt = '';
  const whiteout = document.createElement('div');
  whiteout.className = 'genshin-overlay-whiteout';
  overlay.append(spinner, whiteout);
  document.body.append(overlay);

  const launch = window.createGenshinLaunch(overlay);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame;
  let closing = false;
  let avatarVisibility;

  function finish() {
    if (!overlay.open || closing) return;
    closing = true;
    launch.music.pause();
    cancelAnimationFrame(frame);
    avatar.style.visibility = avatarVisibility;

    function close() {
      overlay.close();
      closing = false;
    }

    if (reducedMotion.matches || !overlay.animate) {
      close();
      return;
    }

    const fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 650,
      easing: 'ease-in-out',
      fill: 'forwards'
    });
    fade.finished.then(function () {
      close();
      fade.cancel();
    }, close);
  }

  launch.music.addEventListener('ended', finish);
  launch.music.addEventListener('error', finish);
  overlay.addEventListener('cancel', function (event) {
    event.preventDefault();
    finish();
  });

  return function start() {
    if (overlay.open) return;

    const bounds = avatar.getBoundingClientRect();
    const width = avatar.offsetWidth;
    const height = avatar.offsetHeight;
    const transform = getComputedStyle(avatar).transform;
    const matrix = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform);
    const startAngle = Math.atan2(matrix.b, matrix.a) * 180 / Math.PI;
    const startX = bounds.left + bounds.width / 2;
    const startY = bounds.top + bounds.height / 2;
    const animateAvatar = !reducedMotion.matches;
    avatarVisibility = avatar.style.visibility;

    spinner.src = avatar.currentSrc || avatar.src;
    spinner.style.width = width + 'px';
    spinner.style.height = height + 'px';
    spinner.hidden = !animateAvatar;
    if (animateAvatar) avatar.style.visibility = 'hidden';

    overlay.showModal();
    launch.play().catch(finish);

    function draw() {
      // Finish the whiteout a second before the title cue on the same audio clock.
      const time = launch.music.currentTime;
      const whiteoutEnd = 7;
      const opacity = Math.max(0, Math.min(1, (time - 5.55) / (whiteoutEnd - 5.55)));
      whiteout.style.opacity = opacity;

      if (opacity === 1) {
        spinner.hidden = true;
        return;
      }

      if (animateAvatar) {
        const progress = time / whiteoutEnd;
        const travel = 1 - Math.pow(1 - Math.min(time / 4, 1), 3);
        const x = startX + (innerWidth / 2 - startX) * travel;
        const y = startY + (innerHeight / 2 - startY) * travel;
        const maxScale = Math.max(1, Math.min(innerWidth, innerHeight) / Math.max(width, height));
        const scale = 1 + (maxScale - 1) * Math.pow(progress, 1.5);
        const angle = startAngle + 90 * progress + 3600 * progress * progress;
        spinner.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${angle}deg) scale(${scale})`;
      }

      frame = requestAnimationFrame(draw);
    }

    draw();
  };
}

document.querySelectorAll('.author__avatar-button').forEach(function (button) {
  const avatar = button.querySelector('img');
  const health = button.querySelector('.author__avatar-health');
  const hearts = Array.from(health.children);
  const startLaunch = window.createGenshinLaunch ? createAvatarLaunch(avatar) : null;
  const fullHealth = hearts.length * 2;
  let angle = 0;
  let remaining = fullHealth;

  button.addEventListener('click', function () {
    angle += 90;
    avatar.style.transform = 'rotate(' + angle + 'deg)';
    remaining -= 1;

    hearts.forEach(function (heart, index) {
      const halves = Math.max(0, Math.min(2, remaining - index * 2));
      heart.style.setProperty('--heart-fill', halves * 50 + '%');
    });
    health.classList.toggle('is-visible', remaining > 0);
    health.classList.toggle('is-empty', remaining === 0);

    if (remaining === 0) {
      remaining = fullHealth;
      startLaunch?.();
    }
  });
});
