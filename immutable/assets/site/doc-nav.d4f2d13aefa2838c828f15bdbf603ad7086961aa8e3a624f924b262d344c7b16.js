function initDocNav(viewer) {
  const pill = document.createElement("nav");
  pill.className = "doc-pill";
  pill.hidden = true;
  pill.setAttribute("aria-label", "文章导航");
  pill.innerHTML = `
    <button type="button">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M8 12.5V3.5M4.5 7 8 3.5 11.5 7"/>
      </svg>
    </button>
    <button type="button" aria-controls="doc-outline" aria-expanded="false" title="文章目录" aria-label="文章目录">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
        <path d="M3 4.5h10M3 8h7M3 11.5h10"/>
      </svg>
    </button>`;
  const [edge, trigger] = pill.children;
  const outline = document.createElement("nav");
  outline.id = "doc-outline";
  outline.hidden = true;
  outline.setAttribute("aria-label", "文章目录");
  const backdrop = document.createElement("div");
  backdrop.className = "doc-outline-backdrop";
  backdrop.hidden = true;
  document.body.append(pill, backdrop, outline);

  let ready = false;
  let headings = [];
  let down = true;
  let extreme = 0;
  let current;
  const scrollBehavior = () => matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
  const range = () => document.documentElement.scrollHeight - innerHeight;

  function select(index) {
    if (current === outline.children[index]) return;
    current?.removeAttribute("aria-current");
    current = outline.children[index];
    current?.setAttribute("aria-current", "location");
  }

  function sync() {
    if (pill.hidden) return;
    const end = range();
    const y = Math.max(0, Math.min(scrollY, end));
    // Ignore small reversals, but flip immediately at either edge.
    if (y <= 24 || end - y <= 24) {
      down = y <= 24;
      extreme = y;
    } else {
      if (Math.abs(y - extreme) >= 24) down = y > extreme;
      extreme = down ? Math.max(y, extreme) : Math.min(y, extreme);
    }
    const label = down ? "跳到底部" : "回到顶部";
    if (edge.title !== label) {
      edge.title = label;
      edge.setAttribute("aria-label", label);
      edge.classList.toggle("down", down);
    }
    if (!outline.hidden) {
      const index = end - y <= 2 ? headings.length - 1 :
        headings.findLastIndex(h => h.getBoundingClientRect().top <= 32);
      select(Math.max(0, index));
    }
  }

  function layout() {
    const rect = viewer.getBoundingClientRect();
    pill.hidden = !ready || !viewer.querySelector(".markdown") || range() < 96;
    if (pill.hidden) {
      setOutlineOpen(false);
      return;
    }
    const right = Math.max(12, document.documentElement.clientWidth - rect.right);
    pill.style.right = right + "px";
    outline.style.setProperty("--outline-right", right + "px");
    extreme = scrollY;
    sync();
  }

  edge.onclick = () => {
    if (pill.hidden) return;
    history.replaceState(history.state, "", location.pathname + location.search);
    window.scrollTo({ top: down ? range() : 0, behavior: scrollBehavior() });
  };

  function setOutlineOpen(open) {
    outline.hidden = backdrop.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  }

  trigger.onclick = () => {
    if (pill.hidden || trigger.hidden) return;
    setOutlineOpen(outline.hidden);
    if (outline.hidden) return;
    sync();
    current?.focus({ preventScroll: true });
    current?.scrollIntoView({ block: "center" });
  };
  document.addEventListener("keydown", event => {
    if (outline.hidden || event.key !== "Escape") return;
    setOutlineOpen(false);
    trigger.focus({ preventScroll: true });
  });
  document.addEventListener("click", event => {
    if (!outline.hidden && !outline.contains(event.target) && !trigger.contains(event.target)) {
      setOutlineOpen(false);
    }
  });
  outline.onclick = event => {
    if (outline.hidden) return;
    const link = event.target.closest("a");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setOutlineOpen(false);
    history.replaceState(history.state, "", link.href);
    const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ behavior: scrollBehavior() });
  };
  window.addEventListener("scroll", sync, { passive: true });
  window.addEventListener("resize", layout);
  new ResizeObserver(layout).observe(document.body);

  function reset() {
    ready = false;
    pill.hidden = true;
    headings = [];
    setOutlineOpen(false);
    outline.replaceChildren();
    current = null;
  }

  function restoreAnchor(target, diagramsReady) {
    if (!target) return false;
    target.scrollIntoView({ behavior: "instant" });
    if (diagramsReady) {
      // Layout shifts can trigger scroll events too. Cancel only on user input.
      const input = new AbortController();
      const hash = location.hash;
      for (const type of ["wheel", "touchmove", "pointerdown", "keydown"]) {
        window.addEventListener(type, () => input.abort(), { passive: true, signal: input.signal });
      }
      diagramsReady.then(() => {
        if (input.signal.aborted) return;
        input.abort();
        if (headings.includes(target) && location.hash === hash) {
          target.scrollIntoView({ behavior: "instant" });
        }
      });
    }
    return true;
  }

  function refresh(diagramsReady) {
    reset();
    headings = [...viewer.querySelectorAll(".markdown :is(h2, h3)")];
    let target;
    for (const [i, heading] of headings.entries()) {
      heading.id ||= "section-" + (i + 1);
      heading.tabIndex = -1;
      const link = document.createElement("a");
      const hash = "#" + encodeURIComponent(heading.id);
      if (!target && hash === location.hash) target = heading;
      link.href = hash;
      link.className = heading.localName;
      const title = heading.cloneNode(true);
      title.querySelectorAll(".katex-html").forEach(el => el.remove());
      link.textContent = title.textContent.trim();
      link.title = link.textContent;
      outline.append(link);
    }
    trigger.hidden = headings.length < 2;
    ready = true;
    down = scrollY < range() / 2;
    layout();
    return restoreAnchor(target, diagramsReady);
  }

  return { reset, refresh };
}
