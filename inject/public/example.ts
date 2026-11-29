import type { InjectionContext } from "../../src/lib/injections";

export default function inject({ app }: InjectionContext): void {
  app.dataset.exampleInjection = "loaded";
}
