#!/usr/bin/env node

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const PACKAGE_ROOT = path.resolve(__dirname, "..");
const PACKAGE_JSON = require(path.join(PACKAGE_ROOT, "package.json"));
const MANIFEST_PATH = ".vattir/manifest.json";
const MANAGED_PATHS = [
  ".gitignore",
  "LICENSE",
  "README.md",
  "index.html",
  "inject/public",
  "inject/private/README.md",
  "resources",
  "src",
  "src-tauri/build.rs",
  "src-tauri/capabilities",
  "src-tauri/Cargo.lock",
  "src-tauri/Cargo.toml",
  "src-tauri/lib",
  "src-tauri/src",
  "src-tauri/tauri.conf.json",
  "tsconfig.json",
  "vite.config.ts",
];
const OBSOLETE_PATHS = [
  "inject/public/log.ts",
  "src/injections.ts",
  "src/lib/injections.ts",
  "src/lib/log.ts",
  "src/platform/log/tauri.ts",
  "src/platform/log/web.ts",
  "src-tauri/lib/log.rs",
  "src-tauri/lib/resources.rs",
];

function printHelp() {
  console.log(`Vattir project scaffolding

Usage:
  vattir create <project-directory> [--no-install]
  vattir init [vite-project-directory] [--no-install]
  vattir update [--force] [--no-install]

Commands:
  create  Create a Vite vanilla-ts project, then add the Vattir scaffold.
  init    Add the Vattir scaffold to an existing Vite project.
  update  Update scaffold files from the installed Vattir package.

Options:
  --no-install  Do not run npm install after creating or updating files.
  --force       Replace locally modified scaffold files during update.`);
}

function parseArgs(args) {
  const options = { force: false, install: true, positionals: [] };
  for (const arg of args) {
    if (arg === "--force") options.force = true;
    else if (arg === "--no-install") options.install = false;
    else if (arg.startsWith("-")) throw new Error(`Unknown option: ${arg}`);
    else options.positionals.push(arg);
  }
  return options;
}

function walkFiles(directory, relativeDirectory = "") {
  const entries = fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const files = [];
  for (const entry of entries) {
    if (entry.name === "target" || entry.name === "node_modules" || entry.name === "dist") {
      continue;
    }

    const relativePath = path.posix.join(relativeDirectory, entry.name);
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(absolutePath, relativePath));
    else if (entry.isFile()) files.push(relativePath);
  }
  return files;
}

function scaffoldFiles() {
  const files = [];
  for (const managedPath of MANAGED_PATHS) {
    const sourcePath = path.join(PACKAGE_ROOT, managedPath);
    if (!fs.existsSync(sourcePath)) {
      throw new Error(`Scaffold file is missing from this package: ${managedPath}`);
    }
    if (fs.statSync(sourcePath).isDirectory()) {
      files.push(...walkFiles(sourcePath, managedPath));
    } else {
      files.push(managedPath);
    }
  }
  return [...new Set(files)].sort();
}

function hashFile(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function mergeGitignore(existing, incoming) {
  const lines = [...existing.split(/\r?\n/), ...incoming.split(/\r?\n/)];
  return `${[...new Set(lines.map((line) => line.trimEnd()).filter(Boolean))].join("\n")}\n`;
}

function copyScaffoldFile(projectRoot, relativePath, { mergeIgnore = false } = {}) {
  const sourcePath = path.join(PACKAGE_ROOT, relativePath);
  const targetPath = path.join(projectRoot, relativePath);
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });

  if (mergeIgnore && relativePath === ".gitignore" && fs.existsSync(targetPath)) {
    const merged = mergeGitignore(
      fs.readFileSync(targetPath, "utf8"),
      fs.readFileSync(sourcePath, "utf8"),
    );
    fs.writeFileSync(targetPath, merged);
  } else {
    fs.copyFileSync(sourcePath, targetPath);
  }
  return hashFile(targetPath);
}

function removeEmptyParents(projectRoot, filePath) {
  const projectPath = path.resolve(projectRoot);
  let directory = path.dirname(path.join(projectPath, filePath));

  while (directory.startsWith(`${projectPath}${path.sep}`)) {
    if (fs.readdirSync(directory).length > 0) break;
    fs.rmdirSync(directory);
    directory = path.dirname(directory);
  }
}

function desiredPackageSections() {
  const scripts = { ...PACKAGE_JSON.scripts };
  delete scripts.test;

  return {
    scripts,
    dependencies: PACKAGE_JSON.dependencies || {},
    devDependencies: {
      ...(PACKAGE_JSON.devDependencies || {}),
      vattir: `^${PACKAGE_JSON.version}`,
    },
  };
}

function readProjectPackage(projectRoot) {
  const packagePath = path.join(projectRoot, "package.json");
  if (!fs.existsSync(packagePath)) {
    throw new Error("No package.json found. Create a Vite project first.");
  }

  const projectPackage = JSON.parse(fs.readFileSync(packagePath, "utf8"));
  const hasVite = projectPackage.dependencies?.vite || projectPackage.devDependencies?.vite;
  if (!hasVite) {
    throw new Error("This command expects a Vite project with Vite in its dependencies.");
  }
  return { packagePath, projectPackage };
}

function writeManifest(projectRoot, files, packageSections) {
  const manifestPath = path.join(projectRoot, MANIFEST_PATH);
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(
    manifestPath,
    `${JSON.stringify({ version: PACKAGE_JSON.version, files, package: packageSections }, null, 2)}\n`,
  );
}

function setPackageSections(projectPackage, sections) {
  for (const [section, values] of Object.entries(sections)) {
    projectPackage[section] ||= {};
    Object.assign(projectPackage[section], values);
  }
}

function installDependencies(projectRoot) {
  const command = process.platform === "win32" ? "npm.cmd" : "npm";
  const result = spawnSync(command, ["install"], {
    cwd: projectRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("npm install failed.");
}

function initializeProject(projectRoot, install) {
  const { packagePath, projectPackage } = readProjectPackage(projectRoot);
  const files = {};
  for (const relativePath of scaffoldFiles()) {
    files[relativePath] = copyScaffoldFile(projectRoot, relativePath, {
      mergeIgnore: true,
    });
  }

  const packageSections = desiredPackageSections();
  setPackageSections(projectPackage, packageSections);
  fs.writeFileSync(packagePath, `${JSON.stringify(projectPackage, null, 2)}\n`);
  writeManifest(projectRoot, files, packageSections);

  console.log(`Added Vattir ${PACKAGE_JSON.version} scaffold to ${projectRoot}.`);
  if (install) installDependencies(projectRoot);
  else console.log("Dependencies were not installed (--no-install).");
}

function updateProject(projectRoot, { force, install }) {
  const { packagePath, projectPackage } = readProjectPackage(projectRoot);
  const manifestPath = path.join(projectRoot, MANIFEST_PATH);
  if (!fs.existsSync(manifestPath)) {
    throw new Error("Vattir manifest not found. Run `vattir init` before updating.");
  }

  const previous = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const files = { ...(previous.files || {}) };
  const conflicts = [];
  let changed = 0;

  for (const relativePath of scaffoldFiles()) {
    const targetPath = path.join(projectRoot, relativePath);
    const sourceHash = hashFile(path.join(PACKAGE_ROOT, relativePath));
    const currentExists = fs.existsSync(targetPath);
    const unchanged = currentExists && files[relativePath] === hashFile(targetPath);

    if (!currentExists || force || unchanged) {
      files[relativePath] = copyScaffoldFile(projectRoot, relativePath, {
        mergeIgnore: true,
      });
      changed += 1;
    } else {
      conflicts.push(relativePath);
    }
    if (!files[relativePath]) files[relativePath] = sourceHash;
  }

  let removed = 0;
  for (const relativePath of OBSOLETE_PATHS) {
    const targetPath = path.join(projectRoot, relativePath);
    if (!fs.existsSync(targetPath)) {
      delete files[relativePath];
      continue;
    }

    const isUnmodifiedFile =
      fs.statSync(targetPath).isFile() &&
      files[relativePath] !== undefined &&
      files[relativePath] === hashFile(targetPath);
    if (force || isUnmodifiedFile) {
      if (!fs.statSync(targetPath).isFile()) {
        conflicts.push(relativePath);
        continue;
      }
      fs.unlinkSync(targetPath);
      removeEmptyParents(projectRoot, relativePath);
      delete files[relativePath];
      removed += 1;
    } else {
      conflicts.push(relativePath);
    }
  }

  const packageSections = desiredPackageSections();
  const previousPackage = previous.package || {};
  const packageConflicts = [];
  for (const [section, desiredValues] of Object.entries(packageSections)) {
    projectPackage[section] ||= {};
    const oldValues = previousPackage[section] || {};
    for (const [key, desiredValue] of Object.entries(desiredValues)) {
      const currentValue = projectPackage[section][key];
      const oldValue = oldValues[key];
      if (force || currentValue === oldValue || currentValue === undefined) {
        projectPackage[section][key] = desiredValue;
        oldValues[key] = desiredValue;
      } else if (section === "devDependencies" && key === "vattir") {
        oldValues[key] = currentValue;
      } else {
        packageConflicts.push(`${section}.${key}`);
      }
    }
    previousPackage[section] = oldValues;
  }

  fs.writeFileSync(packagePath, `${JSON.stringify(projectPackage, null, 2)}\n`);
  writeManifest(projectRoot, files, previousPackage);
  console.log(`Updated ${changed} Vattir scaffold file(s); removed ${removed} obsolete file(s).`);

  if (conflicts.length || packageConflicts.length) {
    console.warn("Preserved locally modified files/settings:");
    for (const conflict of [...conflicts, ...packageConflicts]) console.warn(`  ${conflict}`);
    console.warn("Review these changes manually or rerun with --force to replace them.");
  }

  if (install) installDependencies(projectRoot);
  else console.log("Dependencies were not installed (--no-install).");
}

function createWithVite(projectDirectory, install) {
  if (!projectDirectory) {
    throw new Error("Provide a project directory: `vattir create <project-directory>`.");
  }
  const projectRoot = path.resolve(process.cwd(), projectDirectory);
  if (fs.existsSync(projectRoot) && fs.readdirSync(projectRoot).length > 0) {
    throw new Error(`Target directory is not empty: ${projectRoot}`);
  }
  const viteProjectDirectory = path.relative(process.cwd(), projectRoot) || ".";

  const command = process.platform === "win32" ? "npm.cmd" : "npm";
  const result = spawnSync(
    command,
    ["create", "vite@latest", viteProjectDirectory, "--", "--template", "vanilla-ts"],
    {
      cwd: process.cwd(),
      stdio: "inherit",
      shell: process.platform === "win32",
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("Vite project initialization failed.");

  initializeProject(projectRoot, install);
}

function main() {
  const [command, ...args] = process.argv.slice(2);
  if (!command || command === "help" || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  const options = parseArgs(args);
  if (command === "create") {
    createWithVite(options.positionals[0], options.install);
  } else if (command === "init") {
    initializeProject(
      path.resolve(process.cwd(), options.positionals[0] || "."),
      options.install,
    );
  } else if (command === "update") {
    updateProject(process.cwd(), options);
  } else {
    throw new Error(`Unknown command: ${command}`);
  }
}

try {
  main();
} catch (error) {
  console.error(`vattir: ${error.message}`);
  process.exitCode = 1;
}
