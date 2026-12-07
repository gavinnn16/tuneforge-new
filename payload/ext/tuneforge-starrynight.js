// TuneForge StarryNight integration for Spotify 1.3.6+.
// Layout migration follows the upstream StarryNight 1.3.6 fix (PR #1315):
// the old Root__top-container and main-nowPlayingBar-* classes no longer exist.
(function () {
  'use strict';

  var T = window.TuneForge || (window.TuneForge = {});
  if (T.mark) T.mark('starrynight:script-loaded');

  var root = null;
  var sky = null;
  var starCount = 0;
  var rootObserver = null;
  var resizeObserver = null;
  var starResizeObserver = null;
  var playObserver = null;
  var interval = null;
  var layoutBound = false;
  var attempts = 0;

  function random(min, max) {
    return Math.random() * (max - min) + min;
  }

  function findGridChild(container, area) {
    if (!container) return null;
    var children = Array.prototype.slice.call(container.children || []);
    for (var i = 0; i < children.length; i++) {
      var value = window.getComputedStyle(children[i]).gridArea || '';
      if (value.split('/')[0].trim() === area) return children[i];
    }
    return null;
  }

  function getGlowColor() {
    var themeNode = document.querySelector('.encore-dark-theme') || document.body || document.documentElement;
    var value = window.getComputedStyle(themeNode)
      .getPropertyValue('--spice-shooting-star-glow').trim();
    var match = value.match(/^#([0-9a-f]{6})$/i);
    if (match) {
      var hex = match[1];
      return 'rgba(' + parseInt(hex.slice(0, 2), 16) + ',' +
        parseInt(hex.slice(2, 4), 16) + ',' +
        parseInt(hex.slice(4, 6), 16) + ',.36)';
    }
    return 'rgba(255,255,255,.36)';
  }

  function createStars() {
    if (!sky || !sky.isConnected) return 0;
    Array.prototype.slice.call(sky.querySelectorAll('.tf-starry-star')).forEach(function (el) {
      el.remove();
    });

    var rect = root ? root.getBoundingClientRect() : sky.getBoundingClientRect();
    var width = Math.max(320, rect.width || window.innerWidth || 0);
    var height = Math.max(240, rect.height || window.innerHeight || 0);
    // The upstream theme uses roughly one star per 4,000 pixels. Keep the dots
    // tiny and the glow restrained so they read as stars, not blurred circles.
    var count = Math.min(850, Math.max(220, Math.floor((width * height) / 4200)));

    for (var i = 0; i < count; i++) {
      var star = document.createElement('i');
      var size = Math.random() < 0.9 ? 1 : 2;
      star.className = 'tf-starry-star';
      star.style.left = random(0, 99.5) + '%';
      star.style.top = random(0, 99.5) + '%';
      star.style.width = size + 'px';
      star.style.height = size + 'px';
      star.style.opacity = random(0.42, 0.82).toFixed(2);
      if (Math.random() < 0.22) {
        star.style.animation = 'tf-starry-twinkle ' +
          random(3.5, 7.5).toFixed(2) + 's ease-in-out ' +
          random(0, 6).toFixed(2) + 's infinite';
      }
      sky.appendChild(star);
    }
    starCount = count;
    return count;
  }

  function resetShootingStar(star, first) {
    if (Math.random() < 0.75) {
      star.style.top = '-4px';
      star.style.right = random(0, 88) + '%';
    } else {
      star.style.top = random(0, 48) + '%';
      star.style.right = '-4px';
    }
    star.style.animation = 'none';
    star.style.animationDuration = random(3.8, 6.5).toFixed(2) + 's';
    star.style.animationDelay = first ? random(0, 8).toFixed(2) + 's' : '0s';
    void star.offsetWidth;
    star.style.animation = 'tf-starry-shoot ' + star.style.animationDuration +
      ' linear ' + star.style.animationDelay + ' both';
  }

  function addShootingStars() {
    if (!sky) return;
    Array.prototype.slice.call(sky.querySelectorAll('.tf-starry-shooting-star')).forEach(function (el) {
      el.remove();
    });
    for (var i = 0; i < 3; i++) {
      var star = document.createElement('span');
      star.className = 'tf-starry-shooting-star';
      star.style.setProperty('--tf-shooting-glow', getGlowColor());
      sky.appendChild(star);
      resetShootingStar(star, true);
      star.addEventListener('animationend', function () {
        resetShootingStar(this, false);
      });
    }
  }

  function getCoverImage() {
    return document.querySelector(
      '[data-testid="now-playing-widget-v2"] [data-testid="cover-art-container"] img'
    ) || document.querySelector('[data-testid="now-playing-bar"] [data-testid="cover-art-container"] img') ||
      document.querySelector('.main-nowPlayingWidget-coverArt .cover-art img');
  }

  function upgradeCoverImageQuality(image) {
    if (!image) return false;
    var source = image.getAttribute('src') || image.src || '';
    // Spotify album artwork URLs encode their size in the four characters
    // after /image/ab67616d0000. 1e02/4851 are smaller variants; b273 is 640px.
    // Keep the same artwork ID and only request its larger CDN rendition.
    var larger = source.replace(/(\/image\/ab67616d0000)[0-9a-f]{4}/i, '$1b273');
    if (!/^https?:/i.test(larger)) return false;
    var changed = larger !== source && image.getAttribute('data-tf-starry-hires') !== larger;
    if (changed) {
      image.setAttribute('data-tf-starry-hires', larger);
      image.src = larger;
      if (T.mark) T.mark('starrynight:cover-art-640');
    }
    // Remove responsive candidates too, otherwise the browser can pick the
    // smaller thumbnail again when the player column is resized.
    if (image.hasAttribute('srcset')) image.removeAttribute('srcset');
    return changed;
  }

  function updateAlbumSpin() {
    var image = getCoverImage();
    if (!image) return;
    upgradeCoverImageQuality(image);
    var bar = document.querySelector('[data-testid="now-playing-bar"]') || document;
    var playing = !!(
      bar.querySelector('[data-testid="control-button-playpause"][aria-label="Pause"]') ||
      bar.querySelector('button[aria-label="Pause"]')
    );
    image.classList.toggle('running-animation', playing);
  }

  function bindLayout() {
    if (!root) return false;
    var bar = document.querySelector('[data-testid="now-playing-bar"]');
    if (!bar) return false;

    var playbar = bar.closest('.starrynight-top-container > *');
    var rightbar = findGridChild(root, 'right-sidebar');
    if (!playbar) playbar = bar.parentElement;
    if (!playbar) return false;

    playbar.classList.add('starrynight-playbar');
    if (rightbar) rightbar.classList.add('starrynight-rightbar');

    if (!layoutBound) {
      layoutBound = true;
      if (window.ResizeObserver && rightbar) {
        resizeObserver = new ResizeObserver(function () {
          var sidebar = rightbar.firstElementChild || rightbar;
          var open = sidebar.getBoundingClientRect().width > 50;
          playbar.style.width = open ? '' : '420px';
        });
        resizeObserver.observe(rightbar);
        if (rightbar.firstElementChild) resizeObserver.observe(rightbar.firstElementChild);
      } else if (!rightbar) {
        playbar.style.width = '420px';
      }
      if (T.mark) T.mark('starrynight:playbar-layout-ready');
    }
    updateAlbumSpin();
    return true;
  }

  function attach() {
    // Spotify 1.3.6 removed .Root__top-container. The parent of the global nav
    // is now the stable root grid used by the current upstream StarryNight fix.
    var globalNav = document.getElementById('global-nav-bar');
    var nextRoot = globalNav && globalNav.parentElement;

    // Compatibility fallback for older Spotify builds.
    if (!nextRoot) nextRoot = document.querySelector('.Root__top-container');
    if (!nextRoot) return false;

    if (nextRoot !== root) {
      if (resizeObserver) resizeObserver.disconnect();
      if (starResizeObserver) starResizeObserver.disconnect();
      resizeObserver = null;
      starResizeObserver = null;
      layoutBound = false;
      root = nextRoot;
      root.classList.add('starrynight-top-container');
      sky = root.querySelector(':scope > .starrynight-bg-container');
      if (!sky) {
        sky = document.createElement('div');
        sky.className = 'starrynight-bg-container';
        sky.setAttribute('aria-hidden', 'true');
        // Put the sky behind Spotify's panels, as upstream does.
        root.prepend(sky);
      }
      createStars();
      addShootingStars();
      if (T.mark) T.mark('starrynight:root+stars-' + starCount);

      if (window.ResizeObserver) {
        starResizeObserver = new ResizeObserver(function () {
          createStars();
        });
        starResizeObserver.observe(root);
      }
    }

    var layoutReady = bindLayout();
    updateAlbumSpin();
    return !!(root && layoutReady);
  }

  function start() {
    if (attach()) return;
    if (window.MutationObserver && document.documentElement && !rootObserver) {
      rootObserver = new MutationObserver(function () {
        if (attach()) {
          rootObserver.disconnect();
          rootObserver = null;
          if (interval) { clearInterval(interval); interval = null; }
        }
      });
      rootObserver.observe(document.documentElement, { childList: true, subtree: true });
    }
    if (!interval) {
      interval = window.setInterval(function () {
        attempts++;
        if (attach()) {
          clearInterval(interval);
          interval = null;
          if (rootObserver) { rootObserver.disconnect(); rootObserver = null; }
        } else if (attempts >= 60) {
          clearInterval(interval);
          interval = null;
          if (T.mark) T.mark(root ? 'starrynight:PLAYER-NOT-FOUND' : 'starrynight:NO-GLOBAL-NAV');
        }
      }, 500);
    }
  }

  if (window.MutationObserver && document.documentElement) {
    playObserver = new MutationObserver(function () { updateAlbumSpin(); });
    playObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-label', 'src', 'srcset']
    });
  }

  start();
  window.addEventListener('resize', function () {
    createStars();
    updateAlbumSpin();
  });
})();
