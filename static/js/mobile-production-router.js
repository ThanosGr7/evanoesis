(() => {
    "use strict";

    const current = new URL(location.href);

    if (current.searchParams.get("desktop") === "1") return;

    const mobileUA =
        /iPhone|iPod|Android.*Mobile|Windows Phone/i
            .test(navigator.userAgent);

    const mobileHint =
        navigator.userAgentData &&
        navigator.userAgentData.mobile === true;

    const touchPhone =
        matchMedia("(pointer: coarse)").matches &&
        Math.min(screen.width, screen.height) <= 600;

    if (!mobileUA && !mobileHint && !touchPhone) return;

    const script = document.currentScript;
    const destination = script.dataset.mobileDestination;

    if (!destination) return;

    const target = new URL(destination, current);

    if (destination === "mobile.html") {
        const section =
            current.searchParams.get("section") ||
            current.hash.slice(1);

        const valid =
            ["home", "projects", "about", "contact"];

        target.hash =
            valid.includes(section) ? section : "home";
    }

    location.replace(target.href);
})();