(() => {
  const stage = document.querySelector(".showcase");
  const screens = document.querySelector("#screens");
  const player = document.querySelector("#player");
  const video = player.querySelector("video");
  const fallback = player.querySelector("[data-fallback]");
  const first = stage.querySelector(".feature").dataset.hero;
  const initial = document.createDocumentFragment();

  // The full screenshots and worked example always belong to the selected run.
  stage.addEventListener("showcasechange", ({ detail }) => {
    const id = detail.dataset.hero;
    if (!initial.hasChildNodes()) initial.append(...screens.children);
    const sample =
      id === first
        ? initial.cloneNode(true)
        : document.getElementById("sample-" + id).content.cloneNode(true);
    sample.querySelector("details").open = false;
    screens.replaceChildren(sample);
  });

  // A plain MP4 link also works on browsers without native dialogs.
  if (typeof player.showModal !== "function") return;
  stage.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-demo]");
    if (!trigger || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    player.querySelector("#clip-title").textContent = trigger.closest(".feature").dataset.name;
    const description = document.querySelector('.clip-list a[href="' + trigger.getAttribute("href") + '"]');
    const summary = document.getElementById(video.getAttribute("aria-describedby"));
    if (description) {
      player.querySelector("#clip-title").textContent = description.textContent;
      summary.replaceChildren(description.nextElementSibling.cloneNode(true));
    }
    fallback.href = trigger.href;
    player.showModal();
    if (video.src !== trigger.href || video.error) {
      fallback.hidden = true;
      video.src = trigger.href;
    } else video.currentTime = 0;
    video.play().catch(() => {
      if (player.open) video.focus();
    });
  });
  player.addEventListener("close", () => video.pause());
  video.addEventListener("error", () => {
    fallback.hidden = false;
  });
})();
