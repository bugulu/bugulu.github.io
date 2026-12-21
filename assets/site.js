(function () {
  "use strict";

  var html = document.documentElement;
  var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function getResolvedTheme() {
    var explicit = html.getAttribute("data-theme");
    if (explicit === "dark" || explicit === "light") return explicit;
    return darkQuery.matches ? "dark" : "light";
  }

  // 1. Minimal light/dark theme toggle
  var toggleBtn = document.querySelector(".theme-toggle");
  if (toggleBtn) {
    function syncToggleA11y() {
      var isDark = getResolvedTheme() === "dark";
      toggleBtn.setAttribute("aria-pressed", String(isDark));
      toggleBtn.setAttribute("title", isDark ? "切换到浅色" : "切换到深色");
      toggleBtn.setAttribute("aria-label", isDark ? "切换到浅色" : "切换到深色");
    }
    syncToggleA11y();
    toggleBtn.addEventListener("click", function () {
      var next = getResolvedTheme() === "dark" ? "light" : "dark";
      html.setAttribute("data-theme", next);
      try {
        localStorage.setItem("theme", next);
      } catch (e) {}
      syncToggleA11y();
      window.dispatchEvent(new CustomEvent("blog:themechange", { detail: { theme: next } }));
    });
    if (darkQuery.addEventListener) {
      darkQuery.addEventListener("change", function () {
        if (!html.getAttribute("data-theme")) {
          syncToggleA11y();
          window.dispatchEvent(
            new CustomEvent("blog:themechange", { detail: { theme: getResolvedTheme() } })
          );
        }
      });
    }
  }

  // 2. Smooth scroll to top
  document.querySelectorAll("[data-scroll-top]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  var postBody = document.querySelector(".post-body");
  if (!postBody) return;

  // 3. Responsive table wrappers
  postBody.querySelectorAll("table").forEach(function (table) {
    if (table.parentElement && table.parentElement.classList.contains("table-wrap")) return;
    var wrap = document.createElement("div");
    wrap.className = "table-wrap";
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
  });

  // 4. Identify Mermaid blocks
  var mermaidCodes = Array.prototype.slice.call(
    postBody.querySelectorAll("pre > code.language-mermaid, div.language-mermaid pre > code")
  );
  var mermaidPreSet = new Set(
    mermaidCodes.map(function (code) {
      return code.closest("pre");
    })
  );

  // 5. Quiet hover copy button on non-Mermaid code/prompt blocks
  postBody.querySelectorAll("pre").forEach(function (pre) {
    if (mermaidPreSet.has(pre)) return;
    var code = pre.querySelector("code");
    if (!code) return;

    var outer = pre.closest("div.highlighter-rouge") || pre;
    if (outer.parentElement && outer.parentElement.classList.contains("code-wrap")) return;

    var isProse = /\blanguage-(text|plaintext)\b/.test(outer.className + " " + code.className);
    var wrap = document.createElement("div");
    wrap.className = "code-wrap" + (isProse ? " is-prose" : "");

    var copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "code-copy-btn";
    copyBtn.textContent = "复制";
    copyBtn.addEventListener("click", function () {
      var rawText = code.textContent || "";
      var done = function () {
        copyBtn.textContent = "已复制";
        copyBtn.classList.add("is-copied");
        window.setTimeout(function () {
          copyBtn.textContent = "复制";
          copyBtn.classList.remove("is-copied");
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(rawText).then(done, function () {
          fallbackCopy(rawText);
          done();
        });
      } else {
        fallbackCopy(rawText);
        done();
      }
    });

    outer.parentNode.insertBefore(wrap, outer);
    wrap.appendChild(copyBtn);
    wrap.appendChild(outer);
  });

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (e) {}
    document.body.removeChild(ta);
  }

  // 6. Swiss Monochrome Mermaid Rendering (on-demand)
  if (mermaidCodes.length === 0) return;

  var figures = mermaidCodes.map(function (codeEl, index) {
    var source = (codeEl.textContent || "").trim();
    var target = codeEl.closest("div.language-mermaid") || codeEl.closest("pre");

    var figure = document.createElement("figure");
    figure.className = "mermaid-diagram";
    figure.dataset.mermaidSource = source;
    figure.dataset.mermaidIndex = String(index);

    var zoomBtn = document.createElement("button");
    zoomBtn.type = "button";
    zoomBtn.className = "mermaid-zoom-btn";
    zoomBtn.textContent = "放大";
    zoomBtn.setAttribute("aria-label", "放大查看流程图");

    var viewport = document.createElement("div");
    viewport.className = "mermaid-viewport";

    var renderHost = document.createElement("div");
    renderHost.className = "mermaid-render";
    renderHost.innerHTML = '<div class="mermaid-status">渲染图表中…</div>';

    var hint = document.createElement("div");
    hint.className = "mermaid-hint";
    hint.hidden = true;
    hint.textContent = "左右滑动查看完整图表，点击可放大";

    viewport.appendChild(renderHost);
    figure.appendChild(zoomBtn);
    figure.appendChild(viewport);
    figure.appendChild(hint);

    target.parentNode.replaceChild(figure, target);

    zoomBtn.addEventListener("click", function () {
      openDiagramModal(figure);
    });
    renderHost.addEventListener("click", function () {
      openDiagramModal(figure);
    });

    return {
      figure: figure,
      renderHost: renderHost,
      hint: hint,
      source: source,
    };
  });

  function updateDiagramLayout(figure) {
    var svg = figure.querySelector(".mermaid-render svg");
    var viewport = figure.querySelector(".mermaid-viewport");
    var hint = figure.querySelector(".mermaid-hint");
    var naturalW = Number(figure.dataset.naturalWidth || 0);
    if (!svg || !viewport || !naturalW) return;

    var availW = viewport.clientWidth - 36;
    var ratio = availW > 0 ? availW / naturalW : 1;

    if (ratio < 0.6) {
      figure.setAttribute("data-mode", "scroll");
      svg.style.width = naturalW + "px";
      svg.style.maxWidth = "none";
    } else {
      figure.setAttribute("data-mode", "fit");
      svg.style.width = "100%";
      svg.style.maxWidth = naturalW + "px";
    }

    if (hint) {
      hint.hidden = !(viewport.scrollWidth > viewport.clientWidth + 8);
    }
  }

  var modal = null;
  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.className = "mermaid-modal";
    modal.hidden = true;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "流程图预览");
    modal.innerHTML =
      '<div class="mermaid-modal-panel">' +
      '<div class="mermaid-modal-head">' +
      '<button type="button" class="mermaid-modal-close" data-close-modal>关闭</button>' +
      "</div>" +
      '<div class="mermaid-modal-body"></div>' +
      "</div>";
    document.body.appendChild(modal);

    function close() {
      modal.hidden = true;
      document.body.style.overflow = "";
    }
    modal.addEventListener("click", function (e) {
      if (e.target === modal || e.target.hasAttribute("data-close-modal")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) close();
    });
    return modal;
  }

  function openDiagramModal(figure) {
    var svg = figure.querySelector(".mermaid-render svg");
    if (!svg) return;
    var m = ensureModal();
    var body = m.querySelector(".mermaid-modal-body");
    body.innerHTML = "";
    var clone = svg.cloneNode(true);
    var naturalW = Number(figure.dataset.naturalWidth || 0);
    if (naturalW > 0) {
      clone.style.width = Math.max(naturalW, 960) + "px";
      clone.style.maxWidth = "none";
    }
    body.appendChild(clone);
    m.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function getMermaidConfig(theme) {
    var isDark = theme === "dark";
    return {
      startOnLoad: false,
      securityLevel: "strict",
      theme: "base",
      flowchart: {
        useMaxWidth: false,
        htmlLabels: true,
        curve: "basis",
        wrappingWidth: 280,
        nodeSpacing: 24,
        rankSpacing: 28,
        padding: 16,
      },
      themeVariables: isDark
        ? {
            background: "transparent",
            fontFamily:
              '"Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif',
            fontSize: "15px",
            primaryColor: "#1a1a1a",
            primaryTextColor: "#ededed",
            primaryBorderColor: "#3a3a3a",
            secondaryColor: "#161616",
            secondaryTextColor: "#d4d4d4",
            secondaryBorderColor: "#333333",
            tertiaryColor: "#141414",
            tertiaryTextColor: "#d4d4d4",
            lineColor: "#999999",
            textColor: "#ededed",
            mainBkg: "#1a1a1a",
            nodeBorder: "#3a3a3a",
            clusterBkg: "#161616",
            clusterBorder: "#2a2a2a",
            edgeLabelBackground: "#151515",
          }
        : {
            background: "transparent",
            fontFamily:
              '"Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif',
            fontSize: "15px",
            primaryColor: "#ffffff",
            primaryTextColor: "#171717",
            primaryBorderColor: "#d4d4d4",
            secondaryColor: "#f5f5f5",
            secondaryTextColor: "#262626",
            secondaryBorderColor: "#d4d4d4",
            tertiaryColor: "#fafafa",
            tertiaryTextColor: "#262626",
            lineColor: "#525252",
            textColor: "#171717",
            mainBkg: "#ffffff",
            nodeBorder: "#d4d4d4",
            clusterBkg: "#f5f5f5",
            clusterBorder: "#e5e5e5",
            edgeLabelBackground: "#fafafa",
          },
    };
  }

  var mermaidModulePromise = null;
  function loadMermaid() {
    if (mermaidModulePromise) return mermaidModulePromise;
    var cdns = [
      "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs",
      "https://unpkg.com/mermaid@11/dist/mermaid.esm.min.mjs",
    ];
    mermaidModulePromise = import(cdns[0]).catch(function () {
      return import(cdns[1]);
    });
    return mermaidModulePromise;
  }

  var renderSeq = 0;
  function renderAllMermaid() {
    var theme = getResolvedTheme();
    loadMermaid()
      .then(function (mod) {
        var mermaid = mod.default || mod;
        mermaid.initialize(getMermaidConfig(theme));
        return Promise.all(
          figures.map(function (item, idx) {
            renderSeq += 1;
            var id = "mermaid-svg-" + idx + "-" + renderSeq;
            return mermaid
              .render(id, item.source)
              .then(function (res) {
                item.renderHost.innerHTML = res.svg;
                if (typeof res.bindFunctions === "function") {
                  res.bindFunctions(item.renderHost);
                }
                var svg = item.renderHost.querySelector("svg");
                if (svg) {
                  svg.removeAttribute("height");
                  var vb = svg.getAttribute("viewBox");
                  var naturalW = 0;
                  if (vb) {
                    var parts = vb.trim().split(/[\s,]+/).map(Number);
                    if (parts.length === 4 && parts[2] > 0) naturalW = Math.ceil(parts[2]);
                  }
                  if (!naturalW) {
                    var rect = svg.getBoundingClientRect();
                    naturalW = Math.ceil(rect.width || 960);
                  }
                  item.figure.dataset.naturalWidth = String(naturalW);
                  updateDiagramLayout(item.figure);
                }
              })
              .catch(function (err) {
                item.renderHost.innerHTML =
                  '<div class="mermaid-error">图表渲染失败：' +
                  escapeHtml(err && err.message ? err.message : String(err)) +
                  "</div><pre><code>" +
                  escapeHtml(item.source) +
                  "</code></pre>";
              });
          })
        );
      })
      .catch(function () {
        figures.forEach(function (item) {
          item.renderHost.innerHTML =
            '<div class="mermaid-error">图表脚本加载失败：</div><pre><code>' +
            escapeHtml(item.source) +
            "</code></pre>";
        });
      });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  renderAllMermaid();
  window.addEventListener("blog:themechange", renderAllMermaid);
  window.addEventListener("resize", function () {
    figures.forEach(function (item) {
      updateDiagramLayout(item.figure);
    });
  });
})();
