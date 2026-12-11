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
  const notice = launch.splash.querySelector('.genshin-notice');
  const phraseWidth = 304;
  const phrase = document.createElement('img');
  phrase.className = 'genshin-end-phrase';
  phrase.src = new URL('notice-phrase.png', notice.src).href;
  phrase.alt = '谨防受骗上当';
  phrase.width = phraseWidth;
  phrase.height = 56;
  phrase.hidden = true;
  launch.splash.append(phrase);

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const phraseBounds = { x: 905, y: 8, width: 271, height: 50 };
  const liftDuration = 2000;
  const holdDuration = 2000;
  let frame;
  let closing = false;
  let avatarVisibility;
  let lift;
  let returnTimer;

  function liftNoticePhrase() {
    if (!overlay.open || closing || launch.splash.hidden || lift) return lift;

    // Start the sharper crop at the position of the same glyphs in the footer.
    const splashBounds = launch.splash.getBoundingClientRect();
    const noticeBounds = notice.getBoundingClientRect();
    const sourceWidth = notice.naturalWidth || Number(notice.getAttribute('width'));
    const sourceHeight = notice.naturalHeight || Number(notice.getAttribute('height'));
    const noticeScale = noticeBounds.width / sourceWidth;
    const x = noticeBounds.left - splashBounds.left + (phraseBounds.x + phraseBounds.width / 2) * noticeScale;
    const y = noticeBounds.top - splashBounds.top + (phraseBounds.y + phraseBounds.height / 2) * noticeScale;
    const finalWidth = Math.min(splashBounds.width * 0.76, 320);
    const startScale = phraseBounds.width * noticeScale / phraseWidth;
    const finalScale = finalWidth / phraseWidth;
    const left = phraseBounds.x / sourceWidth * 100 + '%';
    const right = (phraseBounds.x + phraseBounds.width) / sourceWidth * 100 + '%';
    const top = phraseBounds.y / sourceHeight * 100 + '%';
    const bottom = (phraseBounds.y + phraseBounds.height) / sourceHeight * 100 + '%';
    const duration = Math.max(0, (launch.music.duration - launch.music.currentTime) * 1000);

    notice.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0,
      ${left} ${top}, ${left} ${bottom}, ${right} ${bottom}, ${right} ${top}, ${left} ${top})`;
    phrase.hidden = false;
    launch.splash.style.setProperty('--genshin-lift-duration', duration + 'ms');
    launch.splash.classList.add('is-ending');
    lift = phrase.animate([
      { left: x + 'px', top: y + 'px', transform: `translate(-50%, -50%) scale(${startScale})` },
      { left: '50%', top: '50%', transform: `translate(-50%, -50%) scale(${finalScale})` }
    ], {
      duration: reducedMotion.matches ? 0 : duration,
      easing: 'linear',
      fill: 'forwards'
    });
    return lift;
  }

  function finish() {
    if (!overlay.open || closing) return;
    closing = true;
    launch.music.pause();
    cancelAnimationFrame(frame);
    clearTimeout(returnTimer);
    avatar.style.visibility = avatarVisibility;

    function close() {
      overlay.close();
      lift?.cancel();
      lift = null;
      phrase.hidden = true;
      notice.style.removeProperty('clip-path');
      launch.splash.classList.remove('is-ending');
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

  launch.music.addEventListener('timeupdate', function () {
    const remaining = launch.music.duration - launch.music.currentTime;
    if (remaining <= liftDuration / 1000) liftNoticePhrase();
  });
  launch.music.addEventListener('ended', async function () {
    if (!overlay.open || closing) return;
    const ending = liftNoticePhrase();
    if (ending) await ending.finished.catch(() => {});
    if (overlay.open && !closing && ending === lift) returnTimer = setTimeout(finish, holdDuration);
  });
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
