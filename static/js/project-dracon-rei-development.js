(function () {
  "use strict";
  const trigger = document.querySelector("#dracon-info .dracon-dev-trigger");
  const dialog = document.getElementById("dracon-development-dialog");
  if (!trigger || !dialog) return;
  const close = dialog.querySelector(".dracon-dev-close");
  const content = dialog.querySelector(".dracon-dev-content");
  if (!close || !content || typeof dialog.showModal !== "function") return;
  trigger.addEventListener("click", function () {
    if (dialog.open) return;
    dialog.showModal();
    content.scrollTop = 0;
  });
  close.addEventListener("click", function () { dialog.close(); });
  dialog.addEventListener("close", function () {
    trigger.focus({ preventScroll: true });
  });
  // Keep the existing window-level slide scroll lock from cancelling
  // scrolling within this dialog. Do not cancel the native scroll itself.
  ["wheel", "touchmove"].forEach(function (type) {
    dialog.addEventListener(type, function (event) {
      event.stopPropagation();
    }, { passive: true });
  });
})();