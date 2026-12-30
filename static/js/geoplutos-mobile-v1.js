(() => {
    'use strict';

    // GEOPLUTOS is currently a phone-only addition. Keep existing tablet routing.
    if (document.documentElement.matches('.ev-tablet-portrait, .ev-tablet-landscape')) {
        location.replace('mobile.html#projects');
        return;
    }
    const page = document.querySelector('.gpm-page');
    const details = document.getElementById('gpm-details');
    const video = details.querySelector('.gpm-video');
    const playButton = details.querySelector('.gpm-play');
    const message = details.querySelector('.gpm-message');
    const playback = details.querySelector('.gpm-playback');
    const countdown = details.querySelector('.gpm-countdown');
    const skip = details.querySelector('.gpm-skip');
    const endCopy = details.querySelector('.gpm-end-copy');
    const originalVideoSrc = video.src;
    let active = false;
    let attempt = 0;
    let pending = false;
    let finished = false;
    let rewindOnVisit = false;
    let skipPending = false;
    let skipSeeking = false;
    let skipTarget = null;
    let skipDownload = null;
    let localVideoUrl = null;
    let skipTimer = null;

    function hideFeedback() {
        playButton.hidden = true;
        message.hidden = true;
    }

    function updateCountdown() {
        playback.hidden = !active || finished || Boolean(video.error);
        skip.disabled = skipPending;
        const d = video.duration;
        if (!Number.isFinite(d) || d <= 0) {
            countdown.textContent = '--:--';
            return;
        }
        const remaining = Math.max(0, Math.ceil(d - video.currentTime));
        countdown.textContent = String(Math.floor(remaining / 60)).padStart(2, '0') +
            ':' + String(remaining % 60).padStart(2, '0');
    }

    function cancelSkip() {
        skipPending = false;
        skipSeeking = false;
        skipTarget = null;
        if (skipDownload) {
            skipDownload.abort();
            skipDownload = null;
        }
        clearTimeout(skipTimer);
        skipTimer = null;
    }

    function unavailable() {
        cancelSkip();
        hideFeedback();
        updateCountdown();
        if (!active) return;
        message.textContent = 'The project video is not available yet.';
        message.hidden = false;
    }

    function revealEnd() {
        if (finished) return;
        ++attempt;
        cancelSkip();
        video.pause();
        finished = true;
        rewindOnVisit = false;
        hideFeedback();
        details.classList.add('gpm-complete');
        endCopy.hidden = false;
        updateCountdown();
    }

    function resetEnd() {
        endCopy.hidden = true;
        details.classList.remove('gpm-complete');
        finished = false;
        rewindOnVisit = false;
        video.currentTime = 0;
        updateCountdown();
    }

    function play() {
        if (!active || document.hidden || skipPending) return;
        if (video.error) {
            unavailable();
            return;
        }
        hideFeedback();
        if (finished) {
            if (!rewindOnVisit) return;
            resetEnd();
        }
        updateCountdown();
        const token = ++attempt;
        video.muted = true;
        Promise.resolve(video.play()).then(() => {
            if (token !== attempt || !active || document.hidden || skipPending || finished) return;
            hideFeedback();
        }).catch(() => {
            if (token !== attempt || !active || document.hidden || skipPending || finished) return;
            if (video.error) unavailable();
            else playButton.hidden = false;
        });
    }

    function failSkip() {
        cancelSkip();
        updateCountdown();
        if (!active || finished) return;
        playButton.hidden = false;
        message.textContent = 'Unable to skip. Play the video to continue.';
        message.hidden = false;
    }

    function finishSkipIfReady() {
        if (!skipPending || !active || video.seeking || video.readyState < 2 ||
            skipTarget === null || Math.abs(video.currentTime - skipTarget) > 0.06) return false;
        revealEnd();
        return true;
    }

    function makeSeekable() {
        // Only fall back to a local, seekable copy when the host cannot serve ranges.
        if (!skipPending || !active || skipDownload) return;
        if (localVideoUrl) { failSkip(); return; }
        const controller = new AbortController();
        skipDownload = controller;
        const stillCurrent = () => skipPending && active && !controller.signal.aborted;
        fetch(originalVideoSrc, { signal: controller.signal })
            .then(response => {
                if (!response.ok) throw new Error('Video download failed');
                return response.blob();
            })
            .then(blob => {
                if (!stillCurrent()) return;
                if (!blob.size) throw new Error('Empty video');
                localVideoUrl = URL.createObjectURL(blob);
                skipSeeking = false;
                skipTarget = null;
                video.src = localVideoUrl;
                video.preload = 'auto';
                video.load();
            })
            .catch(() => { if (stillCurrent()) failSkip(); })
            .finally(() => { if (skipDownload === controller) skipDownload = null; });
    }

    function seekFinalFrame() {
        if (!skipPending || !active || finished || skipSeeking) return;
        const d = video.duration;
        if (!Number.isFinite(d) || d <= 0) return;
        skipTarget = Math.max(0, d - 0.001);
        const ranges = video.seekable;
        let seekable = false;
        for (let i = 0; i < ranges.length; ++i) {
            if (ranges.start(i) <= skipTarget && ranges.end(i) >= skipTarget) {
                seekable = true;
                break;
            }
        }
        if (!seekable) { makeSeekable(); return; }
        try {
            skipSeeking = true;
            video.currentTime = skipTarget;
            if (!video.seeking && finishSkipIfReady()) return;
        } catch (_) {
            skipSeeking = false;
            makeSeekable();
        }
    }

    function requestSkip() {
        if (!active || finished || skipPending || video.error) return;
        ++attempt;
        skipPending = true;
        video.pause();
        playButton.hidden = true;
        message.textContent = 'Skipping video…';
        message.hidden = false;
        updateCountdown();
        // Handle a tap before metadata is ready, without requiring a second tap.
        skipTimer = setTimeout(() => { if (skipPending) failSkip(); }, 60000);
        if (video.readyState === 0) {
            video.preload = 'metadata';
            video.load();
        } else seekFinalFrame();
    }

    function sync() {
        pending = false;
        const panel = details.getBoundingClientRect();
        const viewport = page.getBoundingClientRect();
        const overlap = Math.max(0, Math.min(panel.bottom, viewport.bottom) -
            Math.max(panel.top, viewport.top));
        if (!document.hidden && finished && overlap <= viewport.height * 0.05) {
            rewindOnVisit = true;
        }
        const visible = !document.hidden && overlap >= viewport.height * 0.6;
        if (visible === active) return;
        active = visible;
        if (active) play();
        else {
            ++attempt;
            cancelSkip();
            video.pause();
            hideFeedback();
            updateCountdown();
        }
    }

    function scheduleSync() {
        if (!pending) {
            pending = true;
            requestAnimationFrame(sync);
        }
    }

    // Native scrolling in both directions. Tapping an arrow is a single click.
    document.querySelectorAll('.gpm-nav').forEach(link => {
        link.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            const target = document.querySelector(link.hash);
            if (!target) return;
            event.preventDefault();
            target.scrollIntoView({
                block: 'start',
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
            });
            scheduleSync();
        });
    });

    playButton.addEventListener('click', play);
    skip.addEventListener('click', requestSkip);
    video.addEventListener('error', unavailable);
    video.addEventListener('ended', () => { if (active) revealEnd(); });
    video.addEventListener('loadedmetadata', () => {
        updateCountdown();
        if (skipPending) seekFinalFrame();
    });
    video.addEventListener('durationchange', updateCountdown);
    video.addEventListener('timeupdate', () => {
        updateCountdown();
        if (skipPending) finishSkipIfReady();
    });
    video.addEventListener('seeked', () => {
        if (!skipPending) return;
        skipSeeking = false;
        if (!finishSkipIfReady() && video.readyState >= 2 &&
            skipTarget !== null && Math.abs(video.currentTime - skipTarget) > 0.06) makeSeekable();
    });
    ['loadeddata', 'canplay'].forEach(event => video.addEventListener(event, () => {
        if (skipPending && !finishSkipIfReady() && !skipSeeking) seekFinalFrame();
    }));
    page.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pagehide', event => {
        active = false;
        ++attempt;
        cancelSkip();
        video.pause();
        hideFeedback();
        updateCountdown();
        if (!event.persisted && localVideoUrl) URL.revokeObjectURL(localVideoUrl);
    });
    window.addEventListener('pageshow', scheduleSync);
    scheduleSync();
})();
