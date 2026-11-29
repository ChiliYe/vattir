const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, test } = require("node:test");

const repositoryRoot = path.resolve(__dirname, "..");
const cliPath = path.join(repositoryRoot, "bin", "vattir.cjs");
const temporaryDirectories = [];

function createViteProject() {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), "vattir-cli-test-"));
  temporaryDirectories.push(projectRoot);
  fs.writeFileSync(
    path.join(projectRoot, "package.json"),
    `${JSON.stringify(
      {
        name: "test-vattir-project",
        version: "0.0.0",
        devDependencies: { vite: "^7.0.0" },
      },
      null,
      2,
    )}\n`,
  );
  fs.writeFileSync(path.join(projectRoot, ".gitignore"), "node_modules\n");
  fs.mkdirSync(path.join(projectRoot, "src"));
  fs.writeFileSync(path.join(projectRoot, "src", "main.ts"), "export {};\n");
  return projectRoot;
}

function runCli(projectRoot, ...args) {
  return spawnSync(process.execPath, [cliPath, ...args], {
    cwd: projectRoot,
    encoding: "utf8",
  });
}

after(() => {
  for (const directory of temporaryDirectories) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("init adds the Vattir scaffold and preserves existing Vite ignore rules", () => {
  const projectRoot = createViteProject();
  const result = runCli(projectRoot, "init", "--no-install");

  assert.equal(result.status, 0, result.stderr);
  assert.ok(fs.existsSync(path.join(projectRoot, "src-tauri", "tauri.conf.json")));
  assert.ok(fs.existsSync(path.join(projectRoot, "src-tauri", "lib", "resources.rs")));
  assert.ok(fs.existsSync(path.join(projectRoot, "inject", "private", "README.md")));
  assert.ok(fs.existsSync(path.join(projectRoot, ".vattir", "manifest.json")));
  assert.match(fs.readFileSync(path.join(projectRoot, ".gitignore"), "utf8"), /node_modules/);
  assert.match(fs.readFileSync(path.join(projectRoot, ".gitignore"), "utf8"), /inject\/private/);

  const projectPackage = JSON.parse(
    fs.readFileSync(path.join(projectRoot, "package.json"), "utf8"),
  );
  assert.equal(projectPackage.scripts.tauri, "tauri");
  assert.equal(projectPackage.scripts.test, undefined);
  assert.ok(projectPackage.devDependencies.vattir);
});

test("update preserves locally changed scaffold files unless forced", () => {
  const projectRoot = createViteProject();
  assert.equal(runCli(projectRoot, "init", "--no-install").status, 0);

  const localMain = "// project-specific entry point\n";
  fs.writeFileSync(path.join(projectRoot, "src", "main.ts"), localMain);
  const result = runCli(projectRoot, "update", "--no-install");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.readFileSync(path.join(projectRoot, "src", "main.ts"), "utf8"), localMain);
  assert.match(result.stderr, /src\/main\.ts/);

  const forcedUpdate = runCli(projectRoot, "update", "--force", "--no-install");
  assert.equal(forcedUpdate.status, 0, forcedUpdate.stderr);
  assert.notEqual(fs.readFileSync(path.join(projectRoot, "src", "main.ts"), "utf8"), localMain);
});
