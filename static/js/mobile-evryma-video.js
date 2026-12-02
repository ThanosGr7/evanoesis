(() => {
    'use strict';
    const dialog = document.getElementById('project-video-dialog');
    const mount = document.getElementById('project-video-mount');
    const title = document.getElementById('project-video-title');
    const fallback = document.getElementById('project-video-external');
    const close = document.getElementById('project-video-close');
    if (!dialog || !mount || !title || !fallback || !close ||
        typeof dialog.showModal !== 'function') return;

    const videos = Object.freeze({
        promo: { id: '7qqpCf0nsQ8', title: 'CODE EVRYMA — Promo video' },
        trailer: { id: 'VyF2eIYMc6I', title: 'CODE EVRYMA — Cinematic trailer' }
    });
    let opener = null;

    function clearPlayer() {
        mount.replaceChildren();
        document.documentElement.classList.remove('project-video-open');
        if (opener) opener.focus({ preventScroll: true });
        opener = null;
    }

    document.querySelectorAll('.project-media-action[data-project-video]').forEach(link => {
        link.addEventListener('click', event => {
            if (event.button !== 0 || event.ctrlKey || event.metaKey ||
                event.shiftKey || event.altKey) return;
            const key = link.dataset.projectVideo;
            if (!Object.prototype.hasOwnProperty.call(videos, key)) return;
            const video = videos[key];
            event.preventDefault();
            opener = link;
            title.textContent = video.title;
            fallback.href = 'https://youtu.be/' + video.id;
            dialog.showModal();
            document.documentElement.classList.add('project-video-open');
            const frame = document.createElement('iframe');
            frame.title = video.title;
            frame.referrerPolicy = 'strict-origin-when-cross-origin';
            frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
            frame.allowFullscreen = true;
            frame.src = 'https://www.youtube-nocookie.com/embed/' + video.id + '?autoplay=1&rel=0&playsinline=1';
            mount.replaceChildren(frame);
            close.focus({ preventScroll: true });
        });
    });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', clearPlayer);
    window.addEventListener('pagehide', () => {
        if (dialog.open) {
            mount.replaceChildren();
            dialog.close();
        }
    });
})();
