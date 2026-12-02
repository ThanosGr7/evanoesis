(() => {
    "use strict";

    const pages = ["home", "projects", "about", "contact"];
    const sections = document.querySelectorAll(".mp-main > section");
    const menu = document.querySelectorAll(".mp-nav a");

    let updateVideo = () => {};

    function showPage() {
        const requested = location.hash.slice(1);
        const page = pages.includes(requested) ? requested : "home";

        document.body.dataset.page = page;

        sections.forEach(section => {
            section.hidden = section.dataset.page !== page;
        });

        menu.forEach(link => {
            if (link.hash === "#" + page) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });

        window.scrollTo(0, 0);
        updateVideo();
    }

    document.querySelectorAll(
        ".mp-main [data-content]"
    ).forEach(button => {
        button.addEventListener("click", () => {
            const page = button.dataset.content;
            if (pages.includes(page)) {
                location.hash = page;
            }
        });
    });

    document.querySelectorAll(
        "[data-evanoesis-detail]"
    ).forEach(button => {
        button.addEventListener("click", () => {
            const project = button.dataset.evanoesisDetail;

            if (["code-evryma", "dracon-rei"].includes(project)) {
                location.assign("mobile-project-" + project + ".html");
            }
        });
    });

    window.addEventListener("hashchange", showPage);

    showPage();



// MOBILE DRACON CONTINUOUS LOOP V4

    const art = document.querySelector(
        "[data-dracon-hover] .dp-card-art"
    );

    if (!art) return;

    const video = document.createElement("video");

    video.className = "mp-dracon-video";
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = false;
    video.controls = false;
    video.preload = "none";

    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("aria-hidden", "true");

    video.disablePictureInPicture = true;
    video.disableRemotePlayback = true;

    art.appendChild(video);

    const reducedMotion = matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    let active = false;
    let restartTimer = null;
    let generation = 0;
    let pageExited = false;
    let autoplayBlocked = false;

    function eligible() {
        return document.body.dataset.page === "projects"
            && !pageExited
            && !reducedMotion.matches;
    }

    function showArtwork() {
        video.classList.remove("mp-video-playing");
    }

    function rewind() {
        try {
            video.currentTime = 0;
        } catch (_) {}
    }

    function stopVideo() {
        active = false;
        generation++;
        autoplayBlocked = false;

        clearTimeout(restartTimer);
        restartTimer = null;

        video.pause();
        rewind();
        showArtwork();
    }

    function playVideo() {
        if (!active || !eligible()) return;

        if (!video.hasAttribute("src")) {
            video.src =
                "static/videos/dracon-rei-portfolio-hover.mp4";
        }

        video.muted = true;
        autoplayBlocked = false;

        const attempt = generation;

        try {
            const result = video.play();

            if (result && result.catch) {
                result.catch(() => {
                    if (attempt !== generation) return;

                    autoplayBlocked = true;
                    showArtwork();
                });
            }
        } catch (_) {
            autoplayBlocked = true;
            showArtwork();
        }
    }

    updateVideo = function () {

        if (!eligible()) {
            stopVideo();
            return;
        }

        if (!active) {
            active = true;
            generation++;
            rewind();
            playVideo();
        }
    };

    video.addEventListener("playing", () => {

        if (!active || !eligible()) {
            stopVideo();
            return;
        }

        video.classList.add("mp-video-playing");
    });

    video.addEventListener("ended", () => {

        showArtwork();

        clearTimeout(restartTimer);

        if (!active || !eligible()) return;

        // Display the original artwork for three seconds.
        // Then restart playback from the beginning.

        restartTimer = setTimeout(() => {

            restartTimer = null;

            if (!active || !eligible()) return;

            rewind();
            playVideo();

        }, 3000);
    });

    video.addEventListener("error", () => {
        showArtwork();
        autoplayBlocked = true;
    });

    // Retry if the mobile browser initially blocks autoplay.

    document.addEventListener("click", () => {

        if (active && eligible() && autoplayBlocked
            && restartTimer === null) {

            playVideo();
        }
    });

    // No scroll handlers.
    // No visibility or intersection-based stopping.

    window.addEventListener("pagehide", () => {
        pageExited = true;
        stopVideo();
    });

    window.addEventListener("pageshow", () => {
        pageExited = false;
        updateVideo();
    });

    if (reducedMotion.addEventListener) {
        reducedMotion.addEventListener(
            "change", updateVideo
        );
    }

    updateVideo();
})();
