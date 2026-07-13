/**
 * Apply the saved theme before first paint to prevent a dark→light flash.
 *
 * Loaded as an external script (not inline) so it runs under the extension's
 * Content Security Policy (`script-src 'self'`), which blocks inline scripts.
 */
try {
  if (localStorage.getItem("scratchpad_theme") === "light") {
    document.documentElement.setAttribute("data-theme", "light");
  }
} catch (e) {
  /* localStorage unavailable (e.g. privacy mode) — fall back to default theme */
}
