/* Preserve the originating project only when GEOPLUTOS was opened from Code Evryma. */
(() => {
    'use strict';
    if (new URLSearchParams(window.location.search).get('from') !== 'code-evryma') return;
    const back = document.querySelector('#gpm-welcome a.gpm-back');
    if (!back) return;
    back.setAttribute('href', 'mobile-project-code-evryma.html#project-portfolio');
    back.setAttribute('aria-label', 'Back to Code Evryma');
    back.setAttribute('title', 'Back to Code Evryma');
})();
