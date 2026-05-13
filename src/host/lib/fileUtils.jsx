var PackagrFiles = (function () {
  function sanitizeName(value, fallback) {
    var name = String(value || fallback || "Packagr Project");
    name = name.replace(/[\\\/:\*\?"<>\|]/g, "_").replace(/^\s+|\s+$/g, "");
    return name || fallback || "Packagr Project";
  }

  function ensureFolder(folder) {
    if (!folder.exists && !folder.create()) {
      throw new Error("Could not create folder: " + folder.fsName);
    }
    return folder;
  }

  function ensureChildFolder(parent, relativePath) {
    var pieces = String(relativePath || "").split("/");
    var current = parent;
    for (var i = 0; i < pieces.length; i += 1) {
      if (!pieces[i]) {
        continue;
      }
      current = ensureFolder(new Folder(current.fsName + "/" + pieces[i]));
    }
    return current;
  }

  function uniqueChildFolder(parent, folderName, overwriteExisting) {
    var safeName = sanitizeName(folderName, "Folder");
    var folder = new Folder(parent.fsName + "/" + safeName);
    if (overwriteExisting || !folder.exists) {
      return ensureFolder(folder);
    }

    var index = 2;
    while (folder.exists) {
      folder = new Folder(parent.fsName + "/" + safeName + "_" + index);
      index += 1;
    }

    return ensureFolder(folder);
  }

  function ensureStructure(rootFolder, folders) {
    var created = [];
    for (var i = 0; i < folders.length; i += 1) {
      var folder = ensureChildFolder(rootFolder, folders[i]);
      created.push(folder.fsName);
    }
    return created;
  }

  function extensionOf(file) {
    var name = file && file.name ? file.name : "";
    var dot = name.lastIndexOf(".");
    return dot >= 0 ? name.substr(dot + 1).toLowerCase() : "";
  }

  function classifyFile(file) {
    var ext = extensionOf(file);
    var video = { mov: true, mp4: true, m4v: true, avi: true, mxf: true, mpg: true, mpeg: true, r3d: true, braw: true };
    var audio = { wav: true, aif: true, aiff: true, mp3: true, m4a: true };
    var images = { png: true, jpg: true, jpeg: true, tif: true, tiff: true, psd: true, ai: true, svg: true, exr: true, dpx: true };
    var sequences = { exr: true, dpx: true, tga: true };

    if (sequences[ext] && looksLikeSequence(file.name)) {
      return "Sequences";
    }
    if (video[ext]) {
      return "Video";
    }
    if (audio[ext]) {
      return "Audio";
    }
    if (images[ext]) {
      return "Images";
    }
    return "Other";
  }

  function baseName(file) {
    var name = file && file.name ? file.name : "";
    var dot = name.lastIndexOf(".");
    return dot >= 0 ? name.substr(0, dot) : name;
  }

  function looksLikeSequence(name) {
    return /(\d{3,})(\.[^\.]+)$/.test(String(name || ""));
  }

  function sequencePattern(file) {
    var name = file && file.name ? file.name : "";
    var match = /^(.*?)(\d+)(\.[^\.]+)$/.exec(name);
    if (!match) {
      return null;
    }

    return {
      prefix: match[1],
      digits: match[2].length,
      suffix: match[3],
      expression: new RegExp("^" + escapeRegExp(match[1]) + "\\d{" + match[2].length + "}" + escapeRegExp(match[3]) + "$")
    };
  }

  function sequenceFolderName(file) {
    var pattern = sequencePattern(file);
    if (!pattern) {
      return baseName(file);
    }

    return sanitizeName(pattern.prefix.replace(/[\._\-\s]+$/g, "") || baseName(file), "Sequence");
  }

  function collectSequenceFiles(firstFile) {
    var pattern = sequencePattern(firstFile);
    if (!pattern || !firstFile.parent || !firstFile.parent.exists) {
      return [firstFile];
    }

    var files = firstFile.parent.getFiles(function (entry) {
      return entry instanceof File && pattern.expression.test(entry.name);
    });

    files.sort(function (a, b) {
      return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
    });

    return files;
  }

  function copySequence(firstFile, sequenceRootFolder, overwriteExisting) {
    var sequenceFiles = collectSequenceFiles(firstFile);
    var sequenceFolder = uniqueChildFolder(sequenceRootFolder, sequenceFolderName(firstFile), overwriteExisting);
    var copied = [];
    var firstTarget = null;

    for (var i = 0; i < sequenceFiles.length; i += 1) {
      var target = uniqueFile(sequenceFolder, sequenceFiles[i], overwriteExisting);
      copyFile(sequenceFiles[i], target, overwriteExisting);
      copied.push(target.fsName);
      if (sequenceFiles[i].fsName === firstFile.fsName) {
        firstTarget = target;
      }
    }

    if (!firstTarget && copied.length) {
      firstTarget = new File(copied[0]);
    }

    return {
      firstTarget: firstTarget,
      files: copied,
      count: copied.length,
      folder: sequenceFolder.fsName
    };
  }

  function escapeRegExp(value) {
    return String(value).replace(/[\-\[\]\/\{\}\(\)\*\+\?\.\\\^\$\|]/g, "\\$&");
  }

  function uniqueFile(destinationFolder, sourceFile, overwriteExisting) {
    var target = new File(destinationFolder.fsName + "/" + sourceFile.name);
    if (overwriteExisting || !target.exists) {
      return target;
    }

    var name = sourceFile.name;
    var dot = name.lastIndexOf(".");
    var base = dot >= 0 ? name.substr(0, dot) : name;
    var ext = dot >= 0 ? name.substr(dot) : "";
    var index = 2;

    while (target.exists) {
      target = new File(destinationFolder.fsName + "/" + base + "_" + index + ext);
      index += 1;
    }

    return target;
  }

  function copyFile(sourceFile, targetFile, overwriteExisting) {
    if (!sourceFile || !sourceFile.exists) {
      throw new Error("Missing source file: " + (sourceFile ? sourceFile.fsName : "unknown"));
    }

    if (targetFile.exists && overwriteExisting) {
      targetFile.remove();
    }

    if (!targetFile.exists && !sourceFile.copy(targetFile.fsName)) {
      throw new Error("Could not copy asset to: " + targetFile.fsName);
    }

    return targetFile;
  }

  function defaultFolders() {
    return ["Assets/Video", "Assets/Audio", "Assets/Images", "Assets/Sequences", "Assets/Other", "Renders"];
  }

  return {
    sanitizeName: sanitizeName,
    ensureFolder: ensureFolder,
    ensureChildFolder: ensureChildFolder,
    uniqueChildFolder: uniqueChildFolder,
    ensureStructure: ensureStructure,
    classifyFile: classifyFile,
    looksLikeSequence: looksLikeSequence,
    collectSequenceFiles: collectSequenceFiles,
    copySequence: copySequence,
    uniqueFile: uniqueFile,
    copyFile: copyFile,
    defaultFolders: defaultFolders
  };
})();
