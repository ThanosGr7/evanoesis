/* Local desktop portfolio design preview. No project data or navigation
   handlers are replaced. Removing this file/link restores existing Projects. */
(() => {
    "use strict";
    const body = document.body;
    const preview = document.querySelector(".desktop-projects-v2");
    const current = document.getElementById("dp-current");
    const back = document.getElementById("dp-return");
    if (!preview || !current || !back) return;
    const desktop = window.matchMedia("(min-width: 521px), (any-pointer: fine), (any-hover: hover)");
    let showCurrent = false;
    function sync() {
        const projects = body.classList.contains("is-projects");
        if (!projects || !desktop.matches) showCurrent = false;
        const active = projects && desktop.matches;
        const previewActive = active && !showCurrent;
        const currentActive = active && showCurrent;
        if (body.classList.contains("dp-preview") !== previewActive) body.classList.toggle("dp-preview", previewActive);
        if (body.classList.contains("dp-legacy") !== currentActive) body.classList.toggle("dp-legacy", currentActive);
        preview.hidden = !previewActive;
        back.hidden = !currentActive;
    }
    current.addEventListener("click", () => {
        showCurrent = true; sync();
        window.scrollTo(0, 0);
        if (typeof updateDesktopSafeFrame === "function") requestAnimationFrame(updateDesktopSafeFrame);
        back.focus({preventScroll:true});
    });
    back.addEventListener("click", () => {
        showCurrent = false; sync();
        window.scrollTo(0, 0);
        current.focus({preventScroll:true});
    });
    new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ["class"] });
    desktop.addEventListener("change", sync);
    sync();
})();
