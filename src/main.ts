import "./style.css";
import { getInjections, registerDefaultLogProvider, type InjectionContext } from "./lib";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("App mount element was not found.");
}

app.textContent = "Vattir";

const context: InjectionContext = { app };

registerDefaultLogProvider();

getInjections()
  .then(async (injections) => {
    for (const injection of injections) {
      await injection.run(context);
    }
  })
  .catch((error: unknown) => {
    console.error("Failed to load or run injection modules:", error);
    app.textContent = "Vattir initialization failed";
  });
