const menuButton = document.querySelector('.menu-button');
const menuDrawer = document.querySelector('.menu-drawer');
const drawerClose = document.querySelector('.drawer-close');
const drawerBackdrop = document.querySelector('.drawer-backdrop');
const drawerLinks = menuDrawer.querySelectorAll('a');

function openMenu() {
  menuDrawer.classList.add('is-open');
  menuDrawer.setAttribute('aria-hidden', 'false');
  menuButton.setAttribute('aria-expanded', 'true');
  menuButton.setAttribute('aria-label', 'Close menu');
  drawerBackdrop.hidden = false;
  document.body.style.overflow = 'hidden';
  drawerClose.focus();
}

function closeMenu({ restoreFocus = true } = {}) {
  menuDrawer.classList.remove('is-open');
  menuDrawer.setAttribute('aria-hidden', 'true');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Open menu');
  drawerBackdrop.hidden = true;
  document.body.style.overflow = '';
  if (restoreFocus) menuButton.focus();
}

menuButton.addEventListener('click', () => {
  if (menuDrawer.classList.contains('is-open')) closeMenu();
  else openMenu();
});

drawerClose.addEventListener('click', () => closeMenu());
drawerBackdrop.addEventListener('click', () => closeMenu());
drawerLinks.forEach((link) => link.addEventListener('click', () => closeMenu({ restoreFocus: false })));

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuDrawer.classList.contains('is-open')) closeMenu();

  if (event.key === 'Tab' && menuDrawer.classList.contains('is-open')) {
    const focusable = menuDrawer.querySelectorAll('button, a[href]');
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

const subscribeForm = document.querySelector('.subscribe-form');
const emailInput = document.querySelector('#email');
const formMessage = document.querySelector('.form-message');

subscribeForm.addEventListener('submit', (event) => {
  event.preventDefault();

  if (!emailInput.validity.valid) {
    formMessage.textContent = 'Please enter a valid email address.';
    emailInput.setAttribute('aria-invalid', 'true');
    emailInput.focus();
    return;
  }

  emailInput.removeAttribute('aria-invalid');
  formMessage.textContent = 'Thanks — you’re on the list.';
  subscribeForm.reset();
});

document.querySelector('#year').textContent = new Date().getFullYear();

const teamGrid = document.querySelector('.team-grid');
const teamDetails = document.querySelector('#team-details');

teamGrid.addEventListener('click', (event) => {
  const teamButton = event.target.closest('[data-team-select]');
  if (!teamButton) return;

  const selectedTeam = teamButton.dataset.teamSelect;
  teamGrid.querySelectorAll('[data-team-select]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button === teamButton));
  });

  teamDetails.querySelectorAll('[data-team-detail]').forEach((detail) => {
    detail.hidden = detail.dataset.teamDetail !== selectedTeam;
  });
  teamDetails.hidden = false;
});

const hero = document.querySelector('.hero');
const idleVideo = document.querySelector('[data-hero-video="idle"]');
const scrollVideo = document.querySelector('[data-hero-video="scroll"]');
const endVideo = document.querySelector('[data-hero-video="end"]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (hero && idleVideo && scrollVideo && endVideo) {
  let scrollTriggerInstance;
  let scrollMetadataReady = scrollVideo.readyState >= HTMLMediaElement.HAVE_METADATA;
  let scrollVideoReady = scrollVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
  let endVideoReady = endVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
  let scrollVideoLoadStarted = false;
  let animationProgress = 0;
  let isDestroyed = false;
  let seekFrame;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const setOpacity = (video, opacity) => {
    video.style.opacity = String(clamp(opacity, 0, 1));
  };

  const setInitialState = () => {
    setOpacity(idleVideo, 1);
    setOpacity(scrollVideo, 0);
    setOpacity(endVideo, 0);
    hero.classList.toggle(
      'is-animated',
      idleVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
    );
  };

  const seekScrollVideo = () => {
    seekFrame = undefined;
    if (!scrollMetadataReady || reducedMotion.matches || isDestroyed) return;

    const scrollStart = 0.025;
    const scrollEnd = 0.84;
    const progress = clamp((animationProgress - scrollStart) / (scrollEnd - scrollStart), 0, 1);
    const lastFrameTime = Math.max(0, scrollVideo.duration - 0.001);
    const targetTime = progress * lastFrameTime;

    if (!Number.isFinite(targetTime) || scrollVideo.seeking) return;
    if (Math.abs(scrollVideo.currentTime - targetTime) > 0.025) {
      scrollVideo.currentTime = targetTime;
    } else if (
      !scrollVideoReady &&
      scrollVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
    ) {
      scrollVideoReady = true;
      syncAnimation(animationProgress);
    }
  };

  const scheduleVideoSeek = () => {
    if (seekFrame !== undefined) return;
    seekFrame = window.requestAnimationFrame(seekScrollVideo);
  };

  const syncAnimation = (progress) => {
    animationProgress = clamp(progress, 0, 1);
    if (animationProgress < 0.0001) animationProgress = 0;
    if (reducedMotion.matches || isDestroyed) return;

    document.body.classList.toggle(
      'hero-animation-active',
      animationProgress > 0
    );

    if (animationProgress > 0 && !scrollVideoReady) {
      idleVideo.play().catch(() => {});
      if (!scrollVideoLoadStarted) {
        scrollVideoLoadStarted = true;
        scrollVideo.load();
      }
      if (scrollMetadataReady) scheduleVideoSeek();
      setInitialState();
      return;
    }

    const idleFadeEnd = 0.025;
    const scrollEnd = 0.84;
    const endingFadeStart = 0.84;
    const endingFadeEnd = 0.96;
    const idleOpacity = 1 - clamp(animationProgress / idleFadeEnd, 0, 1);
    const endingOpacity = endVideoReady
      ? clamp((animationProgress - endingFadeStart) / (endingFadeEnd - endingFadeStart), 0, 1)
      : 0;
    const scrollOpacity = clamp(1 - idleOpacity - endingOpacity, 0, 1);

    setOpacity(idleVideo, idleOpacity);
    setOpacity(scrollVideo, scrollOpacity);
    setOpacity(endVideo, endingOpacity);
    hero.classList.toggle('is-animated', animationProgress > 0);

    if (animationProgress > 0) {
      idleVideo.pause();
      if (!scrollVideoLoadStarted) {
        scrollVideoLoadStarted = true;
        scrollVideo.load();
      }
      if (!endVideoReady && endVideo.networkState === HTMLMediaElement.NETWORK_EMPTY) {
        endVideo.load();
      }
    }

    if (scrollVideoReady) {
      scheduleVideoSeek();
      if (animationProgress >= scrollEnd) scrollVideo.pause();
      else if (animationProgress > idleFadeEnd) scrollVideo.pause();
    }

    if (endingOpacity > 0 && endVideoReady) {
      if (endVideo.paused) {
        endVideo.play().catch(() => {
          if (animationProgress >= endingFadeEnd) setOpacity(endVideo, 0);
        });
      }
    } else {
      endVideo.pause();
    }

    if (animationProgress <= 0) {
      setInitialState();
      if (idleVideo.paused) idleVideo.play().catch(() => {});
    }
  };

  const setupScrollAnimation = () => {
    if (
      isDestroyed ||
      reducedMotion.matches ||
      !window.gsap ||
      !window.ScrollTrigger ||
      scrollTriggerInstance
    ) return;

    window.gsap.registerPlugin(window.ScrollTrigger);
    scrollTriggerInstance = window.ScrollTrigger.create({
      trigger: hero,
      start: 'top top',
      end: () => `+=${Math.round(window.innerHeight * 1.5)}`,
      pin: true,
      pinSpacing: true,
      scrub: true,
      invalidateOnRefresh: true,
      onEnter: () => {
        if (!scrollVideoLoadStarted) {
          scrollVideoLoadStarted = true;
          scrollVideo.load();
        }
        if (endVideo.networkState === HTMLMediaElement.NETWORK_EMPTY) endVideo.load();
      },
      onUpdate: (self) => syncAnimation(self.progress),
      onLeave: () => document.body.classList.remove('hero-animation-active'),
      onLeaveBack: () => {
        document.body.classList.remove('hero-animation-active');
        syncAnimation(0);
      }
    });
  };

  const handleScrollVideoMetadata = () => {
    if (!Number.isFinite(scrollVideo.duration) || scrollVideo.duration <= 0) {
      console.error('The homepage scroll animation video has no valid duration.');
      return;
    }
    scrollMetadataReady = true;
    if (scrollVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      scheduleVideoSeek();
    }
  };

  const handleScrollVideoData = () => {
    if (scrollMetadataReady) scheduleVideoSeek();
  };

  const handleScrollVideoSeeked = () => {
    if (scrollMetadataReady) {
      scrollVideoReady = true;
      syncAnimation(animationProgress);
    }
  };

  const handleEndVideoReady = () => {
    endVideoReady = endVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
    if (endVideoReady) syncAnimation(animationProgress);
  };

  const handleMotionPreference = () => {
    if (reducedMotion.matches) {
      isDestroyed = true;
      scrollTriggerInstance?.kill();
      scrollTriggerInstance = null;
      if (seekFrame !== undefined) window.cancelAnimationFrame(seekFrame);
      seekFrame = undefined;
      idleVideo.pause();
      scrollVideo.pause();
      endVideo.pause();
      setOpacity(idleVideo, 0);
      setOpacity(scrollVideo, 0);
      setOpacity(endVideo, 0);
      hero.classList.remove('is-animated');
      document.body.classList.remove('hero-animation-active');
      return;
    }

    isDestroyed = false;
    animationProgress = 0;
    setInitialState();
    document.body.classList.remove('hero-animation-active');
    idleVideo.play().catch(() => {});
    setupScrollAnimation();
  };

  idleVideo.addEventListener('loadedmetadata', () => {
    if (!reducedMotion.matches && animationProgress === 0) {
      idleVideo.play().catch(() => {});
    }
  }, { once: true });

  scrollVideo.addEventListener('loadedmetadata', handleScrollVideoMetadata);
  scrollVideo.addEventListener('loadeddata', handleScrollVideoData);
  scrollVideo.addEventListener('seeked', handleScrollVideoSeeked);
  scrollVideo.addEventListener('error', () => {
    scrollVideoReady = false;
    console.error('Failed to load the homepage scroll animation video.');
  });
  endVideo.addEventListener('loadeddata', handleEndVideoReady);
  endVideo.addEventListener('canplay', handleEndVideoReady);
  endVideo.addEventListener('error', () => {
    endVideoReady = false;
    console.error('Failed to load the homepage ending idle video.');
  });

  reducedMotion.addEventListener?.('change', handleMotionPreference);
  if (!reducedMotion.matches) {
    setInitialState();
    idleVideo.play().catch(() => {});
    setupScrollAnimation();
  }
}
