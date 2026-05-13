(function (global) {
  var defaultFolders = ["Assets/Video", "Assets/Audio", "Assets/Images", "Assets/Sequences", "Assets/Other", "Renders"];

  var state = {
    projectSummary: null,
    lastPackageResult: null,
    lastScanResult: null,
    settings: defaultSettings()
  }

  function defaultSettings() {
    return {
      autoConsolidate: true,
      startupAgentEnabled: false,
      autoPackagrOnStartup: false
    };
  }

  function callHost(method, payload) {
    return global.PackagrBridge.callHost(method, payload);
  }

  global.PackagrState = {
    defaultFolders: defaultFolders,
    state: state,
    defaultSettings: defaultSettings,
    callHost: callHost
  };
})(window);
