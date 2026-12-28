
(function () {
  const page = document.querySelector('.dracon-page');
  if (!page) return;

  const toInfo = document.querySelector('.dracon-more');
  const toTop = document.querySelector('.dracon-to-top');
  const backButtons = document.querySelectorAll('.project-back-arrow');
  const allProjects = document.querySelector('.dracon-footer-left');

  function showInfo() {
    page.classList.add('is-on-info');
  }

  function showWelcome() {
    page.classList.remove('is-on-info');
  }

  if (toInfo) {
    toInfo.addEventListener('click', function () {
      showInfo();
    });
  }

  if (toTop) {
    toTop.addEventListener('click', function () {
      showWelcome();
    });
  }

  function backHandler(event) {
    if (event) event.preventDefault();
    try {
      const ref = document.referrer || "";
      if (window.history.length > 1 && ref && ref.indexOf(window.location.origin) === 0) {
        window.history.back();
      } else {
        window.location.href = "index.html";
      }
    } catch (e) {
      window.location.href = "index.html";
    }
  }

  backButtons.forEach(function (button) {
    button.addEventListener('click', backHandler);
  });

  if (allProjects) {
    allProjects.addEventListener('click', function (event) {
      event.preventDefault();
      window.location.href = 'index.html?section=projects';
    });
  }

  function preventSlideScroll(event) {
    const target = event.target;
    if (document.documentElement.classList.contains('ev-tablet-landscape') &&
        target && target.closest && target.closest('.dracon-dev-dialog, .dracon-v7-canvas')) return;
    const inScrollable = target && target.closest && target.closest('.dracon-slide-right');
    if (!inScrollable) {
      event.preventDefault();
    }
  }

  window.addEventListener('wheel', preventSlideScroll, { passive: false });
  window.addEventListener('touchmove', preventSlideScroll, { passive: false });
})();
