(function (global) {
  var dom = global.PackagrDom;
  var bridge = global.PackagrBridge;
  var stateApi = global.PackagrState;
  var views = global.PackagrViews;

  var viewMount = dom.qs("#viewMount");
  var hostBadge = dom.qs("#hostBadge");
  var statusbar = dom.qs(".statusbar");
  var statusText = dom.qs("#statusText");
  var settingsToggle = dom.qs("#settingsToggle");
  var settingsPanel = dom.qs("#settingsPanel");
  var settingsClose = dom.qs("#settingsClose");
  var settingsForm = dom.qs("#settingsForm");
  var refreshTimer = null;
  var refreshInFlight = false;
  var autoConsolidateInFlight = false;
  var autoPackagrInFlight = false;
  var lastAutoPackagrPath = "";
  var lastRenderedHtml = "";

  function setStatus(message, tone) {
    statusText.textContent = message;
    statusbar.classList.toggle("success", tone === "success");
    statusbar.classList.toggle("error", tone === "error");
  }

  function render() {
    var nextHtml = views.renderMainView();
    if (lastRenderedHtml !== nextHtml) {
      lastRenderedHtml = nextHtml;
      viewMount.innerHTML = nextHtml;
      bindViewEvents();
    }
    syncSettingsForm();
  }

  function syncSettingsForm() {
    if (!settingsForm) {
      return;
    }

    var settings = stateApi.state.settings || stateApi.defaultSettings();
    dom.qs("#autoConsolidate").checked = settings.autoConsolidate !== false;
    dom.qs("#startupAgentEnabled").checked = settings.startupAgentEnabled === true;
    dom.qs("#autoPackagrOnStartup").checked = settings.autoPackagrOnStartup === true;
  }

  function refreshSummary(silent) {
    if (refreshInFlight) {
      return Promise.resolve(stateApi.state.projectSummary || {});
    }

    refreshInFlight = true;
    if (!silent) {
      setStatus("Reading After Effects project...");
    }

    return stateApi.callHost("getProjectSummary", {}).then(function (result) {
      stateApi.state.projectSummary = result;
      hostBadge.textContent = bridge.instance.connected ? "AE Connected" : "Preview";
      hostBadge.classList.toggle("connected", bridge.instance.connected);
      if (!silent) {
        setStatus(result.message || "Project status updated.", result.ok === false ? "error" : "success");
      }
      render();
      return result;
    }).catch(function (error) {
      var message = error && error.message ? error.message : String(error);
      if (!silent) {
        setStatus(message, "error");
      }
      return { ok: false, message: message };
    }).then(function (result) {
      refreshInFlight = false;
      if (!maybeAutoPackagr(result)) {
        maybeAutoConsolidate(result);
      }
      return result;
    });
  }

  function maybeAutoPackagr(summary) {
    var settings = stateApi.state.settings || {};
    if (
      settings.autoPackagrOnStartup !== true ||
      autoPackagrInFlight ||
      !summary ||
      summary.ok === false ||
      !summary.projectSaved ||
      summary.packagrReady ||
      !summary.projectPath ||
      summary.projectPath === lastAutoPackagrPath
    ) {
      return false;
    }

    autoPackagrInFlight = true;
    lastAutoPackagrPath = summary.projectPath;
    setStatus("Creating Packagr folder for saved project...");
    stateApi.callHost("organizeCurrentProject", {
      folders: stateApi.defaultFolders
    }).then(function (result) {
      autoPackagrInFlight = false;
      if (result.ok === false) {
        setStatus(result.message || "Auto-Packagr failed.", "error");
        return result;
      }

      stateApi.state.lastPackageResult = result;
      setStatus(result.message || "Project converted to Packagr.", "success");
      return refreshSummary(true);
    }).catch(function (error) {
      autoPackagrInFlight = false;
      setStatus(error && error.message ? error.message : String(error), "error");
    });

    return true;
  }

  function maybeAutoConsolidate(summary) {
    var settings = stateApi.state.settings || {};
    if (settings.autoConsolidate === false || autoConsolidateInFlight || !summary || summary.ok === false || !summary.packagrReady || !summary.externalItems) {
      return;
    }

    autoConsolidateInFlight = true;
    setStatus("Moving imported assets into Packagr...");
    stateApi.callHost("consolidateImportedAssets", {}).then(function (result) {
      autoConsolidateInFlight = false;
      if (result.ok === false) {
        setStatus(result.message || "Auto-consolidate failed.", "error");
        return result;
      }

      stateApi.state.lastPackageResult = result;
      setStatus(result.message || "Imported assets moved into Packagr.", "success");
      return refreshSummary(true);
    }).catch(function (error) {
      autoConsolidateInFlight = false;
      setStatus(error && error.message ? error.message : String(error), "error");
    });
  }

  function loadSettings() {
    return stateApi.callHost("getSettings", {}).then(function (result) {
      if (result && result.settings) {
        stateApi.state.settings = result.settings;
      }
      syncSettingsForm();
      return result;
    }).catch(function () {
      syncSettingsForm();
    });
  }

  function saveSettings() {
    var settings = {
      autoConsolidate: !!dom.qs("#autoConsolidate").checked,
      startupAgentEnabled: !!dom.qs("#startupAgentEnabled").checked,
      autoPackagrOnStartup: !!dom.qs("#autoPackagrOnStartup").checked
    };

    stateApi.state.settings = settings;
    setStatus("Saving Packagr settings...");
    return stateApi.callHost("saveSettings", settings).then(function (result) {
      if (result && result.settings) {
        stateApi.state.settings = result.settings;
      }
      setStatus(result.message || "Settings saved.", result.ok === false ? "error" : "success");
      syncSettingsForm();
      return result;
    }).catch(function (error) {
      setStatus(error && error.message ? error.message : String(error), "error");
    });
  }

  function bindViewEvents() {
    var organizeButton = dom.qs("#organizeProject");
    var scanMissingButton = dom.qs("#scanMissing");
    var revealPackageButtons = dom.qsa(".reveal-package");
    var dismissResultButton = dom.qs("#dismissResult");

    if (organizeButton) {
      organizeButton.addEventListener("click", function () {
        organizeButton.disabled = true;
        setStatus("Creating Packagr folder and relinking assets...");
        stateApi.callHost("organizeCurrentProject", {
          folders: stateApi.defaultFolders
        }).then(function (result) {
          if (result.ok === false) {
            stateApi.state.lastPackageResult = null;
            setStatus(result.message || "Packaging failed.", "error");
            render();
            return result;
          }

          stateApi.state.lastPackageResult = result;
          setStatus(result.message || "Project packaged.", "success");
          return refreshSummary(true);
        }).catch(function (error) {
          setStatus(error && error.message ? error.message : String(error), "error");
          render();
        });
      });
    }

    if (scanMissingButton) {
      scanMissingButton.addEventListener("click", function () {
        scanMissingButton.disabled = true;
        setStatus("Scanning for missing file references...");
        stateApi.callHost("scanMissingFiles", {}).then(function (result) {
          stateApi.state.lastScanResult = result;
          setStatus(result.message || "Missing-file scan finished.", result.ok === false ? "error" : "success");
          render();
        }).catch(function (error) {
          setStatus(error && error.message ? error.message : String(error), "error");
          render();
        });
      });
    }

    revealPackageButtons.forEach(function (revealPackageButton) {
      revealPackageButton.addEventListener("click", function () {
        var result = stateApi.state.lastPackageResult || {};
        var path = revealPackageButton.getAttribute("data-path") || result.packageRoot || "";
        setStatus("Opening package folder...");
        stateApi.callHost("revealFolder", { path: path }).then(function (revealResult) {
          setStatus(revealResult.message || "Package folder opened.", revealResult.ok === false ? "error" : "success");
        }).catch(function (error) {
          setStatus(error && error.message ? error.message : String(error), "error");
        });
      });
    });

    if (dismissResultButton) {
      dismissResultButton.addEventListener("click", function () {
        var popup = dom.qs(".result-popup");
        if (!popup || popup.classList.contains("closing")) {
          return;
        }

        popup.classList.add("closing");
        global.setTimeout(function () {
          stateApi.state.lastPackageResult = null;
          render();
        }, 220);
      });
    }
  }

  if (settingsToggle) {
    settingsToggle.addEventListener("click", function () {
      settingsPanel.classList.toggle("hidden");
      syncSettingsForm();
    });
  }

  if (settingsClose) {
    settingsClose.addEventListener("click", function () {
      settingsPanel.classList.add("hidden");
    });
  }

  if (settingsForm) {
    settingsForm.addEventListener("change", saveSettings);
  }

  render();
  loadSettings().then(function () {
    refreshSummary(false);
  });
  refreshTimer = global.setInterval(function () {
    refreshSummary(true);
  }, 5000);

  global.addEventListener("beforeunload", function () {
    if (refreshTimer) {
      global.clearInterval(refreshTimer);
    }
  });
})(window);
