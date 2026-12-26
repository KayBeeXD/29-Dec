/* =====================================================================
   THE PARADOX OF YOU — Interactive Editorial Behaviors
   ===================================================================== */

(function () {
  'use strict';

  const TARGET_VOLUME = 0.35;
  const FADE_IN_MS = 1500;
  const TOGGLE_FADE_MS = 380;

  let audioAvailable = true;
  let audioFadeTimer = null;
  let isPlaying = false;

  const body = document.body;
  const curtain = document.getElementById('curtain');
  const openCurtainBtn = document.getElementById('open-curtain-btn');
  const bgMusic = document.getElementById('bg-music');
  const audioToggle = document.getElementById('audio-toggle');
  const audioLabel = document.getElementById('audio-label');

  /* -----------------------------------------------------------------
     1. Audio Fade Helper & Graceful Fallback
     ----------------------------------------------------------------- */
  function clearAudioFade() {
    if (audioFadeTimer !== null) {
      window.clearInterval(audioFadeTimer);
      audioFadeTimer = null;
    }
  }

  function fadeVolumeTo(target, durationMs, onComplete) {
    if (!bgMusic || !audioAvailable) return;
    clearAudioFade();

    const startVol = bgMusic.volume;
    const steps = 30;
    const stepMs = Math.max(16, Math.round(durationMs / steps));
    let currentStep = 0;

    audioFadeTimer = window.setInterval(function () {
      currentStep += 1;
      const progress = Math.min(1, currentStep / steps);
      // Ease out slightly for natural fade feel
      const eased = 1 - Math.pow(1 - progress, 2);
      const nextVol = startVol + (target - startVol) * eased;
      bgMusic.volume = Math.max(0, Math.min(1, nextVol));

      if (progress >= 1) {
        clearAudioFade();
        bgMusic.volume = Math.max(0, Math.min(1, target));
        if (typeof onComplete === 'function') {
          onComplete();
        }
      }
    }, stepMs);
  }

  function updateAudioUI(playing) {
    if (!audioToggle || !audioLabel) return;
    isPlaying = playing;
    audioToggle.classList.toggle('is-playing', playing);
    audioToggle.setAttribute('aria-pressed', String(playing));
    audioLabel.textContent = playing ? 'SOUND: ON' : 'SOUND: OFF';
  }

  function hideAudioToggle() {
    audioAvailable = false;
    if (audioToggle) {
      audioToggle.classList.add('is-hidden');
      audioToggle.setAttribute('aria-hidden', 'true');
      audioToggle.style.display = 'none';
    }
  }

  if (bgMusic) {
    bgMusic.volume = 0;
    bgMusic.addEventListener('error', hideAudioToggle, { once: true });
    // Handle case where source element fails to load
    if (bgMusic.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
      hideAudioToggle();
    }
  } else {
    hideAudioToggle();
  }

  function startMusicWithFade() {
    if (!bgMusic || !audioAvailable) return;
    bgMusic.volume = 0;
    const playPromise = bgMusic.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(function () {
          if (audioToggle && audioAvailable) {
            audioToggle.classList.remove('is-hidden');
          }
          updateAudioUI(true);
          fadeVolumeTo(TARGET_VOLUME, FADE_IN_MS);
        })
        .catch(function () {
          // Autoplay blocked or missing media: keep toggle visible only if media is valid
          if (bgMusic.error) {
            hideAudioToggle();
          } else if (audioToggle) {
            audioToggle.classList.remove('is-hidden');
            updateAudioUI(false);
          }
        });
    } else {
      updateAudioUI(true);
      fadeVolumeTo(TARGET_VOLUME, FADE_IN_MS);
    }
  }

  if (audioToggle) {
    audioToggle.addEventListener('click', function () {
      if (!bgMusic || !audioAvailable) return;
      if (isPlaying) {
        updateAudioUI(false);
        fadeVolumeTo(0, TOGGLE_FADE_MS, function () {
          bgMusic.pause();
        });
      } else {
        const playPromise = bgMusic.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(function () {
              updateAudioUI(true);
              fadeVolumeTo(TARGET_VOLUME, TOGGLE_FADE_MS);
            })
            .catch(function () {
              hideAudioToggle();
            });
        } else {
          updateAudioUI(true);
          fadeVolumeTo(TARGET_VOLUME, TOGGLE_FADE_MS);
        }
      }
    });
  }

  /* -----------------------------------------------------------------
     2. Missing Image Editorial Fallback
     ----------------------------------------------------------------- */
  function attachImageFallbacks() {
    const images = document.querySelectorAll('img[data-fallback-label]');
    images.forEach(function (img) {
      function applyFallback() {
        const parent = img.parentElement;
        if (!parent || parent.querySelector('.img-fallback-plate')) return;

        img.style.display = 'none';

        const plate = document.createElement('div');
        plate.className = 'img-fallback-plate';
        plate.setAttribute('role', 'img');
        plate.setAttribute('aria-label', img.alt || 'Image placeholder');

        const code = img.getAttribute('data-fallback-code') || 'ARCHIVE PLATE';
        const title = img.getAttribute('data-fallback-title') || 'Frame Pending';
        const fileLabel = img.getAttribute('data-fallback-label') || 'IMAGE';

        const codeEl = document.createElement('span');
        codeEl.className = 'img-fallback-code';
        codeEl.textContent = code;

        const titleEl = document.createElement('span');
        titleEl.className = 'img-fallback-title';
        titleEl.textContent = title;

        const fileEl = document.createElement('span');
        fileEl.className = 'img-fallback-file';
        fileEl.textContent = fileLabel;

        plate.appendChild(codeEl);
        plate.appendChild(titleEl);
        plate.appendChild(fileEl);
        parent.appendChild(plate);
      }

      img.addEventListener('error', applyFallback, { once: true });
      if (img.complete && img.naturalWidth === 0) {
        applyFallback();
      }
    });
  }

  attachImageFallbacks();

  /* -----------------------------------------------------------------
     3. Section 0: Curtain Reveal
     ----------------------------------------------------------------- */
  if (openCurtainBtn && curtain) {
    openCurtainBtn.addEventListener('click', function () {
      if (curtain.classList.contains('is-opening')) return;

      curtain.classList.add('is-opening');
      body.classList.remove('is-locked');
      body.classList.add('is-revealed');

      // Trigger audio gently on user gesture
      startMusicWithFade();

      window.setTimeout(function () {
        curtain.classList.add('is-gone');
      }, 1350);
    });
  }

  /* -----------------------------------------------------------------
     4. Scroll Reveal Observer & Audio Toggle Contrast
     ----------------------------------------------------------------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add('is-visible');
    });
  }

  // Flip floating audio toggle style when overlapping dark Smoke Break section
  const smokeSection = document.getElementById('smoke-break');
  if (smokeSection && audioToggle && 'IntersectionObserver' in window) {
    const darkObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          audioToggle.classList.toggle('is-on-dark', entry.isIntersecting);
        });
      },
      { rootMargin: '-86% 0px -2% 0px', threshold: 0 }
    );
    darkObserver.observe(smokeSection);
  }

  /* -----------------------------------------------------------------
     5. Section 1: Flip Cards
     ----------------------------------------------------------------- */
  const flipCards = document.querySelectorAll('[data-flip-card]');
  flipCards.forEach(function (card) {
    const inner = card.querySelector('.flip-card-inner');
    if (!inner) return;

    function toggleFlip() {
      const nextState = !card.classList.contains('is-flipped');
      card.classList.toggle('is-flipped', nextState);
      inner.setAttribute('aria-expanded', String(nextState));
    }

    inner.addEventListener('click', toggleFlip);
    inner.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleFlip();
      }
    });
  });

  /* -----------------------------------------------------------------
     6. Section 2: The Two Sides Toggle
     ----------------------------------------------------------------- */
  const twoSidesSection = document.getElementById('two-sides');
  const sideBtns = document.querySelectorAll('[data-side-btn]');
  const panelSpice = document.getElementById('panel-spice');
  const panelSoft = document.getElementById('panel-soft');
  let sideSwitchTimer = null;

  function switchSide(targetMode) {
    if (!twoSidesSection || !panelSpice || !panelSoft) return;
    if (twoSidesSection.getAttribute('data-mode') === targetMode) return;

    twoSidesSection.setAttribute('data-mode', targetMode);

    sideBtns.forEach(function (b) {
      const active = b.getAttribute('data-side-btn') === targetMode;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });

    const incoming = targetMode === 'spice' ? panelSpice : panelSoft;
    const outgoing = targetMode === 'spice' ? panelSoft : panelSpice;

    if (sideSwitchTimer !== null) {
      window.clearTimeout(sideSwitchTimer);
    }

    outgoing.classList.remove('is-active');
    sideSwitchTimer = window.setTimeout(function () {
      outgoing.hidden = true;
      incoming.hidden = false;
      // Force reflow so fade-in triggers cleanly
      void incoming.offsetWidth;
      incoming.classList.add('is-active');
    }, 240);
  }

  sideBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchSide(btn.getAttribute('data-side-btn'));
    });
  });

  /* -----------------------------------------------------------------
     7. Section 3: The Smoke Break Reveal
     ----------------------------------------------------------------- */
  const smokeStage = document.querySelector('.smoke-stage');
  const smokeFrame = document.getElementById('smoke-frame');
  const clearAirBtn = document.getElementById('clear-air-btn');

  function toggleSmoke() {
    if (!smokeStage || !clearAirBtn || !smokeFrame) return;
    const cleared = smokeStage.classList.toggle('is-cleared');
    clearAirBtn.setAttribute('aria-pressed', String(cleared));
    smokeFrame.setAttribute('aria-pressed', String(cleared));
    clearAirBtn.textContent = cleared ? 'Bring back the haze' : 'Clear the air';
  }

  if (clearAirBtn) {
    clearAirBtn.addEventListener('click', toggleSmoke);
  }

  if (smokeFrame) {
    smokeFrame.addEventListener('click', toggleSmoke);
    smokeFrame.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleSmoke();
      }
    });
  }

  /* -----------------------------------------------------------------
     8. Section 4: Gallery Lightbox
     ----------------------------------------------------------------- */
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');
  const galleryTriggers = Array.from(document.querySelectorAll('.gallery-trigger'));
  let activeIndex = -1;
  let lastFocusedEl = null;

  function renderLightboxItem(index) {
    if (!galleryTriggers.length || !lightboxImg || !lightboxCaption) return;
    activeIndex = (index + galleryTriggers.length) % galleryTriggers.length;
    const trigger = galleryTriggers[activeIndex];
    const src = trigger.getAttribute('data-lightbox-src') || '';
    const caption = trigger.getAttribute('data-lightbox-caption') || '';
    const thumb = trigger.querySelector('img');

    lightboxImg.src = src;
    lightboxImg.alt = thumb ? thumb.alt : caption;
    lightboxCaption.textContent = caption;
  }

  function openLightbox(index, opener) {
    if (!lightbox) return;
    lastFocusedEl = opener || document.activeElement;
    renderLightboxItem(index);
    lightbox.hidden = false;
    body.style.overflow = 'hidden';
    const closeBtn = lightbox.querySelector('.lightbox-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
  }

  galleryTriggers.forEach(function (trigger, index) {
    trigger.addEventListener('click', function () {
      openLightbox(index, trigger);
    });
  });

  if (lightbox) {
    lightbox.querySelectorAll('[data-lightbox-close]').forEach(function (el) {
      el.addEventListener('click', closeLightbox);
    });

    // Touch swipe left/right navigation on mobile
    let touchStartX = 0;
    let touchStartY = 0;

    lightbox.addEventListener(
      'touchstart',
      function (event) {
        if (!event.touches || event.touches.length !== 1) return;
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
      },
      { passive: true }
    );

    lightbox.addEventListener(
      'touchend',
      function (event) {
        if (lightbox.hidden || !event.changedTouches || event.changedTouches.length !== 1) return;
        const deltaX = event.changedTouches[0].clientX - touchStartX;
        const deltaY = event.changedTouches[0].clientY - touchStartY;
        if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.4) {
          if (deltaX < 0) {
            renderLightboxItem(activeIndex + 1);
          } else {
            renderLightboxItem(activeIndex - 1);
          }
        }
      },
      { passive: true }
    );
  }

  if (lightboxPrev) {
    lightboxPrev.addEventListener('click', function () {
      renderLightboxItem(activeIndex - 1);
    });
  }

  if (lightboxNext) {
    lightboxNext.addEventListener('click', function () {
      renderLightboxItem(activeIndex + 1);
    });
  }

  document.addEventListener('keydown', function (event) {
    if (!lightbox || lightbox.hidden) return;
    if (event.key === 'Escape') {
      closeLightbox();
    } else if (event.key === 'ArrowLeft') {
      renderLightboxItem(activeIndex - 1);
    } else if (event.key === 'ArrowRight') {
      renderLightboxItem(activeIndex + 1);
    }
  });

  /* -----------------------------------------------------------------
     9. Section 5: Wax-Sealed Envelope
     ----------------------------------------------------------------- */
  const vaultStage = document.querySelector('.vault-stage');
  const waxSealBtn = document.getElementById('wax-seal-btn');
  const vaultLetter = document.getElementById('vault-letter');
  const vaultPrompt = document.getElementById('vault-prompt');
  const refoldBtn = document.getElementById('refold-letter-btn');

  function setEnvelopeOpen(open) {
    if (!vaultStage || !waxSealBtn || !vaultLetter) return;
    vaultStage.classList.toggle('is-open', open);
    waxSealBtn.setAttribute('aria-expanded', String(open));
    vaultLetter.setAttribute('aria-hidden', String(!open));
    if (vaultPrompt) {
      vaultPrompt.textContent = open ? 'Opened with care' : 'Tap the seal to read';
    }
    if (open) {
      window.setTimeout(function () {
        vaultLetter.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 480);
    }
  }

  if (waxSealBtn) {
    waxSealBtn.addEventListener('click', function () {
      setEnvelopeOpen(true);
    });
  }

  if (refoldBtn) {
    refoldBtn.addEventListener('click', function () {
      setEnvelopeOpen(false);
    });
  }
})();
