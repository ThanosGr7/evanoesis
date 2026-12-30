/* GEOPLUTOS: return only to the explicitly supported originating project. */
(() => {
    "use strict";
    const source = new URLSearchParams(window.location.search).get("from");
    if (source !== "code-evryma") return;
    const back = document.querySelector("#gp-welcome a.gp-back");
    if (!back) return;
    back.setAttribute("href", "project-code-evryma.html");
    back.setAttribute("aria-label", "Back to Code Evryma");
    back.setAttribute("title", "Back to Code Evryma");
})();
