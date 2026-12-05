import "./style.css";
import {
  getInjections,
  i18n,
  registerDefaultLogProvider,
  type InjectionContext,
} from "./lib";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("App mount element was not found.");
}

app.textContent = "Vattir";

const context: InjectionContext = { app };

registerDefaultLogProvider();

void i18n.ready
  .then(() => {
    app.textContent = i18n.t("common", "app.title");
    return getInjections();
  })
  .then(async (injections) => {
    for (const injection of injections) {
      await injection.run(context);
    }
  })
  .catch((error: unknown) => {
    console.error("Failed to initialize the application:", error);
    app.textContent = "Vattir initialization failed";
  });
