/* GEOPLUTOS desktop and landscape-tablet portfolio and detail page. */
(() => {
    "use strict";
    const source = document.currentScript;
    if (source && source.dataset.geoplutosPage === "portfolio") {
        const link = document.querySelector(".dp-card--geoplutos .dp-geoplutos-explore");
        if (!link) return;
        link.addEventListener("click", event => {
            if (event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
                event.metaKey || event.shiftKey || event.altKey) return;
            const origin = new URL(location.href);
            origin.searchParams.set("section", "projects");
            try { history.replaceState(history.state, "", origin.href); } catch (_) {}
            // The real href performs navigation even if JavaScript does not run.
        });
        return;
    }
    if (!source || source.dataset.geoplutosPage !== "detail") return;
    // Match the existing site's tablet classification without changing its shared router.
    // Portrait tablets use the mobile artwork; landscape tablets use this page.
    (() => {
        const mobileUA = /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(navigator.userAgent);
        const mobileHint = navigator.userAgentData && navigator.userAgentData.mobile === true;
        const coarse = matchMedia("(pointer: coarse)").matches;
        const shortEdge = Math.min(screen.width, screen.height);
        const explicitTablet = /iPad|Android/i.test(navigator.userAgent) && !mobileUA;
        const ipadDesktop = /Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
        const tablet = shortEdge >= 600 && (explicitTablet || ipadDesktop ||
            (!mobileUA && coarse && navigator.maxTouchPoints > 1 &&
                !matchMedia("(any-pointer: fine)").matches));
        if (tablet) {
            const orientation = matchMedia("(orientation: portrait)");
            const root = document.documentElement;
            let pending;
            function routeTablet() {
                const portrait = orientation.matches;
                root.classList.toggle("ev-tablet-portrait", portrait);
                root.classList.toggle("ev-tablet-landscape", !portrait);
                root.classList.add("gp-unsupported");
                const target = new URL(portrait ? "mobile-project-geoplutos.html" : "project-geoplutos-tablet.html", location.href);
                target.search = location.search;
                location.replace(target.href);
            }
            routeTablet();
            const changed = () => {
                clearTimeout(pending);
                pending = setTimeout(routeTablet, 220);
            };
            if (orientation.addEventListener) orientation.addEventListener("change", changed);
            else orientation.addListener(changed);
            return;
        }
        const touchPhone = coarse && shortEdge <= 600;
        if (mobileUA || mobileHint || touchPhone) {
            document.documentElement.classList.add("gp-unsupported");
            location.replace("index.html?section=projects");
        }
    })();
    // Run the unchanged presentation logic once its markup is available.
    document.addEventListener("DOMContentLoaded", () => {
        (() => {
            if (document.documentElement.classList.contains("gp-unsupported")) return;
            const page = document.querySelector(".gp-page");
            const welcome = document.getElementById("gp-welcome");
            const details = document.getElementById("gp-details");
            const more = page.querySelector(".gp-more");
            const back = page.querySelector(".gp-video-back");
            const video = page.querySelector(".gp-video");
            const retry = page.querySelector(".gp-play");
            const message = page.querySelector(".gp-video-message");
            const endOverlay = page.querySelector(".gp-end-overlay");
            const playback = page.querySelector(".gp-playback");
            const countdown = page.querySelector(".gp-countdown");
            const skip = page.querySelector(".gp-skip");
            let visit = 0;
            let skipPending = false;
            let skipSeeking = false;
            let skipDownload = null;
            let localVideoUrl = null;
            const originalVideoSrc = video.src;
            const showingVideo = () => page.classList.contains("gp-show-video");
            const completed = () => details.classList.contains("gp-video-complete");
            function updateVideoFrame() {
                const w = details.clientWidth;
                const h = details.clientHeight;
                if (!w || !h || !video.videoWidth || !video.videoHeight) return;
                const scale = Math.min(w / video.videoWidth, h / video.videoHeight);
                const x = Math.max(0, (w - video.videoWidth * scale) / 2);
                const y = Math.max(0, (h - video.videoHeight * scale) / 2);
                details.style.setProperty("--gp-frame-left", x + "px");
                details.style.setProperty("--gp-frame-right", x + "px");
                details.style.setProperty("--gp-frame-top", y + "px");
                details.style.setProperty("--gp-frame-bottom", y + "px");
            }
            function updateCountdown() {
                playback.hidden = !showingVideo() || completed();
                skip.disabled = skipPending;
                const d = video.duration;
                if (!Number.isFinite(d) || d <= 0) {
                    countdown.textContent = "--:--";
                    return;
                }
                const remaining = Math.max(0, Math.ceil(d - video.currentTime));
                const minutes = String(Math.floor(remaining / 60)).padStart(2, "0");
                const seconds = String(remaining % 60).padStart(2, "0");
                countdown.textContent = minutes + ":" + seconds;
            }
            function setActive(slide, active) {
                slide.toggleAttribute("inert", !active);
                if (active) slide.removeAttribute("aria-hidden");
                else slide.setAttribute("aria-hidden", "true");
            }
            function hideEndOverlay() {
                details.classList.remove("gp-video-complete");
                setActive(endOverlay, false);
                endOverlay.scrollTop = 0;
            }
            function revealEndOverlay(fromSkip = false) {
                if (!showingVideo() || completed()) return;
                if (!fromSkip && (!video.ended || video.seeking)) return;
                skipPending = false;
                skipSeeking = false;
                clearMessage();
                setActive(endOverlay, true);
                details.classList.add("gp-video-complete");
                updateVideoFrame();
                updateCountdown();
            }
            function finishSkipIfReady() {
                if (!skipPending || !showingVideo() || video.seeking) return false;
                if (!Number.isFinite(video.duration) || video.readyState < 2 ||
                    video.currentTime < video.duration - .005) return false;
                video.pause();
                revealEndOverlay(true);
                return true;
            }
            function cancelSkipDownload() {
                if (!skipDownload) return;
                skipDownload.abort();
                skipDownload = null;
            }
            function makeVideoSeekable() {
                // Some local preview servers cannot serve byte ranges. Only when
                // necessary, load the same video into a seekable browser-local URL.
                if (skipDownload || localVideoUrl || !skipPending || !showingVideo()) return;
                const controller = new AbortController();
                const thisVisit = visit;
                skipDownload = controller;
                const current = () => thisVisit === visit && showingVideo() && skipPending && !controller.signal.aborted;
                fetch(originalVideoSrc, { signal: controller.signal })
                    .then(response => {
                        if (!response.ok) throw new Error("Video download failed");
                        return response.blob();
                    })
                    .then(blob => {
                        if (!current()) return;
                        localVideoUrl = URL.createObjectURL(blob);
                        video.src = localVideoUrl;
                        video.load();
                    })
                    .catch(() => {
                        if (!current()) return;
                        skipPending = false;
                        skipSeeking = false;
                        updateCountdown();
                        retry.hidden = false;
                        message.textContent = "Unable to skip. You can continue playing the video.";
                        message.hidden = false;
                    })
                    .finally(() => {
                        if (skipDownload === controller) skipDownload = null;
                    });
            }
            function seekToFinalFrame() {
                if (!skipPending || !showingVideo() || skipSeeking) return;
                if (!Number.isFinite(video.duration) || video.duration <= 0) return;
                if (finishSkipIfReady()) return;
                const target = Math.max(0, video.duration - .001);
                const canSeek = Array.from({ length: video.seekable.length }, (_, i) =>
                    video.seekable.start(i) <= target && video.seekable.end(i) >= target).some(Boolean);
                if (!canSeek) {
                    makeVideoSeekable();
                    return;
                }
                try {
                    skipSeeking = true;
                    // Seek to the final displayable instant and hold it without replaying.
                    video.currentTime = target;
                    if (!video.seeking) {
                        skipSeeking = false;
                        if (!finishSkipIfReady()) makeVideoSeekable();
                    }
                } catch (_) {
                    skipSeeking = false;
                    makeVideoSeekable();
                }
            }
            function clearMessage() {
                retry.hidden = true;
                message.hidden = true;
                message.textContent = "";
            }
            function showLoading() {
                retry.hidden = true;
                message.textContent = "Loading video...";
                message.hidden = false;
            }
            function playVideo() {
                const thisVisit = visit;
                showLoading();
                const current = () => visit === thisVisit && showingVideo() && !skipPending && !completed();
                function failed(error) {
                    if (!current()) return;
                    // If the browser blocks audio playback, try muted automatically.
                    // The initial click still moves to the second slide immediately.
                    if (error && error.name === "NotAllowedError" && !video.muted) {
                        video.muted = true;
                        video.play().then(() => { if (current()) clearMessage(); }).catch(failed);
                        return;
                    }
                    retry.hidden = false;
                    message.textContent = video.error
                        ? "The video could not be played. Please check the video file."
                        : "Video playback was blocked.";
                    message.hidden = false;
                }
                video.play().then(() => { if (current()) clearMessage(); }).catch(failed);
            }
            function focusAfterSlide(control, thisVisit) {
                const delay = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 510;
                setTimeout(() => {
                    if (thisVisit === visit) control.focus({ preventScroll: true });
                }, delay);
            }
            more.addEventListener("click", () => {
                if (showingVideo()) return;
                const thisVisit = ++visit;
                cancelSkipDownload();
                skipPending = false;
                skipSeeking = false;
                hideEndOverlay();
                setActive(details, true);
                page.classList.add("gp-show-video");
                if (video.readyState > 0) video.currentTime = 0;
                updateVideoFrame();
                updateCountdown();
                // Start playback within the actual user gesture, before shifting focus.
                playVideo();
                more.blur();
                setActive(welcome, false);
                focusAfterSlide(back, thisVisit);
            });
            back.addEventListener("click", () => {
                if (!showingVideo()) return;
                const thisVisit = ++visit;
                cancelSkipDownload();
                skipPending = false;
                skipSeeking = false;
                hideEndOverlay();
                video.pause();
                if (video.readyState > 0) video.currentTime = 0;
                clearMessage();
                setActive(welcome, true);
                page.classList.remove("gp-show-video");
                updateCountdown();
                back.blur();
                setActive(details, false);
                focusAfterSlide(more, thisVisit);
            });
            skip.addEventListener("click", () => {
                if (!showingVideo() || completed() || skipPending) return;
                skipPending = true;
                skipSeeking = false;
                video.pause();
                retry.hidden = true;
                message.textContent = "Skipping video...";
                message.hidden = false;
                updateCountdown();
                seekToFinalFrame();
            });
            video.addEventListener("loadedmetadata", () => {
                updateVideoFrame();
                updateCountdown();
                seekToFinalFrame();
            });
            video.addEventListener("durationchange", () => {
                updateCountdown();
                seekToFinalFrame();
            });
            video.addEventListener("resize", updateVideoFrame);
            window.addEventListener("resize", updateVideoFrame);
            video.addEventListener("timeupdate", updateCountdown);
            video.addEventListener("progress", seekToFinalFrame);
            video.addEventListener("loadeddata", () => {
                if (skipPending && !finishSkipIfReady()) seekToFinalFrame();
            });
            video.addEventListener("seeked", () => {
                skipSeeking = false;
                updateCountdown();
                if (skipPending && !finishSkipIfReady()) makeVideoSeekable();
            });
            video.addEventListener("canplay", () => {
                if (skipPending && !finishSkipIfReady()) seekToFinalFrame();
            });
            video.addEventListener("playing", () => {
                if (!showingVideo() || completed()) return;
                if (skipPending) {
                    video.pause();
                    seekToFinalFrame();
                    return;
                }
                hideEndOverlay();
                updateCountdown();
                clearMessage();
            });
            video.addEventListener("waiting", () => {
                if (showingVideo() && !skipPending && !video.paused && !video.ended) showLoading();
            });
            video.addEventListener("ended", () => {
                if (skipPending) {
                    finishSkipIfReady();
                } else {
                    revealEndOverlay();
                }
            });
            updateVideoFrame();
            updateCountdown();
            retry.addEventListener("click", () => {
                if (!showingVideo() || skipPending || completed()) return;
                if (video.error) video.load();
                playVideo();
            });
            video.addEventListener("error", () => {
                if (!showingVideo()) return;
                cancelSkipDownload();
                skipPending = false;
                skipSeeking = false;
                updateCountdown();
                retry.hidden = false;
                message.textContent = "The video could not be played. Please check the video file.";
                message.hidden = false;
            });
            // No loop, and no reset at the end: keep the final video frame visible.
            window.addEventListener("pagehide", () => video.pause());
        })();
    });
})();
