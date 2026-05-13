var PackagrJson = (function () {
  function parse(raw) {
    if (!raw) {
      return {};
    }

    try {
      if (typeof JSON !== "undefined" && JSON.parse) {
        return JSON.parse(raw);
      }
    } catch (jsonError) {}

    try {
      return eval("(" + raw + ")");
    } catch (evalError) {
      return {};
    }
  }

  function stringify(value) {
    try {
      if (typeof JSON !== "undefined" && JSON.stringify) {
        return JSON.stringify(value);
      }
    } catch (jsonError) {}

    return legacyStringify(value);
  }

  function legacyStringify(value) {
    var type = typeof value;

    if (value === null) {
      return "null";
    }

    if (type === "number" || type === "boolean") {
      return String(value);
    }

    if (type === "string") {
      return '"' + value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\r/g, "\\r") + '"';
    }

    if (value instanceof Array) {
      var parts = [];
      for (var i = 0; i < value.length; i += 1) {
        parts.push(legacyStringify(value[i]));
      }
      return "[" + parts.join(",") + "]";
    }

    var objectParts = [];
    for (var key in value) {
      if (value.hasOwnProperty(key)) {
        objectParts.push(legacyStringify(key) + ":" + legacyStringify(value[key]));
      }
    }
    return "{" + objectParts.join(",") + "}";
  }

  return {
    parse: parse,
    stringify: stringify
  };
})();
