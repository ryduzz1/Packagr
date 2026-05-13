/*
  Optional After Effects startup watcher for Packagr.

  The installer copies this file into each detected AE Scripts/Startup folder.
  It stays dormant until "Run at AE startup" is enabled in Packagr settings.
*/
(function () {
  var TICK_MS = 5000;
  var TASK_NAME = "PackagrStartup_tick";

  function extensionHostFile() {
    return new File(Folder.userData.fsName + "/Adobe/CEP/extensions/Packagr/host/packagr.jsx");
  }

  function loadPackagrHost() {
    if ($.global.PackagrProject) {
      return true;
    }

    var hostFile = extensionHostFile();
    if (!hostFile.exists) {
      return false;
    }

    $.evalFile(hostFile);
    return !!$.global.PackagrProject;
  }

  function tick() {
    try {
      if (loadPackagrHost() && app.project && app.project.file) {
        var settingsResult = PackagrProject.getSettings();
        var settings = settingsResult && settingsResult.settings ? settingsResult.settings : {};

        if (settings.startupAgentEnabled === true) {
          var summary = PackagrProject.getProjectSummary();

          if (settings.autoPackagrOnStartup === true && summary.projectSaved && !summary.packagrReady) {
            PackagrProject.organizeCurrentProject({ folders: PackagrFiles.defaultFolders() });
          } else if (settings.autoConsolidate !== false && summary.packagrReady && summary.externalItems > 0) {
            PackagrProject.consolidateImportedAssets();
          }
        }
      }
    } catch (error) {
      // Startup scripts should never interrupt After Effects launch or normal use.
    }

    app.scheduleTask(TASK_NAME + "()", TICK_MS, false);
  }

  if (!$.global.__PackagrStartupWatcherActive) {
    $.global.__PackagrStartupWatcherActive = true;
    $.global[TASK_NAME] = tick;
    app.scheduleTask(TASK_NAME + "()", TICK_MS, false);
  }
})();
