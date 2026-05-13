(function (global) {
  var dom = global.PackagrDom;
  var stateApi = global.PackagrState;

  function projectLine(summary) {
    var data = summary || {};
    return [
      '<div class="project-line">',
      '  <strong>' + dom.escapeHtml(data.projectName || "No project loaded") + '</strong>',
      '  <span>' + dom.escapeHtml(data.projectPath || "Save the After Effects project first") + '</span>',
      '</div>'
    ].join("");
  }

  function preflightRow(summary) {
    var data = summary || {};
    var saved = !!data.projectSaved || !!data.preview;
    var missing = data.missingItems || 0;
    var ready = !!data.packagrReady;
    var external = data.externalItems || 0;
    return [
      '<div class="preflight-row">',
      '  <span class="status-chip ' + (saved ? "ok" : "warn") + '">Saved <strong>' + (saved ? "Yes" : "No") + '</strong></span>',
      '  <span class="status-chip ' + (external ? "warn" : "ok") + '">External <strong>' + dom.escapeHtml(external) + '</strong></span>',
      '  <span class="status-chip ' + (missing ? "warn" : "ok") + '">Missing <strong>' + dom.escapeHtml(missing) + '</strong></span>',
      '  <span class="status-chip ' + (ready ? "ok" : "warn") + '">Packagr <strong>' + (ready ? "Ready" : "Setup") + '</strong></span>',
      '</div>'
    ].join("");
  }

  function readyState(summary) {
    var missing = summary.missingItems || 0;
    var external = summary.externalItems || 0;
    var detail = "Project is already organized.";
    if (missing || external) {
      detail = missing + " missing, " + external + " external";
    }

    return [
      '<div class="ready-state">',
      '  <div>',
      '    <strong>Packagr folder is ready</strong>',
      '    <span>' + dom.escapeHtml(detail) + '</span>',
      '  </div>',
      '  <button class="ghost ready-reveal reveal-package" type="button" data-path="' + dom.escapeHtml(summary.packagrRootPath || "") + '">Reveal Folder</button>',
      '</div>'
    ].join("");
  }

  function resultPopup(result) {
    if (!result) {
      return "";
    }

    return [
      '<section class="result-popup">',
      '  <button id="dismissResult" class="icon-button result-close" type="button" aria-label="Close package result">',
      '    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">',
      '      <path d="M18 6 6 18" />',
      '      <path d="m6 6 12 12" />',
      '    </svg>',
      '  </button>',
      '  <div class="result-copy">',
      '    <div>',
      '      <strong>Packaged</strong>',
      '      <p>' + dom.escapeHtml(result.packageRoot || "No package folder returned") + '</p>',
      '    </div>',
      '  </div>',
      '  <div class="result-stats">',
      '    <span>Copied <strong>' + dom.escapeHtml(result.copiedCount || 0) + '</strong></span>',
      '    <span>Relinked <strong>' + dom.escapeHtml(result.relinkedCount || 0) + '</strong></span>',
      '    <span>Skipped <strong>' + dom.escapeHtml(result.skippedCount || 0) + '</strong></span>',
      '  </div>',
      '  <button class="ghost compact-action reveal-package" type="button" data-path="' + dom.escapeHtml(result.packageRoot || "") + '">Reveal Folder</button>',
      '</section>'
    ].join("");
  }

  function scanResult(result) {
    if (!result) {
      return "";
    }

    var items = result.items || [];
    if (!items.length) {
      return '<div class="scan-summary ok-text">No missing file references found.</div>';
    }

    return [
      '<div class="scan-summary">',
      '  <strong>' + dom.escapeHtml(items.length) + ' missing ' + (items.length === 1 ? "file" : "files") + '</strong>',
      '  <span>' + dom.escapeHtml(items[0].name || "Missing footage") + '</span>',
      '</div>'
    ].join("");
  }

  function renderMainView() {
    var summary = stateApi.state.projectSummary || {};
    var canPackage = !!summary.projectSaved || !!summary.preview;
    var packagrReady = !!summary.packagrReady;
    return [
      '<section class="project-card main-card">',
      projectLine(summary),
      preflightRow(summary),
      canPackage ? '' : '<p class="warning-line">Save the After Effects project before packaging.</p>',
      packagrReady ? readyState(summary) : [
        '  <div class="action-stack">',
        '    <button id="organizeProject" class="apply primary-action" type="button" ' + (canPackage ? "" : "disabled") + '>Create Packagr Folder</button>',
        '    <button id="scanMissing" class="ghost secondary-action" type="button" ' + (canPackage ? "" : "disabled") + '>Scan Missing Files</button>',
        '  </div>',
        scanResult(stateApi.state.lastScanResult)
      ].join(""),
      '</section>',
      resultPopup(stateApi.state.lastPackageResult)
    ].join("");
  }

  global.PackagrViews = {
    renderMainView: renderMainView
  };
})(window);
