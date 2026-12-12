(function () {
  // A partially visible tile can gain focus without Chrome revealing its label.
  document.querySelector(".rail")?.addEventListener("focusin", (event) => {
    if (event.target.matches(":focus-visible")) {
      event.target.scrollIntoView({ block: "nearest", inline: "center" });
    }
  });

  const feedTarget = document.querySelector("[data-feed-target]");
  const status = document.getElementById("feed-status");
  const filterButtons = Array.from(document.querySelectorAll("[data-feed-filter]"));
  let activeFilter = "all";

  if (!feedTarget || !status) {
    return;
  }

  const sources = [
    {
      url: "https://storagecleaner.mesikalabs.com/blog/feed.json",
      fallback: {
        title: "Your iPhone Storage Is Full Again. Stunning. Truly Shocking.",
        url: "https://storagecleaner.mesikalabs.com/blog/iphone-storage-full-again/",
        date: "2026-05-31",
        app: "Storage Cleaner",
        summary:
          "A practical guide to finding duplicate photos, screenshots, and giant videos without panic-deleting your camera roll.",
        category: "iPhone Storage Cleanup",
        image: "/assets/studio/storage.webp",
        imageAlt: "",
      },
    },
    {
      url: "https://auratv.mesikalabs.com/blog/feed.json",
      fallback: {
        title: "An IPTV Player Is Not a Secret Channel Machine",
        url: "https://auratv.mesikalabs.com/blog/iptv-player-without-channels/",
        date: "2026-05-31",
        app: "Aura TV",
        summary:
          "A short field guide to playlists, credentials, EPG files, and not confusing a player with a provider.",
        category: "IPTV Player Setup",
        image: "/assets/studio/aura.webp",
        imageAlt: "",
      },
    },
    {
      url: "https://pureshot.mesikalabs.com/blog/feed.json",
      fallback: {
        title: "What If a No-Filter Camera App Just Took the Picture?",
        url: "https://pureshot.mesikalabs.com/blog/no-filter-camera/",
        date: "2026-05-31",
        app: "PureShot",
        summary:
          "A note about no-filter natural iPhone capture, direct controls, and not turning every face into plastic wrap.",
        category: "No Filter Camera",
        image: "/assets/studio/camera.webp",
        imageAlt: "",
      },
    },
    {
      url: "https://brainmarshal.mesikalabs.com/blog/feed.json",
      fallback: {
        title: "Math Practice Needs Fewer Worksheets and More Battles",
        url: "https://brainmarshal.mesikalabs.com/blog/math-practice-with-battles/",
        date: "2026-05-31",
        app: "BrainMarshal",
        summary:
          "A development note about arithmetic gates, hero choices, squad growth, and making short math sessions more playable.",
        category: "Math Learning Game",
        image: "/assets/studio/brain.webp",
        imageAlt: "",
      },
    },
  ];

  const hebrew = document.documentElement.lang === "he";
  if (hebrew) {
    const localizedCards = new Map(
      Array.from(feedTarget.querySelectorAll(".post-card"), (card) => [card.dataset.app, card]),
    );
    for (const source of sources) {
      const card = localizedCards.get(source.fallback.app);
      const link = card.querySelector("h3 a");
      source.fallback = {
        title: link.textContent,
        url: link.href,
        date: card.dataset.date,
        app: card.dataset.app,
        summary: card.querySelector("h3 ~ p").textContent,
        image: card.querySelector("img").getAttribute("src"),
        imageAlt: card.querySelector("img").alt,
      };
      source.url =
        card.dataset.app === "BrainMarshal" ? "https://brainmarshal.mesikalabs.com/he/blog/feed.json" : null;
    }
  }

  let renderedPosts = sources.map((source) => source.fallback);

  const fallbackStatus = hebrew ? "מוצגות הכתבות הזמינות." : "Showing available posts.";
  const dateFormatter = new Intl.DateTimeFormat(hebrew ? "he-IL" : "en", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const homepageImages = new Map(
    sources.map((source) => [
      source.fallback.app,
      {
        image: source.fallback.image,
        imageAlt: source.fallback.imageAlt,
      },
    ]),
  );

  function escapeHtml(value) {
    return String(value || "").replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#039;",
        })[character],
    );
  }

  function normalizePosts(payload) {
    const items = Array.isArray(payload) ? payload : payload.items;

    if (!Array.isArray(items)) {
      return [];
    }

    return items
      .filter(
        (item) =>
          item &&
          item.title &&
          /^https:\/\/(storagecleaner|auratv|pureshot|brainmarshal)\.mesikalabs\.com\/.*blog\//.test(
            item.url,
          ) &&
          item.date,
      )
      .map((item) => ({
        title: String(item.title),
        url: String(item.url),
        date: String(item.date),
        app: String(item.app || "MesikaLabs"),
        summary: String(item.summary || ""),
        category: String(item.category || "Blog"),
        image: String(item.image || ""),
        imageAlt: String(item.imageAlt || item.title || ""),
      }));
  }

  function render(posts) {
    renderedPosts = posts.sort((left, right) => new Date(right.date) - new Date(left.date));

    const recentPosts =
      activeFilter === "all"
        ? renderedPosts.slice(0, 6)
        : renderedPosts.filter((post) => post.app === activeFilter);

    if (renderedPosts.length === 0) {
      status.textContent = fallbackStatus;
      return;
    }

    feedTarget.innerHTML = recentPosts
      .map((post) => {
        const date = Number.isNaN(new Date(post.date).getTime())
          ? post.date
          : dateFormatter.format(new Date(post.date));
        const homepageImage = homepageImages.get(post.app);
        const image = homepageImage?.image;

        const englishArticle = hebrew && post.app !== "BrainMarshal";

        return `
        <article class="post-card" data-app="${escapeHtml(post.app)}">
          ${image ? `<img class="post-thumb" src="${escapeHtml(image)}" alt="" width="54" height="54" loading="lazy" decoding="async">` : ""}
          <p class="post-meta">${escapeHtml(post.app)} / ${escapeHtml(date)}</p>
          <h3><a href="${escapeHtml(post.url)}"${englishArticle ? ' hreflang="en"' : ""}>${escapeHtml(post.title)}</a></h3>
          ${englishArticle ? '<span class="post-language">הכתבה באנגלית</span>' : ""}
          <p>${escapeHtml(post.summary)}</p>
        </article>
      `;
      })
      .join("");

    status.textContent = hebrew
      ? `מוצגות ${recentPosts.length} כתבות.`
      : activeFilter === "all"
        ? `Showing ${recentPosts.length} newest posts from app blogs.`
        : `Showing ${recentPosts.length} ${activeFilter} posts.`;
  }

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.feedFilter || "all";
      filterButtons.forEach((item) => {
        item.setAttribute("aria-pressed", String(item === button));
      });
      render(renderedPosts);
    });
  });

  function loadPosts() {
    Promise.allSettled(
      sources.map((source) =>
        source.url
          ? fetch(source.url, { mode: "cors" }).then((response) => {
              if (!response.ok) {
                throw new Error(`${source.url} returned ${response.status}`);
              }

              return response.json();
            })
          : Promise.resolve([source.fallback]),
      ),
    )
      .then((results) => {
        const posts = results.flatMap((result, index) => {
          if (result.status === "fulfilled") {
            const normalized = normalizePosts(result.value);
            return normalized.length > 0 ? normalized : [sources[index].fallback];
          }

          return [sources[index].fallback];
        });

        render(posts);
      })
      .catch(() => {
        status.textContent = fallbackStatus;
      });
  }

  const latestSection = feedTarget.closest("section");
  if (latestSection && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          loadPosts();
        }
      },
      { rootMargin: "400px" },
    );
    observer.observe(latestSection);
  } else {
    loadPosts();
  }
})();
