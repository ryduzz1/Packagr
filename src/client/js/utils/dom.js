(function (global) {
  function qs(selector, root) {
    return (root || document).querySelector(selector);
  }

  function qsa(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formToObject(form) {
    var data = {};
    qsa("input, select, textarea", form).forEach(function (field) {
      if (!field.name) {
        return;
      }
      if (field.type === "checkbox") {
        data[field.name] = field.checked;
      } else {
        data[field.name] = field.value;
      }
    });
    return data;
  }

  global.PackagrDom = {
    qs: qs,
    qsa: qsa,
    escapeHtml: escapeHtml,
    formToObject: formToObject
  };
})(window);
