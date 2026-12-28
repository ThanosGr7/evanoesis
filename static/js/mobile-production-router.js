(() => {
    "use strict";

    const current = new URL(location.href);

    if (current.searchParams.get("desktop") === "1") return;

    const script = document.currentScript;
    const mobileDestination = script.dataset.mobileDestination;
    const desktopDestination = script.dataset.desktopDestination;
    const pages = ["home", "projects", "about", "contact"];
    const mobileUA =
        /iPhone|iPod|Android.*Mobile|Windows Phone/i
            .test(navigator.userAgent);

    const mobileHint =
        navigator.userAgentData &&
        navigator.userAgentData.mobile === true;

    // iPadOS may report Macintosh; Android tablets may report no Mobile token.
    // Do not change routing for phones or ordinary computers.
    const shortEdge = Math.min(screen.width, screen.height);
    const coarse = matchMedia("(pointer: coarse)").matches;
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
            const url = new URL(location.href);
            root.classList.toggle("ev-tablet-portrait", portrait);
            root.classList.toggle("ev-tablet-landscape", !portrait);
            const destination = portrait ? mobileDestination : desktopDestination;
            if (!destination) return;

            const target = new URL(destination, url);
            if (document.body) {
                // Desktop tabs are in-page UI, so the active tab is authoritative.
                const active = document.querySelector(".top-menu button.is-active[data-content]");
                if (active && pages.includes(active.dataset.content)) {
                    url.searchParams.set("section", active.dataset.content);
                }
            }
            const section = desktopDestination
                ? url.hash.slice(1) || url.searchParams.get("section")
                : url.searchParams.get("section") || url.hash.slice(1);
            target.search = url.search;
            if (destination === "mobile.html") {
                target.searchParams.delete("section");
                target.hash = pages.includes(section) ? section : "home";
            } else if (destination === "index.html") {
                target.searchParams.set("section", pages.includes(section) ? section : "home");
            } else {
                target.hash = url.hash;
            }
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

    // A mobile URL is intentionally left alone on non-tablet devices.
    if (!mobileDestination) return;

    const touchPhone =
        matchMedia("(pointer: coarse)").matches &&
        Math.min(screen.width, screen.height) <= 600;

    if (!mobileUA && !mobileHint && !touchPhone) return;

    const destination = mobileDestination;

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