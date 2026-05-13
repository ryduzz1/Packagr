(function (global) {
  function encodePayload(payload) {
    return JSON.stringify(JSON.stringify(payload || {}));
  }

  function parseHostResult(raw) {
    if (!raw) {
      return { ok: true };
    }

    try {
      return JSON.parse(raw);
    } catch (error) {
      return { ok: true, message: String(raw) };
    }
  }

  function createPreviewBridge() {
    var previewOrganized = false;
    var previewExternalItems = 7;
    var previewSettings = {
      autoConsolidate: true,
      startupAgentEnabled: false,
      autoPackagrOnStartup: false
    };

    return {
      connected: false,
      evalScript: function (script) {
        return new Promise(function (resolve) {
          window.setTimeout(function () {
            if (script.indexOf("getProjectSummary") !== -1) {
              resolve({
                ok: true,
                preview: true,
                projectName: "Browser Preview Project.aep",
                projectBaseName: "Browser Preview Project",
                suggestedPackageName: "Browser Preview Project",
                projectPath: previewOrganized ? "/Users/Shared/Browser Preview Project/Browser Preview Project.aep" : "",
                projectSaved: true,
                totalItems: 18,
                footageItems: 11,
                externalItems: previewOrganized ? previewExternalItems : 7,
                missingItems: 0,
                packagrRootPath: "/Users/Shared/Browser Preview Project",
                packagrProjectInsideRoot: previewOrganized,
                packagrFolderReady: previewOrganized,
                packagrMissingFolders: previewOrganized ? [] : ["Assets/Video", "Assets/Audio", "Assets/Images", "Assets/Sequences", "Assets/Other", "Renders"],
                packagrReady: previewOrganized
              });
              return;
            }

            if (script.indexOf("getSettings") !== -1) {
              resolve({
                ok: true,
                preview: true,
                settings: previewSettings,
                message: "Preview settings loaded."
              });
              return;
            }

            if (script.indexOf("saveSettings") !== -1) {
              try {
                previewSettings = JSON.parse(JSON.parse(script.replace(/^Packagr\.saveSettings\(/, "").replace(/\)$/, "")));
              } catch (error) {}
              resolve({
                ok: true,
                preview: true,
                settings: previewSettings,
                message: "Preview settings saved."
              });
              return;
            }

            if (script.indexOf("scanExternalFiles") !== -1) {
              resolve({
                ok: true,
                preview: true,
                items: [
                  { name: "hero_plate.mov", kind: "Video", path: "/Volumes/Media/hero_plate.mov" },
                  { name: "voiceover.wav", kind: "Audio", path: "/Volumes/Audio/voiceover.wav" },
                  { name: "logo.png", kind: "Images", path: "/Users/Shared/logo.png" }
                ],
                message: "Preview scan found 3 external files."
              });
              return;
            }

            if (script.indexOf("scanMissingFiles") !== -1) {
              resolve({
                ok: true,
                preview: true,
                items: previewOrganized ? [] : [
                  { name: "missing_plate.mov", kind: "Video", path: "/Volumes/Offline/missing_plate.mov", exists: false }
                ],
                message: previewOrganized ? "No missing file references found." : "Found 1 missing file reference."
              });
              return;
            }

            if (script.indexOf("consolidateImportedAssets") !== -1) {
              previewExternalItems = 0;
              resolve({
                ok: true,
                preview: true,
                projectName: "Browser Preview Project",
                packageRoot: "/Users/Shared/Browser Preview Project",
                savedProjectPath: "/Users/Shared/Browser Preview Project/Browser Preview Project.aep",
                copiedCount: 1,
                relinkedCount: 1,
                skippedCount: 0,
                message: "Moved 1 imported asset into Packagr."
              });
              return;
            }

            if (script.indexOf("organizeCurrentProject") !== -1 || script.indexOf("packageExistingProject") !== -1) {
              previewOrganized = true;
              previewExternalItems = 0;
              resolve({
                ok: true,
                preview: true,
                projectName: "Browser Preview Project",
                packageRoot: "/Users/Shared/Browser Preview Project",
                savedProjectPath: "/Users/Shared/Browser Preview Project/Browser Preview Project.aep",
                copiedCount: 7,
                relinkedCount: 7,
                skippedCount: 0,
                message: "Preview package completed."
              });
              return;
            }

            if (script.indexOf("revealFolder") !== -1) {
              resolve({ ok: true, preview: true, message: "Preview reveal completed." });
              return;
            }

            resolve({ ok: true, preview: true, message: "Browser preview: no After Effects host connected." });
          }, 180);
        });
      }
    };
  }

  function createCepBridge() {
    if (typeof window.__adobe_cep__ === "undefined") {
      return createPreviewBridge();
    }

    return {
      connected: true,
      evalScript: function (script) {
        return new Promise(function (resolve) {
          window.__adobe_cep__.evalScript(script, function (raw) {
            resolve(parseHostResult(raw));
          });
        });
      }
    };
  }

  function callHost(method, payload) {
    var bridge = global.PackagrBridge.instance;
    var script = "Packagr." + method + "(" + encodePayload(payload) + ")";
    return bridge.evalScript(script);
  }

  global.PackagrBridge = {
    instance: createCepBridge(),
    callHost: callHost
  };
})(window);
