(function () {
  "use strict";

  // 1. Smooth scroll to top
  document.querySelectorAll("[data-scroll-top]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  var docBody = document.querySelector(".doc-body");
  if (!docBody) return;

  // 2. When a post carries its H1 inside Markdown body, keep mole.fit's exact
  // visual order: Breadcrumb -> H1 Title -> Meta row -> Body prose.
  var firstEl = docBody.firstElementChild;
  var metaRow = document.querySelector("#page-blogpost > .blog-meta");
  if (firstEl && firstEl.tagName === "H1" && metaRow) {
    firstEl.insertAdjacentElement("afterend", metaRow);
  }

  // 3. Accurate CJK + Latin reading time
  var readTimeEl = document.querySelector(".blog-read-time");
  if (readTimeEl) {
    var clone = docBody.cloneNode(true);
    clone.querySelectorAll("pre > code.language-mermaid, div.language-mermaid, .blog-meta").forEach(function (n) {
      n.remove();
    });
    var text = clone.textContent || "";
    var cjk = (text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
    var latin = (text.match(/[A-Za-z0-9_]+/g) || []).length;
    var total = cjk + latin;
    if (total > 0) {
      var mins = Math.max(1, Math.round(total / 380));
      readTimeEl.textContent = "约 " + mins + " 分钟";
    }
  }

  // 4. Responsive table wrapper (.table-scroll)
  docBody.querySelectorAll("table").forEach(function (table) {
    if (table.parentElement && table.parentElement.classList.contains("table-scroll")) return;
    var wrap = document.createElement("div");
    wrap.className = "table-scroll";
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
  });

  // 5. Identify Mermaid blocks
  var mermaidCodes = Array.prototype.slice.call(
    docBody.querySelectorAll("pre > code.language-mermaid, div.language-mermaid pre > code")
  );
  var mermaidPreSet = new Set(
    mermaidCodes.map(function (code) {
      return code.closest("pre");
    })
  );

  // 6. Quiet hover copy button on non-Mermaid code/prompt blocks
  docBody.querySelectorAll("pre").forEach(function (pre) {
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

  // 7. Mermaid v11 Rendering styled in mole.fit's Tang warm parchment + fountain-pen blue palette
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
    zoomBtn.textContent = "放大查看";
    zoomBtn.setAttribute("aria-label", "放大查看流程图");

    var viewport = document.createElement("div");
    viewport.className = "mermaid-viewport";

    var renderHost = document.createElement("div");
    renderHost.className = "mermaid-render";
    renderHost.innerHTML = '<div class="mermaid-status">正在渲染流程图…</div>';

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

    if (ratio < 0.56) {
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
      "<span>流程图</span>" +
      '<button type="button" class="mermaid-modal-close" data-close-modal>关闭 (Esc)</button>' +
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
      clone.style.width = Math.max(naturalW, 1000) + "px";
      clone.style.maxWidth = "none";
    }
    body.appendChild(clone);
    m.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function getMermaidConfig() {
    return {
      startOnLoad: false,
      securityLevel: "strict",
      theme: "base",
      flowchart: {
        useMaxWidth: false,
        htmlLabels: true,
        curve: "basis",
        wrappingWidth: 260,
        nodeSpacing: 20,
        rankSpacing: 24,
        padding: 14,
      },
      themeVariables: {
        background: "transparent",
        fontFamily:
          'Charter, Georgia, "Noto Serif SC", "Source Han Serif SC", "Songti SC", STSong, serif',
        fontSize: "14.5px",
        primaryColor: "#fbfaf6",
        primaryTextColor: "#3d3d3a",
        primaryBorderColor: "#dcd9cd",
        secondaryColor: "#fefdfb",
        secondaryTextColor: "#504e49",
        secondaryBorderColor: "#ebe9df",
        tertiaryColor: "#ecf3fa",
        tertiaryTextColor: "#3d3d3a",
        lineColor: "#2d618c",
        textColor: "#3d3d3a",
        mainBkg: "#fbfaf6",
        nodeBorder: "#dcd9cd",
        clusterBkg: "#fefdfb",
        clusterBorder: "#dcd9cd",
        edgeLabelBackground: "#fefdfb",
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

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var fontsReady =
    document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();

  Promise.all([loadMermaid(), fontsReady])
    .then(function (results) {
      var mod = results[0];
      var mermaid = mod.default || mod;
      mermaid.initialize(getMermaidConfig());
      return Promise.all(
        figures.map(function (item, idx) {
          var id = "mermaid-svg-" + idx;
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
          '<div class="mermaid-error">流程图脚本加载失败：</div><pre><code>' +
          escapeHtml(item.source) +
          "</code></pre>";
      });
    });

  window.addEventListener("resize", function () {
    figures.forEach(function (item) {
      updateDiagramLayout(item.figure);
    });
  });
})();
