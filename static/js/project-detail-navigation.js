/* Portfolio detail navigation only. Existing section handlers remain unchanged. */
(() => {
    "use strict";
    const explores = document.querySelectorAll(".desktop-projects-v2 [data-evanoesis-detail='code-evryma'], .desktop-projects-v2 [data-evanoesis-detail='dracon-rei']");
    for (const explore of explores) {
        explore.addEventListener("click", () => {
            // Keep the originating entry addressable on a full browser Back reload.
            const portfolioUrl = new URL(window.location.href);
            portfolioUrl.searchParams.set("section", "projects");
            try {
                window.history.replaceState(window.history.state, "", portfolioUrl.href);
            } catch (_) {
                // The explicit Projects link remains available even if history is restricted.
            }
            window.location.assign(explore.dataset.evanoesisDetail === "dracon-rei" ? "project-dracon-rei.html" : "project-code-evryma.html");
        });
    }
    const section = new URLSearchParams(window.location.search).get("section");
    if (!["home", "projects", "about", "contact"].includes(section)) return;
    const menu = document.querySelector(".top-menu");
    if (!menu) return;
    const target = Array.from(menu.querySelectorAll("button[data-content]"))
        .find(button => button.dataset.content === section);
    if (target && !target.classList.contains("is-active")) target.click();
})();
