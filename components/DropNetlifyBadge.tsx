const source = `
(function () {
  var label = /powered\\s+by\\s+netlify/i;
  var seen = typeof WeakSet === "function" ? new WeakSet() : null;

  function blob(el) {
    return (
      (el.innerText || el.textContent || "") +
      " " +
      (el.getAttribute("aria-label") || "") +
      " " +
      (el.getAttribute("alt") || "") +
      " " +
      (el.getAttribute("title") || "")
    ).replace(/\\s+/g, " ").trim();
  }

  function isBadge(el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = el.tagName;
    if (tag === "HTML" || tag === "BODY" || tag === "MAIN" || tag === "ARTICLE") return false;
    var name = (el.id || "") + " " + (typeof el.className === "string" ? el.className : "");
    if (/netlify-(badge|branding|drawer-pill)/i.test(name)) return true;
    if (tag === "IFRAME") {
      var src = el.getAttribute("src") || "";
      var title = el.getAttribute("title") || "";
      return label.test(title) || (label.test(src) && /netlify/i.test(src));
    }
    var text = blob(el);
    return label.test(text) && text.length < 80;
  }

  function cut(el) {
    var node = el;
    var parent = node.parentElement;
    while (parent && parent !== document.body && parent !== document.documentElement && parent.childElementCount <= 3 && isBadge(parent)) {
      node = parent;
      parent = node.parentElement;
    }
    node.remove();
  }

  function inspect(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.shadowRoot) watch(node.shadowRoot);
    if (isBadge(node)) {
      cut(node);
      return;
    }
    var list = node.querySelectorAll("a, div, span, button, iframe, aside, img");
    for (var i = 0; i < list.length; i++) {
      if (list[i].shadowRoot) watch(list[i].shadowRoot);
      if (isBadge(list[i])) cut(list[i]);
    }
  }

  function watch(root) {
    if (!root || (seen && seen.has(root))) return;
    if (seen) seen.add(root);
    new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var added = records[i].addedNodes;
        for (var j = 0; j < added.length; j++) inspect(added[j]);
      }
    }).observe(root, { childList: true, subtree: true });
  }

  inspect(document.documentElement);
  watch(document.documentElement);
})();
`;

export function DropNetlifyBadge() {
  return <script id="drop-netlify-badge" dangerouslySetInnerHTML={{ __html: source }} />;
}
