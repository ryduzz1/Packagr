//@include "./lib/json.jsx"
//@include "./lib/fileUtils.jsx"
//@include "./lib/projectPackager.jsx"

var Packagr = (function () {
  function runSafely(callback) {
    try {
      return PackagrJson.stringify(callback());
    } catch (error) {
      return PackagrJson.stringify({
        ok: false,
        message: error && error.message ? error.message : String(error)
      });
    }
  }

  function parsePayload(raw) {
    return PackagrJson.parse(raw || "{}");
  }

  function getProjectSummary() {
    return runSafely(function () {
      return PackagrProject.getProjectSummary();
    });
  }

  function getSettings() {
    return runSafely(function () {
      return PackagrProject.getSettings();
    });
  }

  function saveSettings(rawPayload) {
    return runSafely(function () {
      return PackagrProject.saveSettings(parsePayload(rawPayload));
    });
  }

  function createNewProject(rawPayload) {
    return runSafely(function () {
      return PackagrProject.createNewProject(parsePayload(rawPayload));
    });
  }

  function scanExternalFiles(rawPayload) {
    return runSafely(function () {
      return PackagrProject.scanExternalFiles(parsePayload(rawPayload));
    });
  }

  function scanMissingFiles(rawPayload) {
    return runSafely(function () {
      return PackagrProject.scanMissingFiles(parsePayload(rawPayload));
    });
  }

  function packageExistingProject(rawPayload) {
    return runSafely(function () {
      return PackagrProject.packageExistingProject(parsePayload(rawPayload));
    });
  }

  function organizeCurrentProject(rawPayload) {
    return runSafely(function () {
      return PackagrProject.organizeCurrentProject(parsePayload(rawPayload));
    });
  }

  function consolidateImportedAssets(rawPayload) {
    return runSafely(function () {
      return PackagrProject.consolidateImportedAssets(parsePayload(rawPayload));
    });
  }

  function revealFolder(rawPayload) {
    return runSafely(function () {
      return PackagrProject.revealFolder(parsePayload(rawPayload));
    });
  }

  return {
    getProjectSummary: getProjectSummary,
    getSettings: getSettings,
    saveSettings: saveSettings,
    createNewProject: createNewProject,
    scanExternalFiles: scanExternalFiles,
    scanMissingFiles: scanMissingFiles,
    packageExistingProject: packageExistingProject,
    organizeCurrentProject: organizeCurrentProject,
    consolidateImportedAssets: consolidateImportedAssets,
    revealFolder: revealFolder
  };
})();
