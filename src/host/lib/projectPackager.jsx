var PackagrProject = (function () {
  function getProject() {
    if (!app.project) {
      app.newProject();
    }
    return app.project;
  }

  function projectFile() {
    var project = getProject();
    return project.file || null;
  }

  function projectRootFolder() {
    var file = projectFile();
    return file ? file.parent : null;
  }

  function defaultSettings() {
    return {
      autoConsolidate: true,
      startupAgentEnabled: false,
      autoPackagrOnStartup: false
    };
  }

  function getSettings() {
    return {
      ok: true,
      settings: readSettings(),
      settingsPath: settingsFile().fsName,
      message: "Settings loaded."
    };
  }

  function saveSettings(payload) {
    var settings = normalizeSettings(payload || {});
    var file = settingsFile();
    PackagrFiles.ensureFolder(file.parent);
    file.encoding = "UTF-8";

    if (!file.open("w")) {
      throw new Error("Could not write Packagr settings.");
    }

    file.write(PackagrJson.stringify(settings));
    file.close();

    return {
      ok: true,
      settings: settings,
      settingsPath: file.fsName,
      message: "Settings saved."
    };
  }

  function readSettings() {
    var file = settingsFile();
    var fallback = defaultSettings();

    if (!file.exists) {
      return fallback;
    }

    try {
      file.encoding = "UTF-8";
      if (!file.open("r")) {
        return fallback;
      }
      var raw = file.read();
      file.close();
      return normalizeSettings(PackagrJson.parse(raw || "{}"));
    } catch (error) {
      try {
        file.close();
      } catch (closeError) {}
      return fallback;
    }
  }

  function normalizeSettings(settings) {
    var fallback = defaultSettings();
    return {
      autoConsolidate: settings.autoConsolidate === false ? false : fallback.autoConsolidate,
      startupAgentEnabled: settings.startupAgentEnabled === true,
      autoPackagrOnStartup: settings.autoPackagrOnStartup === true
    };
  }

  function settingsFile() {
    return new File(Folder.userData.fsName + "/Packagr/settings.json");
  }

  function getProjectSummary() {
    var project = getProject();
    var footageItems = 0;
    var externalItems = 0;
    var missingItems = 0;
    var root = projectRootFolder();
    var projectBaseName = project.file ? projectNameWithoutExtension(projectDisplayName(project.file)) : "Unsaved AE Project";
    var packagrSetup = project.file ? inspectPackagrSetup(project.file, projectBaseName) : {
      rootPath: "",
      projectInsideRoot: false,
      folderStructureReady: false,
      missingFolders: PackagrFiles.defaultFolders()
    };

    for (var i = 1; i <= project.numItems; i += 1) {
      var item = project.item(i);
      if (item instanceof FootageItem && item.mainSource && item.mainSource.file) {
        footageItems += 1;
        var sourceExists = item.mainSource.file.exists;
        if (!sourceExists) {
          missingItems += 1;
        }
        if (sourceExists && (!root || !isInsideFolder(item.mainSource.file, root))) {
          externalItems += 1;
        }
      }
    }

    return {
      ok: true,
      projectName: project.file ? projectDisplayName(project.file) : "Unsaved AE Project",
      projectBaseName: projectBaseName,
      suggestedPackageName: projectBaseName,
      projectPath: project.file ? project.file.fsName : "",
      projectSaved: !!project.file,
      totalItems: project.numItems,
      footageItems: footageItems,
      externalItems: externalItems,
      missingItems: missingItems,
      packagrRootPath: packagrSetup.rootPath,
      packagrProjectInsideRoot: packagrSetup.projectInsideRoot,
      packagrFolderReady: packagrSetup.folderStructureReady,
      packagrMissingFolders: packagrSetup.missingFolders,
      packagrReady: packagrSetup.projectInsideRoot && packagrSetup.folderStructureReady,
      message: "Project status updated."
    };
  }

  function createNewProject(payload) {
    var projectName = PackagrFiles.sanitizeName(payload.projectName, "Untitled Packagr Project");
    var parent = Folder.selectDialog("Choose where Packagr should create the project folder.");

    if (!parent) {
      return { ok: false, message: "Project creation cancelled." };
    }

    var root = PackagrFiles.ensureFolder(new Folder(parent.fsName + "/" + projectName));
    var folders = payload.folders && payload.folders.length ? payload.folders : PackagrFiles.defaultFolders();
    var created = PackagrFiles.ensureStructure(root, folders);
    var projectPath = new File(root.fsName + "/" + projectName + ".aep");

    app.beginUndoGroup("New Packagr Project");
    try {
      app.newProject();
      var project = getProject();
      project.save(projectPath);
    } finally {
      app.endUndoGroup();
    }

    return {
      ok: true,
      projectName: projectName,
      projectPath: projectPath.fsName,
      rootPath: root.fsName,
      folders: created,
      message: "Created Packagr project structure and saved the .aep."
    };
  }

  function scanExternalFiles() {
    var project = getProject();
    var root = projectRootFolder();
    var items = [];

    for (var i = 1; i <= project.numItems; i += 1) {
      var item = project.item(i);
      if (!(item instanceof FootageItem) || !item.mainSource || !item.mainSource.file) {
        continue;
      }

      var file = item.mainSource.file;
      var external = !root || !isInsideFolder(file, root);
      if (external) {
        items.push({
          id: item.id,
          name: item.name,
          kind: PackagrFiles.classifyFile(file),
          path: file.fsName,
          exists: file.exists
        });
      }
    }

    return {
      ok: true,
      items: items,
      message: "Scan found " + items.length + " external footage item" + (items.length === 1 ? "." : "s.")
    };
  }

  function scanMissingFiles() {
    var project = getProject();
    var items = [];

    for (var i = 1; i <= project.numItems; i += 1) {
      var item = project.item(i);
      if (!(item instanceof FootageItem) || !item.mainSource || !item.mainSource.file) {
        continue;
      }

      var file = item.mainSource.file;
      if (!file.exists) {
        items.push({
          id: item.id,
          name: item.name,
          kind: PackagrFiles.classifyFile(file),
          path: file.fsName,
          exists: false
        });
      }
    }

    return {
      ok: true,
      items: items,
      message: items.length ? "Found " + items.length + " missing file reference" + (items.length === 1 ? "." : "s.") : "No missing file references found."
    };
  }

  function packageExistingProject(payload) {
    var project = getProject();
    var projectFileRef = projectFile();
    var packageName = packageNameFromPayload(payload);
    var scanOnly = payload.copyMode === "scan";

    if (scanOnly) {
      return scanExternalFiles(payload);
    }

    var destinationParent = Folder.selectDialog("Choose where Packagr should create the package.");

    if (!destinationParent) {
      return { ok: false, message: "Packaging cancelled." };
    }

    var packageRoot = PackagrFiles.ensureFolder(new Folder(destinationParent.fsName + "/" + packageName));
    var folders = payload.folders && payload.folders.length ? payload.folders : PackagrFiles.defaultFolders();
    PackagrFiles.ensureStructure(packageRoot, folders);

    var relinkAfterCopy = payload.relinkAfterCopy !== false;
    var overwriteExisting = payload.overwriteExisting === true;
    var savedPath = null;
    var collectResult = null;

    app.beginUndoGroup("Package Existing Project");
    try {
      collectResult = collectProjectAssets(project, packageRoot, relinkAfterCopy, overwriteExisting, false);

      var savePath = new File(packageRoot.fsName + "/" + packageName + ".aep");
      project.save(savePath);
      savedPath = savePath.fsName;
    } finally {
      app.endUndoGroup();
    }

    return {
      ok: true,
      projectName: packageName,
      packageRoot: packageRoot.fsName,
      savedProjectPath: savedPath,
      previousProjectPath: projectFileRef ? projectFileRef.fsName : "",
      copiedCount: collectResult.copied.length,
      skippedCount: collectResult.skipped.length,
      relinkedCount: collectResult.relinked.length,
      filesCopiedCount: collectResult.filesCopiedCount,
      copied: collectResult.copied,
      skipped: collectResult.skipped,
      relinked: collectResult.relinked,
      items: collectResult.items,
      message: "Packaged " + collectResult.copied.length + " source asset" + (collectResult.copied.length === 1 ? "" : "s") + " into " + packageRoot.fsName + "."
    };
  }

  function organizeCurrentProject(payload) {
    var project = getProject();
    var originalProjectFile = projectFile();

    if (!originalProjectFile) {
      return { ok: false, message: "Save the After Effects project before packaging." };
    }

    var projectName = defaultPackageName();
    var packageRoot = packageRootForProject(originalProjectFile, projectName);
    var folders = payload && payload.folders && payload.folders.length ? payload.folders : PackagrFiles.defaultFolders();
    var previousProjectPath = originalProjectFile.fsName;
    var movedProjectFile = new File(packageRoot.fsName + "/" + projectName + ".aep");
    var savedPath = null;
    var collectResult = null;

    PackagrFiles.ensureFolder(packageRoot);
    PackagrFiles.ensureStructure(packageRoot, folders);

    app.beginUndoGroup("Move Project Into Packagr Folder");
    try {
      project.save(movedProjectFile);
      savedPath = movedProjectFile.fsName;
    } finally {
      app.endUndoGroup();
    }

    removeOriginalProjectFile(previousProjectPath, movedProjectFile.fsName);

    app.open(movedProjectFile);
    project = getProject();

    app.beginUndoGroup("Relink Packagr Assets");
    try {
      collectResult = collectProjectAssets(project, packageRoot, true, false, true);
      project.save(movedProjectFile);
    } finally {
      app.endUndoGroup();
    }

    return {
      ok: true,
      projectName: projectName,
      packageRoot: packageRoot.fsName,
      savedProjectPath: savedPath,
      previousProjectPath: previousProjectPath,
      copiedCount: collectResult.copied.length,
      skippedCount: collectResult.skipped.length,
      relinkedCount: collectResult.relinked.length,
      filesCopiedCount: collectResult.filesCopiedCount,
      copied: collectResult.copied,
      skipped: collectResult.skipped,
      relinked: collectResult.relinked,
      items: collectResult.items,
      message: "Created Packagr folder, moved the project, and relinked " + collectResult.relinked.length + " footage item" + (collectResult.relinked.length === 1 ? "." : "s.")
    };
  }

  function consolidateImportedAssets() {
    var project = getProject();
    var currentProjectFile = projectFile();

    if (!currentProjectFile) {
      return { ok: false, message: "Save the After Effects project before consolidating assets." };
    }

    var setup = inspectPackagrSetup(currentProjectFile, defaultPackageName());
    if (!setup.projectInsideRoot || !setup.folderStructureReady) {
      return { ok: false, message: "Create the Packagr folder before auto-consolidating assets." };
    }

    var packageRoot = new Folder(setup.rootPath);
    var collectResult = null;

    app.beginUndoGroup("Consolidate Packagr Assets");
    try {
      collectResult = collectProjectAssets(project, packageRoot, true, false, true);
      project.save(currentProjectFile);
    } finally {
      app.endUndoGroup();
    }

    return {
      ok: true,
      projectName: defaultPackageName(),
      packageRoot: packageRoot.fsName,
      savedProjectPath: currentProjectFile.fsName,
      copiedCount: collectResult.copied.length,
      skippedCount: collectResult.skipped.length,
      relinkedCount: collectResult.relinked.length,
      filesCopiedCount: collectResult.filesCopiedCount,
      copied: collectResult.copied,
      skipped: collectResult.skipped,
      relinked: collectResult.relinked,
      items: collectResult.items,
      message: collectResult.copied.length ? "Moved " + collectResult.copied.length + " imported asset" + (collectResult.copied.length === 1 ? "" : "s") + " into Packagr." : "No external assets needed moving."
    };
  }

  function revealFolder(payload) {
    var path = payload && payload.path ? String(payload.path) : "";
    if (!path) {
      throw new Error("No folder path to reveal.");
    }

    var folder = new Folder(path);
    if (!folder.exists) {
      throw new Error("Folder does not exist: " + path);
    }

    folder.execute();
    return {
      ok: true,
      path: folder.fsName,
      message: "Revealed package folder."
    };
  }

  function copyFootageSource(source, packageRoot, kind, overwriteExisting) {
    var destinationFolder = PackagrFiles.ensureChildFolder(packageRoot, "Assets/" + kind);

    if (kind === "Sequences") {
      var sequenceResult = PackagrFiles.copySequence(source, destinationFolder, overwriteExisting);
      return {
        target: sequenceResult.firstTarget,
        filesCopied: sequenceResult.count,
        folder: sequenceResult.folder
      };
    }

    var target = PackagrFiles.uniqueFile(destinationFolder, source, overwriteExisting);
    PackagrFiles.copyFile(source, target, overwriteExisting);
    return {
      target: target,
      filesCopied: 1,
      folder: destinationFolder.fsName
    };
  }

  function collectProjectAssets(project, packageRoot, relinkAfterCopy, overwriteExisting, skipInsideRoot) {
    var copied = [];
    var skipped = [];
    var relinked = [];
    var resultItems = [];
    var copiedBySource = {};
    var filesCopiedCount = 0;

    for (var i = 1; i <= project.numItems; i += 1) {
      var item = project.item(i);
      if (!(item instanceof FootageItem) || !item.mainSource || !item.mainSource.file) {
        continue;
      }

      var source = item.mainSource.file;
      var kind = PackagrFiles.classifyFile(source);
      var sourceKey = normalizePath(source.fsName);

      if (!source.exists) {
        skipped.push({ name: item.name, path: source.fsName, reason: "Source file missing" });
        continue;
      }

      if (skipInsideRoot && isInsideFolder(source, packageRoot)) {
        skipped.push({ name: item.name, path: source.fsName, reason: "Already inside Packagr folder" });
        continue;
      }

      var copyResult = copiedBySource[sourceKey];
      if (!copyResult) {
        copyResult = copyFootageSource(source, packageRoot, kind, overwriteExisting);
        copiedBySource[sourceKey] = copyResult;
        filesCopiedCount += copyResult.filesCopied;
        copied.push({
          name: item.name,
          kind: kind,
          from: source.fsName,
          to: copyResult.target.fsName,
          filesCopied: copyResult.filesCopied
        });
        resultItems.push({ name: item.name, kind: kind, path: copyResult.target.fsName });
      }

      if (relinkAfterCopy) {
        relinkItem(item, copyResult.target, kind);
        relinked.push({ name: item.name, path: copyResult.target.fsName });
      }
    }

    return {
      copied: copied,
      skipped: skipped,
      relinked: relinked,
      items: resultItems,
      filesCopiedCount: filesCopiedCount
    };
  }

  function relinkItem(item, target, kind) {
    if (kind === "Sequences" && item.replaceWithSequence) {
      item.replaceWithSequence(target, false);
      return;
    }

    item.replace(target);
  }

  function isInsideFolder(file, folder) {
    if (!file || !folder) {
      return false;
    }

    var filePath = normalizePath(file.fsName);
    var folderPath = normalizePath(folder.fsName);
    return filePath.indexOf(folderPath + "/") === 0 || filePath === folderPath;
  }

  function normalizePath(path) {
    return String(path || "").replace(/\\/g, "/").toLowerCase();
  }

  function projectNameWithoutExtension(name) {
    return PackagrFiles.sanitizeName(String(name || "Unsaved AE Project").replace(/\.aep$/i, ""), "Unsaved AE Project");
  }

  function defaultPackageName() {
    var file = projectFile();
    return file ? projectNameWithoutExtension(projectDisplayName(file)) : "Unsaved AE Project";
  }

  function packageNameFromPayload(payload) {
    var requested = payload && payload.packageName ? payload.packageName : defaultPackageName();
    return PackagrFiles.sanitizeName(requested, defaultPackageName());
  }

  function packageRootForProject(file, projectName) {
    if (file.parent && file.parent.exists && missingPackagrFolders(file.parent).length === 0) {
      return file.parent;
    }

    var parentName = folderDisplayName(file.parent);
    if (PackagrFiles.sanitizeName(parentName, "") === projectName) {
      return file.parent;
    }

    return new Folder(file.parent.fsName + "/" + projectName);
  }

  function inspectPackagrSetup(file, projectName) {
    var parent = file.parent;
    var parentMissing = missingPackagrFolders(parent);

    if (parent.exists && parentMissing.length === 0) {
      return {
        rootPath: parent.fsName,
        projectInsideRoot: true,
        folderStructureReady: true,
        missingFolders: []
      };
    }

    var root = packageRootForProject(file, projectName);
    var missing = missingPackagrFolders(root);

    return {
      rootPath: root.fsName,
      projectInsideRoot: normalizePath(file.parent.fsName) === normalizePath(root.fsName),
      folderStructureReady: root.exists && missing.length === 0,
      missingFolders: missing
    };
  }

  function missingPackagrFolders(root) {
    var folders = PackagrFiles.defaultFolders();
    var missing = [];

    for (var i = 0; i < folders.length; i += 1) {
      var child = new Folder(root.fsName + "/" + folders[i]);
      if (!child.exists) {
        missing.push(folders[i]);
      }
    }

    return missing;
  }

  function removeOriginalProjectFile(previousPath, movedPath) {
    if (normalizePath(previousPath) === normalizePath(movedPath)) {
      return;
    }

    var original = new File(previousPath);
    if (original.exists) {
      original.remove();
    }
  }

  function folderDisplayName(folder) {
    var name = folder && folder.name ? folder.name : "";
    try {
      name = decodeURI(name);
    } catch (decodeError) {}
    return name;
  }

  function projectDisplayName(file) {
    var name = file && file.name ? file.name : "";
    try {
      name = decodeURI(name);
    } catch (decodeError) {}
    return name || "Unsaved AE Project";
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
