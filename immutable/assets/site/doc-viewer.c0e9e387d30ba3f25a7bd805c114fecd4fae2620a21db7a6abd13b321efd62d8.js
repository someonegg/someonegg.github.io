(function () {
  var COPY_ICON_SVG =
    '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
    '<rect x="8" y="8" width="12" height="12" rx="2"></rect>' +
    '<path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"></path></svg>';
  var CHECK_ICON_SVG =
    '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M20 6 9 17l-5-5"></path></svg>';
  var COPY_FEEDBACK_RESET_MS = 2000;

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function extractLanguage(className) {
    const match = /(?:^|\s)language-([^\s]+)/.exec(String(className || ""));
    return match ? match[1] : "";
  }

  function stripTrailingNewline(text) {
    return String(text || "").replace(/\n$/, "");
  }

  function copyWithExecCommand(text) {
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.readOnly = true;
    // Stay off-screen without display:none (which blocks selection), avoid scroll
    // jumps, and keep a normal font size so iOS does not zoom on focus.
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.left = "0";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    textarea.style.fontSize = "16px";
    (document.body || document.documentElement).appendChild(textarea);
    try {
      textarea.focus({ preventScroll: true });
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      return document.execCommand("copy");
    } catch (err) {
      return false;
    } finally {
      textarea.remove();
      if (previousFocus) previousFocus.focus({ preventScroll: true });
    }
  }

  // navigator.clipboard only exists in secure contexts; the execCommand fallback
  // also covers plain HTTP (e.g. LAN access). Both must run inside the click's
  // user gesture, so copyText has to be invoked synchronously from handlers.
  function copyText(text) {
    const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : null;
    if (!clipboard || typeof clipboard.writeText !== "function") {
      return Promise.resolve(copyWithExecCommand(text));
    }
    return clipboard.writeText(text).then(
      () => true,
      () => copyWithExecCommand(text)
    );
  }

  // Wrap fenced code blocks in a .code-block container with a header (language
  // label + copy button). Must run before Mermaid replaces .language-mermaid
  // blocks with rendered diagrams, so those are skipped here.
  function enhanceCodeBlocks(rootEl) {
    rootEl.querySelectorAll(".markdown pre > code").forEach((code) => {
      const pre = code.parentElement;
      const parent = pre && pre.parentElement;
      if (!pre || !parent) return;
      if (code.classList.contains("language-mermaid")) return;
      if (pre.closest(".code-block") || code.closest(".katex")) return;

      const container = document.createElement("div");
      container.className = "code-block";

      const header = document.createElement("div");
      header.className = "code-header";

      const langLabel = document.createElement("span");
      langLabel.className = "code-lang";
      langLabel.textContent = extractLanguage(code.className);

      const actions = document.createElement("div");
      actions.className = "code-actions";

      const feedback = document.createElement("span");
      feedback.className = "code-feedback";
      feedback.setAttribute("role", "status");

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "code-copy";
      copyBtn.setAttribute("aria-label", "复制代码");
      copyBtn.setAttribute("title", "复制代码");
      copyBtn.innerHTML = COPY_ICON_SVG;

      let resetTimer = null;
      copyBtn.addEventListener("click", () => {
        copyText(stripTrailingNewline(pre.textContent)).then((copied) => {
          feedback.textContent = copied ? "已复制" : "复制失败";
          copyBtn.innerHTML = copied ? CHECK_ICON_SVG : COPY_ICON_SVG;
          if (resetTimer !== null) clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            resetTimer = null;
            feedback.textContent = "";
            copyBtn.innerHTML = COPY_ICON_SVG;
          }, COPY_FEEDBACK_RESET_MS);
        });
      });

      actions.appendChild(feedback);
      actions.appendChild(copyBtn);
      header.appendChild(langLabel);
      header.appendChild(actions);
      container.appendChild(header);
      parent.insertBefore(container, pre);
      container.appendChild(pre);
    });
  }

  function toFilePath(rawPath) {
    if (!rawPath) return "";
    return rawPath.endsWith(".md") ? rawPath : rawPath + ".md";
  }

  function prettifyTitle(rawPath, fallback, titleCaseFallback) {
    if (fallback) return fallback;
    const tail = rawPath.split("/").pop() || rawPath;
    const plain = tail.replace(/[-_]/g, " ");
    if (!titleCaseFallback) return plain;
    return plain.replace(/\b\w/g, (m) => m.toUpperCase());
  }

  function parseIndex(indexMd, docMap, options) {
    const groups = [];
    const lines = indexMd.split(/\r?\n/);
    let currentGroup = null;

    for (const line of lines) {
      const groupMatch = line.match(/^##\s+(.+)$/);
      if (groupMatch) {
        currentGroup = { name: groupMatch[1].trim(), items: [] };
        groups.push(currentGroup);
        continue;
      }

      const itemMatch = line.match(/^-\s+\[\[([^\]|]+)(?:\|([^\]]+))?\]\]\s*(.*)$/);
      if (!itemMatch || !currentGroup) continue;

      const rawPath = itemMatch[1].trim();
      const alias = itemMatch[2] ? itemMatch[2].trim() : "";
      const trailing = (itemMatch[3] || "").trim().replace(/^[-:：]\s*/, "");
      const file = (options.alwaysAppendMarkdownExt === false) ? rawPath : toFilePath(rawPath);
      const title = prettifyTitle(rawPath, alias || trailing, !!options.titleCaseFallback);
      const item = { file, title, group: currentGroup.name };

      currentGroup.items.push(item);
      docMap.set(file, item);
    }

    return groups.filter((group) => group.items.length > 0);
  }

  function convertWikiLinks(md) {
    return md.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, path, alias) => {
      const file = toFilePath(path.trim());
      const label = (alias || path).trim();
      return "[" + label + "](?file=" + encodeURIComponent(file) + ")";
    });
  }

  function createMarkedParser(markedLib, cjkFriendly) {
    if (!markedLib) return null;
    const MarkedCtor = markedLib.Marked;
    if (typeof MarkedCtor === "function") {
      const instance = new MarkedCtor();
      if (typeof cjkFriendly === "function") {
        instance.use(cjkFriendly());
      }
      // Only delegate double tildes to the CJK and built-in tokenizers.
      instance.use({ tokenizer: {
        del(src) {
          return src.startsWith("~~") ? false : undefined;
        },
      } });
      return (input) => instance.parse(input);
    }
    if (typeof markedLib.parse === "function") {
      return (input) => markedLib.parse(input);
    }
    return null;
  }

  function createRenderer(viewerEl, options) {
    let mermaidInitialized = false;
    let mermaidLoadPromise = null;
    let parseMarkdown = null;

    function wrapWideNodes(selector, wrapperClass) {
      viewerEl.querySelectorAll(selector).forEach((node) => {
        if (!node || !node.parentElement) return;
        if (node.closest(".katex")) return;
        // Skip code-block chrome (e.g. copy-button icons); never wide content.
        if (node.closest(".code-block")) return;
        if (node.closest("." + wrapperClass)) return;
        const wrapper = document.createElement("div");
        wrapper.className = wrapperClass;
        node.parentElement.insertBefore(wrapper, node);
        wrapper.appendChild(node);
      });
    }

    function loadMermaid() {
      if (window.mermaid) return Promise.resolve(window.mermaid);
      if (mermaidLoadPromise) return mermaidLoadPromise;

      mermaidLoadPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "/immutable/vendor/mermaid.min.5a8ec91820bd55afef049068489369910e5d6ce70c8103952f27e29d3e76e8bc.js";
        script.async = true;
        script.onload = () => resolve(window.mermaid);
        script.onerror = () => reject(new Error("无法加载 Mermaid 渲染库"));
        document.head.appendChild(script);
      });
      return mermaidLoadPromise;
    }

    function renderMermaidDiagrams() {
      const hasMermaid =
        viewerEl.querySelector(".markdown pre > code.language-mermaid") ||
        viewerEl.querySelector(".markdown .mermaid");
      if (!hasMermaid) return;

      loadMermaid()
        .then((mermaid) => {
          if (!mermaid || typeof mermaid.run !== "function") return;

          const codeBlocks = viewerEl.querySelectorAll(".markdown pre > code.language-mermaid");
          codeBlocks.forEach((code) => {
            const pre = code.parentElement;
            if (!pre) return;
            const diagram = document.createElement("div");
            diagram.className = "mermaid";
            diagram.textContent = code.textContent || "";
            pre.replaceWith(diagram);
          });

          const diagrams = Array.from(viewerEl.querySelectorAll(".markdown .mermaid"));
          if (diagrams.length === 0) return;

          if (!mermaidInitialized && typeof mermaid.initialize === "function") {
            mermaid.initialize({
              startOnLoad: false,
              securityLevel: "strict",
              theme: "default",
              flowchart: {
                htmlLabels: true,
                useMaxWidth: true,
              },
            });
            mermaidInitialized = true;
          }

          wrapWideNodes(".markdown .mermaid", "diagram-scroll");
          mermaid.run({ nodes: diagrams }).then(enhanceWideContent).catch((err) => {
            diagrams.forEach((diagram) => {
              diagram.classList.add("mermaid-error");
              diagram.setAttribute("title", String((err && err.message) || err));
            });
          });
        })
        .catch((err) => {
          viewerEl.querySelectorAll(".markdown pre > code.language-mermaid").forEach((code) => {
            code.parentElement.classList.add("mermaid-error");
            code.parentElement.setAttribute("title", String((err && err.message) || err));
          });
        });
    }

    function enhanceWideContent() {
      wrapWideNodes(".markdown table", "table-scroll");
      wrapWideNodes(".markdown .mermaid", "diagram-scroll");
      wrapWideNodes(".markdown svg, .markdown canvas", "diagram-scroll");
    }

    return function renderMarkdown(md) {
      const codeTokens = [];
      const stashCode = (text) => {
        let out = text;
        out = out.replace(
          /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n\1[ \t]*$/gm,
          (m) => {
            const token = "@@CODE_" + codeTokens.length + "@@";
            codeTokens.push(m);
            return token;
          }
        );
        out = out.replace(/`[^`\n]+`/g, (m) => {
          const token = "@@CODE_" + codeTokens.length + "@@";
          codeTokens.push(m);
          return token;
        });
        return out;
      };
      const restoreCode = (text) => {
        let out = text;
        for (let i = 0; i < codeTokens.length; i++) {
          out = out.split("@@CODE_" + i + "@@").join(codeTokens[i]);
        }
        return out;
      };

      const mathTokens = [];
      const stashMath = (text) => {
        let out = text;
        out = out.replace(/\$\$[\s\S]*?\$\$/g, (m) => {
          const token = "@@MATH_" + mathTokens.length + "@@";
          mathTokens.push(m);
          return token;
        });
        out = out.replace(/\$(?!\$)(?:\\.|[^$\\\n])+\$/g, (m) => {
          const token = "@@MATH_" + mathTokens.length + "@@";
          mathTokens.push(m);
          return token;
        });
        return out;
      };
      const restoreMath = (html) => {
        let out = html;
        for (let i = 0; i < mathTokens.length; i++) {
          const token = "@@MATH_" + i + "@@";
          const safeMath = mathTokens[i]
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
          out = out.split(token).join(safeMath);
        }
        return out;
      };

      const bothStashed = stashMath(stashCode(md));
      const convertLinks = typeof options.convertWikiLinks === "function"
        ? options.convertWikiLinks : convertWikiLinks;
      const converted = options.convertWikiLinks ? convertLinks(bothStashed) : bothStashed;
      const input = restoreCode(converted);
      if (!parseMarkdown && window.marked) {
        parseMarkdown = createMarkedParser(window.marked, window.markedCjkFriendly);
      }
      if (parseMarkdown) {
        const parsed = parseMarkdown(input);
        viewerEl.innerHTML = '<div class="markdown">' + restoreMath(parsed) + "</div>";
      } else {
        viewerEl.innerHTML = "<pre>" + escapeHtml(input) + "</pre>";
      }

      if (window.renderMathInElement) {
        window.renderMathInElement(viewerEl, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false },
            { left: "\\(", right: "\\)", display: false },
            { left: "\\[", right: "\\]", display: true },
          ],
          throwOnError: false,
        });
      }
      enhanceCodeBlocks(viewerEl);
      renderMermaidDiagrams();
      enhanceWideContent();
    };
  }

  function shouldScrollViewerToStart(viewerEl) {
    const rect = viewerEl.getBoundingClientRect();
    const lowerBound = Math.max(120, window.innerHeight * 0.2);
    return rect.top > lowerBound || rect.top < -40;
  }

  function ensureViewerStartVisible(viewerEl) {
    if (!shouldScrollViewerToStart(viewerEl)) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    viewerEl.scrollIntoView({
      block: "start",
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  function scrollSidebarToActive(sidebarEl, activeBtn, mode) {
    if (!sidebarEl || !activeBtn || !mode) return;
    const scrollEl = sidebarEl.querySelector(".sidebar-body") || sidebarEl;
    const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
    if (maxScroll <= 0) return;

    const containerRect = scrollEl.getBoundingClientRect();
    const getOffsetTop = (el) => el.getBoundingClientRect().top - containerRect.top + scrollEl.scrollTop;

    const btnTop = getOffsetTop(activeBtn);
    const btnBottom = btnTop + activeBtn.offsetHeight;
    const groupList = activeBtn.closest(".doc-list");
    const groupToggle =
      groupList && groupList.previousElementSibling && groupList.previousElementSibling.classList.contains("group-toggle")
        ? groupList.previousElementSibling
        : null;
    const groupTop = groupToggle ? getOffsetTop(groupToggle) : btnTop;
    const viewHeight = scrollEl.clientHeight;

    let targetTop;
    if (btnBottom <= viewHeight) {
      targetTop = 0;
    } else if (btnBottom - groupTop <= viewHeight) {
      targetTop = groupTop;
    } else {
      targetTop = btnTop - Math.round((viewHeight - activeBtn.offsetHeight) * 0.35);
    }

    targetTop = Math.max(0, Math.min(maxScroll, targetTop));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = mode === "smooth" && !reduceMotion ? "smooth" : "instant";
    scrollEl.scrollTo({ top: targetTop, behavior });
  }

  function resolveInitialCollapsed(mode, isActiveGroup) {
    if (mode === "all") return false;
    if (mode === "none") return true;
    return !isActiveGroup;
  }

  function getCollapseAllState(collapsedFlags) {
    if (!Array.isArray(collapsedFlags) || collapsedFlags.length === 0) {
      return { disabled: true, label: "全部折叠", nextCollapsed: true };
    }
    const allExpanded = collapsedFlags.every((collapsed) => !collapsed);
    if (allExpanded) {
      return { disabled: false, label: "全部折叠", nextCollapsed: true };
    }
    return { disabled: false, label: "全部展开", nextCollapsed: false };
  }

  function renderSidebar(sidebarEl, groups, onDocClick, headerTitle, sidebarOptions) {
    const opts = sidebarOptions || {};
    const defaultExpandMode = opts.defaultExpandMode || "active";
    const initialActiveGroup = opts.initialActiveGroup || "";

    sidebarEl.innerHTML = "";
    const fragment = document.createDocumentFragment();

    const headerEl = document.createElement("div");
    headerEl.className = "list-header";
    headerEl.innerHTML =
      '<h2 class="list-header-title">' + escapeHtml(headerTitle) + '</h2>' +
      '<button id="collapseAllBtn" class="collapse-all-btn" type="button">全部展开</button>';
    fragment.appendChild(headerEl);

    const bodyEl = document.createElement("div");
    bodyEl.className = "sidebar-body";

    groups.forEach((group) => {
      const isCollapsed = resolveInitialCollapsed(defaultExpandMode, group.name === initialActiveGroup);
      const heading = document.createElement("button");
      heading.type = "button";
      heading.className = "group-toggle";
      heading.setAttribute("aria-expanded", isCollapsed ? "false" : "true");
      heading.innerHTML =
        '<span class="group-label">' +
          '<span class="group-name">' + escapeHtml(group.name) + "</span>" +
          '<span class="group-count">' + group.items.length + "</span>" +
        "</span>" +
        '<span class="group-caret">▾</span>';
      bodyEl.appendChild(heading);

      const list = document.createElement("ul");
      list.className = isCollapsed ? "doc-list is-collapsed" : "doc-list";

      group.items.forEach((doc) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "doc-btn";
        btn.dataset.file = doc.file;
        btn.innerHTML =
          '<p class="doc-title">' + escapeHtml(doc.title) + '</p>' +
          '<p class="doc-file">' + escapeHtml(doc.file) + "</p>";
        btn.addEventListener("click", () => onDocClick(doc.file));
        li.appendChild(btn);
        list.appendChild(li);
      });

      bodyEl.appendChild(list);
      heading.addEventListener("click", () => {
        const collapsed = list.classList.toggle("is-collapsed");
        heading.setAttribute("aria-expanded", collapsed ? "false" : "true");
        refreshCollapseAllButton(sidebarEl);
      });
    });

    fragment.appendChild(bodyEl);
    sidebarEl.appendChild(fragment);
    const collapseAllBtnEl = sidebarEl.querySelector("#collapseAllBtn");
    if (collapseAllBtnEl) {
      collapseAllBtnEl.addEventListener("click", () => {
        const lists = sidebarEl.querySelectorAll(".doc-list");
        const flags = Array.from(lists).map((ul) => ul.classList.contains("is-collapsed"));
        const state = getCollapseAllState(flags);
        if (!state.disabled) {
          setAllGroupsCollapsed(sidebarEl, state.nextCollapsed);
        }
      });
    }
    refreshCollapseAllButton(sidebarEl);
  }

  function setAllGroupsCollapsed(sidebarEl, collapsed) {
    const lists = sidebarEl.querySelectorAll(".doc-list");
    lists.forEach((ul) => {
      ul.classList.toggle("is-collapsed", collapsed);
      const toggle = ul.previousElementSibling;
      if (toggle && toggle.classList.contains("group-toggle")) {
        toggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
      }
    });
    refreshCollapseAllButton(sidebarEl);
  }

  function refreshCollapseAllButton(sidebarEl) {
    const collapseAllBtnEl = sidebarEl.querySelector("#collapseAllBtn");
    if (!collapseAllBtnEl) return;
    const lists = sidebarEl.querySelectorAll(".doc-list");
    const flags = Array.from(lists).map((ul) => ul.classList.contains("is-collapsed"));
    const state = getCollapseAllState(flags);
    collapseAllBtnEl.disabled = state.disabled;
    collapseAllBtnEl.textContent = state.label;
  }

  async function initDocViewer(options) {
    const sidebarEl = options && options.sidebarEl;
    const viewerEl = options && options.viewerEl;
    const backTopBtnEl = options && options.backTopBtnEl;
    const indexUrl = (options && options.indexUrl) || "./index.md";

    if (!sidebarEl || !viewerEl) return;

    const docMap = new Map();
    const renderMarkdown = createRenderer(viewerEl, options || {});

    function setViewerVisible(visible) {
      if (options.hideViewerByDefault) {
        viewerEl.classList.toggle("is-hidden", !visible);
      }
    }

    function syncFileToUrl(file, mode) {
      if (!options.enableHistorySync || mode === "skip") return;
      const url = new URL(window.location.href);
      const currentFile = url.searchParams.get("file");
      if (mode === "push" && currentFile === file) return;
      url.searchParams.set("file", file);
      const nextUrl = url.pathname + "?" + url.searchParams.toString() + url.hash;
      if (mode === "push") {
        history.pushState({ file: file }, "", nextUrl);
      } else {
        history.replaceState({ file: file }, "", nextUrl);
      }
    }

    function markActive(file, opts) {
      const settings = opts || {};
      const buttons = sidebarEl.querySelectorAll(".doc-btn");
      sidebarEl.querySelectorAll(".group-toggle.has-active").forEach((el) => {
        el.classList.remove("has-active");
      });
      let activeBtn = null;
      buttons.forEach((btn) => {
        const isMatch = btn.dataset.file === file;
        btn.classList.toggle("active", isMatch);
        if (isMatch) {
          activeBtn = btn;
          const groupList = btn.closest(".doc-list");
          const toggle =
            groupList && groupList.previousElementSibling && groupList.previousElementSibling.classList.contains("group-toggle")
              ? groupList.previousElementSibling
              : null;
          if (toggle) {
            toggle.classList.add("has-active");
          }
          if (groupList && groupList.classList.contains("is-collapsed")) {
            groupList.classList.remove("is-collapsed");
            if (toggle) {
              toggle.setAttribute("aria-expanded", "true");
            }
          }
        }
      });
      refreshCollapseAllButton(sidebarEl);
      if (settings.scrollSidebar) {
        scrollSidebarToActive(sidebarEl, activeBtn, settings.scrollSidebar);
      }
      syncFileToUrl(file, settings.historyMode || "replace");
    }

    function updateBackTopVisible() {
      if (!backTopBtnEl) return;
      backTopBtnEl.classList.toggle("is-visible", window.scrollY > 260);
    }

    function scrollToTop() {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({
        top: 0,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    }

    let activeLoadSeq = 0;

    async function loadDocument(file, opts) {
      const settings = opts || {};
      const loadSeq = ++activeLoadSeq;
      setViewerVisible(true);
      viewerEl.classList.add("loading");

      try {
        const resp = await fetch("./" + file, { cache: "no-cache" });
        if (!resp.ok) {
          throw new Error("HTTP " + resp.status + (options.errorIncludeFile ? " " + file : ""));
        }
        const md = await resp.text();
        if (loadSeq !== activeLoadSeq) return;

        renderMarkdown(md);
        if (settings.markActive !== false) {
          markActive(file);
        }
        if (settings.ensureViewerStart) {
          ensureViewerStartVisible(viewerEl);
        }
      } catch (err) {
        if (loadSeq !== activeLoadSeq) return;
        const msg = escapeHtml(String((err && err.message) || err));
        viewerEl.innerHTML = '<p class="hint">加载失败：' + msg + "</p>";
        if (options.showRawLinkOnLoadError) {
          viewerEl.innerHTML += '<p><a href="./' + encodeURIComponent(file) + '" target="_blank">直接打开原始 Markdown</a></p>';
        }
      } finally {
        if (loadSeq !== activeLoadSeq) return;
        viewerEl.classList.remove("loading");
      }
    }

    function getInitialFile(groups) {
      const params = new URLSearchParams(window.location.search);
      const queryFile = params.get("file");
      if (queryFile && docMap.has(queryFile)) return queryFile;

      if (typeof options.initialFileFallback === "string" && docMap.has(options.initialFileFallback)) {
        return options.initialFileFallback;
      }

      if (options.preferLatestDatedFile) {
        let latestDate = "";
        let latestFile = null;
        for (const group of groups) {
          for (const { file } of group.items) {
            const date = file.split("/").pop().match(/^\d{4}-\d{2}-\d{2}(?=-|\.md$)/)?.[0];
            if (date && date > latestDate) {
              latestDate = date;
              latestFile = file;
            }
          }
        }
        if (latestFile) return latestFile;
      }

      if (groups.length > 0 && groups[0].items.length > 0) {
        return groups[0].items[0].file;
      }
      return null;
    }

    if (options.enableInDocFileLink) {
      viewerEl.addEventListener("click", (event) => {
        const link = event.target.closest("a");
        if (!link) return;

        const href = link.getAttribute("href") || "";
        if (!href.startsWith("?file=")) return;

        event.preventDefault();
        const file = decodeURIComponent(href.slice(6));
        if (!docMap.has(file)) {
          viewerEl.innerHTML = '<p class="hint">索引中未收录：' + escapeHtml(file) + "</p>";
          return;
        }
        markActive(file, { historyMode: "push", scrollSidebar: "smooth" });
        loadDocument(file, { markActive: false, ensureViewerStart: true });
      });
    }

    if (backTopBtnEl) {
      window.addEventListener("scroll", updateBackTopVisible, { passive: true });
      backTopBtnEl.addEventListener("click", scrollToTop);
    }

    try {
      const resp = await fetch(indexUrl, { cache: "no-cache" });
      if (!resp.ok) {
        throw new Error(options.indexLoadErrorText || ("HTTP " + resp.status));
      }

      const indexMd = await resp.text();
      const groups = parseIndex(indexMd, docMap, options || {});
      const initial = getInitialFile(groups);
      const initialActiveGroup = initial && docMap.has(initial) ? docMap.get(initial).group : "";
      renderSidebar(sidebarEl, groups, (file) => {
        markActive(file, { historyMode: "push" });
        loadDocument(file, { markActive: false, ensureViewerStart: true });
      }, options.sidebarTitle || "文档索引", {
        defaultExpandMode: options.defaultExpandMode || "active",
        initialActiveGroup,
      });

      if (groups.length === 0) {
        setViewerVisible(!options.hideViewerByDefault);
        viewerEl.innerHTML = '<p class="hint">' + escapeHtml(options.emptyText || "index.md 中没有可展示条目。") + "</p>";
        return;
      }

      if (!initial) {
        setViewerVisible(!options.hideViewerByDefault);
        viewerEl.innerHTML = '<p class="hint">' + escapeHtml(options.emptyText || "index.md 中没有可展示条目。") + "</p>";
        return;
      }

      if (options.enableHistorySync) {
        window.addEventListener("popstate", () => {
          const params = new URLSearchParams(window.location.search);
          const queryFile = params.get("file");
          const targetFile = (queryFile && docMap.has(queryFile)) ? queryFile : initial;
          if (!targetFile) return;
          markActive(targetFile, { historyMode: "skip", scrollSidebar: "smooth" });
          loadDocument(targetFile, { markActive: false, ensureViewerStart: true });
        });
      }

      markActive(initial, { scrollSidebar: "instant" });
      await loadDocument(initial, { markActive: false, ensureViewerStart: false });
    } catch (err) {
      setViewerVisible(true);
      const msg = escapeHtml(String((err && err.message) || err));
      viewerEl.innerHTML = '<p class="hint">加载索引失败：' + msg + "</p>";
      if (options.showRawLinkOnIndexError) {
        viewerEl.innerHTML += '<p><a href="./index.md" target="_blank">直接打开 index.md</a></p>';
      }
    } finally {
      updateBackTopVisible();
    }
  }

  if (typeof window !== "undefined") {
    window.createDocRenderer = createRenderer;
    window.initDocViewer = initDocViewer;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      createMarkedParser,
      resolveInitialCollapsed,
      getCollapseAllState,
      extractLanguage,
      stripTrailingNewline,
    };
  }
})();
