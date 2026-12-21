(function () {
  "use strict";

  var html = document.documentElement;
  var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function getResolvedTheme() {
    var explicit = html.getAttribute("data-theme");
    if (explicit === "dark" || explicit === "light") return explicit;
    return darkQuery.matches ? "dark" : "light";
  }

  // 1. Theme toggle
  var toggleBtn = document.querySelector(".theme-toggle");
  if (toggleBtn) {
    function syncToggleTitle() {
      var isDark = getResolvedTheme() === "dark";
      toggleBtn.setAttribute("aria-pressed", String(isDark));
      toggleBtn.setAttribute("title", isDark ? "切换到浅色主题" : "切换到深色主题");
      toggleBtn.setAttribute("aria-label", isDark ? "切换到浅色主题" : "切换到深色主题");
    }
    syncToggleTitle();
    toggleBtn.addEventListener("click", function () {
      var next = getResolvedTheme() === "dark" ? "light" : "dark";
      html.setAttribute("data-theme", next);
      try {
        localStorage.setItem("theme", next);
      } catch (e) {}
      syncToggleTitle();
      window.dispatchEvent(new CustomEvent("blog:themechange", { detail: { theme: next } }));
    });
    if (darkQuery.addEventListener) {
      darkQuery.addEventListener("change", function () {
        if (!html.getAttribute("data-theme")) {
          syncToggleTitle();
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

  // 3. Reading progress bar
  var progressBar = document.querySelector(".reading-progress-bar");
  var articleEl = document.querySelector("article.post");
  if (progressBar && articleEl) {
    var ticking = false;
    function updateProgress() {
      ticking = false;
      var scrollTop = window.scrollY || document.documentElement.scrollTop;
      var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
      progressBar.style.width = (ratio * 100).toFixed(2) + "%";
    }
    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateProgress);
        }
      },
      { passive: true }
    );
    updateProgress();
  }

  var postBody = document.querySelector(".post-body");
  if (!postBody) return;

  // 3b. Accurate mixed CJK + Latin word count & reading time
  var statsEl = document.querySelector(".post-read-stats");
  if (statsEl) {
    var clone = postBody.cloneNode(true);
    clone.querySelectorAll("pre > code.language-mermaid, div.language-mermaid").forEach(function (n) {
      n.remove();
    });
    var text = clone.textContent || "";
    var cjkCount = (text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
    var latinCount = (text.match(/[A-Za-z0-9_]+/g) || []).length;
    var totalUnits = cjkCount + latinCount;
    if (totalUnits > 0) {
      var mins = Math.max(1, Math.round(totalUnits / 380));
      var rounded = totalUnits >= 1000 ? Math.round(totalUnits / 100) * 100 : totalUnits;
      statsEl.textContent = "约 " + rounded.toLocaleString("zh-CN") + " 字 · 阅读约 " + mins + " 分钟";
    }
  }

  // 4. Wrap tables for responsive horizontal scrolling
  postBody.querySelectorAll("table").forEach(function (table) {
    if (table.parentElement && table.parentElement.classList.contains("table-wrap")) return;
    var wrap = document.createElement("div");
    wrap.className = "table-wrap";
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
  });

  // 5. Collapsible Table of Contents for long articles (3+ H2 headings)
  var headings = Array.prototype.slice.call(postBody.querySelectorAll("h2"));
  if (headings.length >= 3) {
    var toc = document.createElement("details");
    toc.className = "post-toc";
    var summary = document.createElement("summary");
    summary.textContent = "文章目录（共 " + headings.length + " 节）";
    var list = document.createElement("ol");
    headings.forEach(function (h2, idx) {
      if (!h2.id) h2.id = "section-" + (idx + 1);
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = "#" + h2.id;
      a.textContent = h2.textContent.trim();
      li.appendChild(a);
      list.appendChild(li);
    });
    toc.appendChild(summary);
    toc.appendChild(list);

    var firstH2 = headings[0];
    var prev = firstH2.previousElementSibling;
    if (prev && prev.tagName === "HR") {
      prev.parentNode.insertBefore(toc, prev);
    } else {
      firstH2.parentNode.insertBefore(toc, firstH2);
    }
  }

  // 6. Identify Mermaid blocks vs normal code blocks
  var mermaidCodes = Array.prototype.slice.call(
    postBody.querySelectorAll("pre > code.language-mermaid, div.language-mermaid pre > code")
  );
  var mermaidPreSet = new Set(
    mermaidCodes.map(function (code) {
      return code.closest("pre");
    })
  );

  // 7. Enhance non-Mermaid code blocks with language badge & copy button
  postBody.querySelectorAll("pre").forEach(function (pre) {
    if (mermaidPreSet.has(pre)) return;
    var code = pre.querySelector("code");
    if (!code) return;

    var outer = pre.closest("div.highlighter-rouge") || pre;
    if (outer.parentElement && outer.parentElement.classList.contains("code-block")) return;

    var lang = "";
    var classes = (outer.className + " " + code.className).split(/\s+/);
    for (var i = 0; i < classes.length; i++) {
      if (classes[i].indexOf("language-") === 0) {
        lang = classes[i].slice("language-".length);
        break;
      }
    }

    var wrapper = document.createElement("div");
    wrapper.className = "code-block" + (lang === "text" || lang === "plaintext" ? " is-prose" : "");

    var header = document.createElement("div");
    header.className = "code-block-header";

    var langLabel = document.createElement("span");
    langLabel.className = "code-block-lang";
    langLabel.textContent =
      lang === "text" || lang === "plaintext" ? "PROMPT / TEXT" : lang || "CODE";

    var copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "code-copy-btn";
    copyBtn.textContent = "复制";
    copyBtn.addEventListener("click", function () {
      var rawText = code.textContent || "";
      var done = function () {
        copyBtn.textContent = "已复制 ✓";
        copyBtn.classList.add("is-copied");
        window.setTimeout(function () {
          copyBtn.textContent = "复制";
          copyBtn.classList.remove("is-copied");
        }, 1800);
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

    header.appendChild(langLabel);
    header.appendChild(copyBtn);

    outer.parentNode.insertBefore(wrapper, outer);
    wrapper.appendChild(header);
    wrapper.appendChild(outer);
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

  // 8. Render Mermaid diagrams dynamically when present
  if (mermaidCodes.length === 0) return;

  var figures = mermaidCodes.map(function (codeEl, index) {
    var source = (codeEl.textContent || "").trim();
    var target = codeEl.closest("div.language-mermaid") || codeEl.closest("pre");

    var figure = document.createElement("figure");
    figure.className = "mermaid-diagram";
    figure.setAttribute("data-mode", "fit");
    figure.dataset.mermaidSource = source;
    figure.dataset.mermaidIndex = String(index);

    var toolbar = document.createElement("div");
    toolbar.className = "mermaid-toolbar";

    var label = document.createElement("span");
    label.className = "mermaid-label";
    label.textContent = "流程图";

    var actions = document.createElement("div");
    actions.className = "mermaid-actions";

    var modeBtn = document.createElement("button");
    modeBtn.type = "button";
    modeBtn.className = "mermaid-btn";
    modeBtn.textContent = "原始比例";

    var zoomBtn = document.createElement("button");
    zoomBtn.type = "button";
    zoomBtn.className = "mermaid-btn";
    zoomBtn.textContent = "放大查看";

    actions.appendChild(modeBtn);
    actions.appendChild(zoomBtn);
    toolbar.appendChild(label);
    toolbar.appendChild(actions);

    var viewport = document.createElement("div");
    viewport.className = "mermaid-viewport";

    var renderHost = document.createElement("div");
    renderHost.className = "mermaid-render";
    renderHost.innerHTML = '<div class="mermaid-status">正在渲染流程图…</div>';

    var hint = document.createElement("div");
    hint.className = "mermaid-hint";
    hint.hidden = true;
    hint.textContent = "可左右滑动查看完整图表，或点击「放大查看」";

    viewport.appendChild(renderHost);
    figure.appendChild(toolbar);
    figure.appendChild(viewport);
    figure.appendChild(hint);

    target.parentNode.replaceChild(figure, target);

    modeBtn.addEventListener("click", function () {
      var nextMode = figure.getAttribute("data-mode") === "fit" ? "actual" : "fit";
      applyDiagramMode(figure, nextMode, true);
    });

    zoomBtn.addEventListener("click", function () {
      openDiagramModal(figure);
    });

    return {
      figure: figure,
      renderHost: renderHost,
      modeBtn: modeBtn,
      hint: hint,
      source: source,
    };
  });

  function applyDiagramMode(figure, mode, userChosen) {
    figure.setAttribute("data-mode", mode);
    if (userChosen) figure.dataset.userMode = mode;
    var svg = figure.querySelector(".mermaid-render svg");
    var modeBtn = figure.querySelector(".mermaid-actions .mermaid-btn");
    var hint = figure.querySelector(".mermaid-hint");
    var naturalW = Number(figure.dataset.naturalWidth || 0);
    if (svg && naturalW > 0) {
      if (mode === "actual") {
        svg.style.width = naturalW + "px";
        svg.style.maxWidth = "none";
      } else {
        svg.style.width = "100%";
        svg.style.maxWidth = naturalW + "px";
      }
    }
    if (modeBtn) {
      modeBtn.textContent = mode === "fit" ? "原始比例" : "适应宽度";
    }
    if (hint) {
      var viewport = figure.querySelector(".mermaid-viewport");
      hint.hidden = !(viewport && viewport.scrollWidth > viewport.clientWidth + 8);
    }
  }

  // Lightbox Modal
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
      "<span>流程图预览</span>" +
      '<button type="button" class="mermaid-btn" data-close-modal>关闭 (Esc)</button>' +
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
      clone.style.width = Math.max(naturalW, 900) + "px";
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
              '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif',
            fontSize: "15px",
            primaryColor: "#1a333b",
            primaryTextColor: "#eaf4f1",
            primaryBorderColor: "#5acbb7",
            secondaryColor: "#1d2d37",
            secondaryTextColor: "#dce6e4",
            secondaryBorderColor: "#426370",
            tertiaryColor: "#16242d",
            tertiaryTextColor: "#dce6e4",
            lineColor: "#68d8c4",
            textColor: "#eaf4f1",
            mainBkg: "#1a333b",
            nodeBorder: "#5acbb7",
            clusterBkg: "#15232c",
            clusterBorder: "#344a57",
            edgeLabelBackground: "#17232b",
          }
        : {
            background: "transparent",
            fontFamily:
              '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif',
            fontSize: "15px",
            primaryColor: "#edf6f4",
            primaryTextColor: "#16242a",
            primaryBorderColor: "#0b6e64",
            secondaryColor: "#f6f3ec",
            secondaryTextColor: "#223036",
            secondaryBorderColor: "#9eb3ae",
            tertiaryColor: "#faf9f5",
            tertiaryTextColor: "#223036",
            lineColor: "#2a7c73",
            textColor: "#16242a",
            mainBkg: "#edf6f4",
            nodeBorder: "#0b6e64",
            clusterBkg: "#f5f4ee",
            clusterBorder: "#c5d1cc",
            edgeLabelBackground: "#ffffff",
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

                  // Choose readable default mode based on viewport width
                  var viewport = item.figure.querySelector(".mermaid-viewport");
                  var availW = viewport ? viewport.clientWidth - 40 : 800;
                  var ratio = availW > 0 && naturalW > 0 ? availW / naturalW : 1;
                  var preferred =
                    item.figure.dataset.userMode || (ratio < 0.62 ? "actual" : "fit");
                  applyDiagramMode(item.figure, preferred, false);
                }
              })
              .catch(function (err) {
                item.renderHost.innerHTML =
                  '<div class="mermaid-error">流程图渲染失败：' +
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
            '<div class="mermaid-error">流程图脚本加载失败，以下为原始定义：</div><pre><code>' +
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
      if (!item.figure.dataset.userMode && item.figure.dataset.naturalWidth) {
        var naturalW = Number(item.figure.dataset.naturalWidth);
        var viewport = item.figure.querySelector(".mermaid-viewport");
        var availW = viewport ? viewport.clientWidth - 40 : 800;
        var ratio = availW > 0 && naturalW > 0 ? availW / naturalW : 1;
        applyDiagramMode(item.figure, ratio < 0.62 ? "actual" : "fit", false);
      }
    });
  });
})();
