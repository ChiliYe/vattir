const assert = require("node:assert/strict");
const path = require("node:path");
const { test } = require("node:test");

const repositoryRoot = path.resolve(__dirname, "..");

test("i18n loads resource locales and applies injection translations as overrides", async () => {
  const { createServer } = await import("vite");
  const server = await createServer({
    configFile: path.join(repositoryRoot, "vite.config.ts"),
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "silent",
  });

  try {
    const { default: i18n } = await server.ssrLoadModule("/src/lib/i18n/index.ts");

    assert.deepEqual(i18n.locales, ["en-US", "zh-CN"]);

    await i18n.init();
    assert.equal(i18n.locale, "zh-CN");
    assert.equal(i18n.t("common", "app.welcome", { name: "Vattir" }), "欢迎，Vattir");
    assert.equal(i18n.t("common", "common.loading"), "正在加载……");

    await i18n.changeLocale("en-US");
    assert.equal(i18n.t("common", "app.welcome", { name: "Vattir" }), "Welcome, Vattir");
    assert.equal(i18n.t("common", "common.loading"), "Please wait...");

    await assert.rejects(i18n.changeLocale("fr-FR"), /Unsupported language/);
    assert.equal(i18n.locale, "en-US");
  } finally {
    await server.close();
  }
});
