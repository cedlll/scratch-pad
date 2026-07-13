/**
 * localStorage fallback for the chrome.storage.local API.
 *
 * Used when the app runs outside the Chrome extension context (i.e. the web
 * app), so newtab.js can call the same storage API in both environments.
 * Loaded as an external script so it also works under the extension CSP
 * (`script-src 'self'`), where it no-ops because chrome.storage already exists.
 */
(function () {
  if (typeof chrome !== "undefined" && chrome.storage) {
    return;
  }

  let store = {};
  try {
    store = JSON.parse(localStorage.getItem("_sp") || "{}");
  } catch (e) {
    store = {};
  }
  const persist = () => localStorage.setItem("_sp", JSON.stringify(store));

  window.chrome = window.chrome || {};
  window.chrome.runtime = window.chrome.runtime || {};

  window.chrome.storage = {
    local: {
      get(keys, cb) {
        const result = {};
        for (const k of (Array.isArray(keys) ? keys : [keys])) {
          if (k in store) {
            result[k] = store[k];
          }
        }
        cb(result);
      },
      set(items, cb) {
        // Mirror Chrome's contract: surface quota/serialization failures via
        // chrome.runtime.lastError during the callback rather than throwing.
        window.chrome.runtime.lastError = null;
        try {
          Object.assign(store, items);
          persist();
        } catch (e) {
          window.chrome.runtime.lastError = {
            message: (e && e.message) || "Storage write failed (quota exceeded?)",
          };
        }
        if (cb) {
          cb();
        }
        window.chrome.runtime.lastError = null;
      },
    },
  };
})();
