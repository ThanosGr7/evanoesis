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


// MOBILE DRACON VIDEO V3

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
    let lastY = window.scrollY;
    let scrollingDown = true;
    let lastPage = document.body.dataset.page;
    let scrollPending = false;

    function bannerVisible() {
        const r = art.getBoundingClientRect();

        if (r.height <= 0 || r.width <= 0) {
            return false;
        }

        const visibleHeight = Math.max(
            0,
            Math.min(r.bottom, window.innerHeight)
                - Math.max(r.top, 0)
        );

        return visibleHeight / r.height >= 0.35;
    }

    function eligible() {
        return document.body.dataset.page === "projects"
            && scrollingDown
            && !document.hidden
            && !reducedMotion.matches
            && bannerVisible();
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

        const promise = video.play();

        if (promise) {
            promise.catch(() => {
                showArtwork();
            });
        }
    }

    updateVideo = function () {

        const page = document.body.dataset.page;

        if (page !== lastPage) {
            lastPage = page;
            lastY = window.scrollY;
            scrollingDown = true;
        }

        if (!eligible()) {
            stopVideo();
            return;
        }

        if (!active) {
            active = true;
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

        // Three-second interval between complete plays.

        restartTimer = setTimeout(() => {

            restartTimer = null;

            if (!active || !eligible()) return;

            rewind();
            playVideo();

        }, 3000);
    });

    video.addEventListener("error", stopVideo);

    // Stop immediately when the user scrolls upwards.
    // Resume when scrolling down and the banner is visible.

    window.addEventListener("scroll", () => {

        if (scrollPending) return;

        scrollPending = true;

        requestAnimationFrame(() => {

            const currentY = window.scrollY;

            if (currentY > lastY + 1) {
                scrollingDown = true;
            } else if (currentY < lastY - 1) {
                scrollingDown = false;
            }

            lastY = currentY;
            scrollPending = false;

            updateVideo();
        });

    }, { passive: true });

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(
            updateVideo,
            { threshold: [0, 0.35, 1] }
        );

        observer.observe(art);
    }

    window.addEventListener("resize", updateVideo);
    window.addEventListener("pagehide", stopVideo);
    window.addEventListener("pageshow", updateVideo);

    document.addEventListener(
        "visibilitychange", updateVideo
    );

    if (reducedMotion.addEventListener) {
        reducedMotion.addEventListener(
            "change", updateVideo
        );
    }

    updateVideo();
})();
