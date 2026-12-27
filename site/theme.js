(() => {
  const key = "athlew-appearance";
  const modes = ["light", "dark", "system"];
  const labels = { light: "Claro", dark: "Oscuro", system: "Sistema" };
  const preference = window.matchMedia?.("(prefers-color-scheme: light)");
  let mode = "system";
  try {
    const saved = localStorage.getItem(key);
    if (modes.includes(saved)) mode = saved;
  } catch { /* Continue with the default when storage is unavailable. */ }

  function apply() {
    const theme = mode === "system" ? (preference?.matches ? "light" : "dark") : mode;
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "light" ? "#fcf8f5" : "#161218";
  }
  apply();
  preference?.addEventListener("change", () => { if (mode === "system") apply(); });

  document.addEventListener("DOMContentLoaded", () => {
    const menu = document.getElementById("theme-menu");
    const summary = menu.querySelector("summary");
    const buttons = [...menu.querySelectorAll("[data-appearance]")];
    function updateMenu() {
      for (const button of buttons) {
        const selected = button.dataset.appearance === mode;
        button.setAttribute("aria-pressed", String(selected));
        if (selected) summary.replaceChildren(button.querySelector("svg").cloneNode(true));
      }
      summary.setAttribute("aria-label", "Apariencia: " + labels[mode]);
      summary.title = "Apariencia: " + labels[mode];
    }
    for (const button of buttons) button.addEventListener("click", () => {
      mode = button.dataset.appearance;
      try { localStorage.setItem(key, mode); } catch { /* The current selection still applies. */ }
      apply();
      updateMenu();
      menu.open = false;
      summary.focus();
    });
    document.addEventListener("click", event => {
      if (!menu.contains(event.target)) menu.open = false;
    });
    menu.addEventListener("keydown", event => {
      if (event.key === "Escape" && menu.open) {
        event.stopPropagation();
        menu.open = false;
        summary.focus();
      }
    });
    updateMenu();
  });
})();
