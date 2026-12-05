const assert = require("node:assert/strict");
const path = require("node:path");
const { test } = require("node:test");

const repositoryRoot = path.resolve(__dirname, "..");

test("injection loader excludes i18n dictionary modules", async () => {
  const { createServer } = await import("vite");
  const server = await createServer({
    configFile: path.join(repositoryRoot, "vite.config.ts"),
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "silent",
  });

  try {
    const { default: getInjections } = await server.ssrLoadModule(
      "/src/lib/injections/index.ts",
    );
    const injections = await getInjections();

    assert.deepEqual(
      injections.map(({ path: modulePath }) => modulePath),
      ["../../../inject/public/example.ts"],
    );
    assert.equal(typeof injections[0].run, "function");
  } finally {
    await server.close();
  }
});
