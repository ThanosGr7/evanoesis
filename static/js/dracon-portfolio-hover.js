/* DRACON REI: muted desktop hover and tablet-landscape portfolio preview. */
(function () {
    "use strict";
    const card = document.querySelector(".desktop-projects-v2 .dp-card[data-dracon-hover]");
    if (!card) return;
    const art = card.querySelector(".dp-card-art");
    if (!art) return;
    const mode = window.matchMedia("(min-width: 700px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    function tabletAuto() {
        return document.documentElement.classList.contains("ev-tablet-landscape") && motion.matches;
    }
    let video = null;
    let active = false;
    let generation = 0;
    let resetTimer = 0;

    function eligible() {
        return (mode.matches || tabletAuto()) && !document.hidden &&
            document.body.classList.contains("is-projects") &&
            document.body.classList.contains("dp-preview") &&
            card.getClientRects().length > 0;
    }

    function rewind() {
        if (video) {
            try { video.currentTime = 0; } catch (_) { /* Metadata may not be ready. */ }
        }
    }

    function stop(immediate) {
        active = false;
        generation += 1;
        card.classList.remove("dp-video-playing");
        window.clearTimeout(resetTimer);
        if (!video) return;
        video.pause();
        // Retain the last frame during the short fade, then rewind.
        if (immediate) rewind();
        else resetTimer = window.setTimeout(rewind, 190);
    }

    function createVideo() {
        const element = document.createElement("video");
        element.className = "dp-hover-video";
        element.setAttribute("aria-hidden", "true");
        element.tabIndex = -1;
        element.preload = "none";
        element.defaultMuted = true;
        element.muted = true;
        element.loop = true;
        element.playsInline = true;
        element.disablePictureInPicture = true;
        element.setAttribute("muted", "");
        element.setAttribute("playsinline", "");
        element.addEventListener("playing", function () {
            if (active && eligible()) card.classList.add("dp-video-playing");
            else stop(true);
        });
        element.addEventListener("error", function () {
            if (active) stop(true);
        });
        art.appendChild(element);
        element.src = "static/videos/dracon-rei-portfolio-hover.mp4?v=20261201-v1";
        return element;
    }

    function start(event) {
        if ((!tabletAuto() && (!event || event.pointerType !== "mouse")) || !eligible() || active) return;
        window.clearTimeout(resetTimer);
        if (!video) video = createVideo();
        if (video.error) return; // The existing image remains usable.
        active = true;
        const request = ++generation;
        rewind();
        try {
            const result = video.play();
            if (result && typeof result.catch === "function") {
                result.catch(function () {
                    if (request === generation) stop(true);
                });
            }
        } catch (_) {
            if (request === generation) stop(true);
        }
    }

    card.addEventListener("pointerenter", start);
    card.addEventListener("pointerleave", function () { if (!tabletAuto()) stop(false); });
    card.addEventListener("pointercancel", function () { if (!tabletAuto()) stop(true); });
    document.addEventListener("visibilitychange", function () {
        if (document.hidden) stop(true);
        else if (tabletAuto()) start();
    });
    window.addEventListener("pagehide", function () { stop(true); });
    window.addEventListener("blur", function () { stop(true); });
    window.addEventListener("focus", function () { if (tabletAuto()) start(); });
    window.addEventListener("pageshow", function () { if (tabletAuto()) start(); });
    // If device autoplay policy initially refuses muted video, retry on touch.
    card.addEventListener("pointerdown", function () { if (tabletAuto()) start(); });
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && active) stop(false);
    });
    function checkMode() {
        if (!eligible() && active) stop(true);
        else if (tabletAuto() && eligible() && !active) start();
    }
    if (mode.addEventListener) mode.addEventListener("change", checkMode);
    else mode.addListener(checkMode);
    if (motion.addEventListener) motion.addEventListener("change", checkMode);
    else motion.addListener(checkMode);
    new MutationObserver(checkMode).observe(document.body, {
        attributes: true, attributeFilter: ["class"]
    });
    checkMode();
})();
