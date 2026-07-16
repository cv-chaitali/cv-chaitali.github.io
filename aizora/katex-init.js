document.addEventListener("DOMContentLoaded", () => {
  if (typeof window.renderMathInElement !== "function") return;

  window.renderMathInElement(document.body, {
    delimiters: [
      { left: "\\[", right: "\\]", display: true },
      { left: "\\(", right: "\\)", display: false }
    ],
    ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"],
    throwOnError: false,
    strict: "warn"
  });

  document.documentElement.dataset.mathReady = "true";
  window.dispatchEvent(new CustomEvent("aizora:math-rendered"));
});
