(function () {
  const assetDirectory = new URL('.', document.currentScript.src);
  // The excerpt begins eight seconds before the title cue.
  const titleBeat = 8;

  window.createGenshinLaunch = function (container) {
    container.insertAdjacentHTML('beforeend', `
      <audio src="${new URL('launch.mp3', assetDirectory)}" preload="auto" hidden></audio>
      <section class="genshin-splash" lang="zh-CN" hidden>
        <h1><img class="genshin-wordmark" src="${new URL('wordmark.png', assetDirectory)}"
          alt="原神" width="600" height="600"></h1>
        <img class="genshin-notice" src="${new URL('notice.png', assetDirectory)}"
          alt="健康游戏提示、出版审批信息及著作权声明" width="2400" height="260">
      </section>
    `);

    const music = container.querySelector('audio');
    const splash = container.querySelector('.genshin-splash');

    function revealOnBeat() {
      if (splash.hidden && music.currentTime >= titleBeat) splash.hidden = false;
    }

    let frame;
    function watchTitleBeat() {
      revealOnBeat();
      if (splash.hidden && !music.paused && !music.error) {
        frame = requestAnimationFrame(watchTitleBeat);
      }
    }

    music.addEventListener('playing', function () {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(watchTitleBeat);
    });
    music.addEventListener('timeupdate', revealOnBeat);

    return {
      music,
      splash,
      play() {
        splash.hidden = true;
        music.currentTime = 0;
        return music.play();
      }
    };
  };
})();
