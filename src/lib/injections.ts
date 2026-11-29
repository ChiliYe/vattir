export interface InjectionContext {
  app: HTMLDivElement;
}

export type Injection = (context: InjectionContext) => void | Promise<void>;

export interface LoadedInjection {
  path: string;
  run: Injection;
}

type InjectionLoaderMap = Record<string, () => Promise<Injection>>;

const publicInjectionLoaders = import.meta.glob<Injection>("../../inject/public/**/*.ts", {
  import: "default",
});

const privateInjectionLoaders = import.meta.glob<Injection>("../../inject/private/**/*.ts", {
  import: "default",
});

async function loadScope(loaders: InjectionLoaderMap): Promise<LoadedInjection[]> {
  const entries = Object.entries(loaders).sort(([left], [right]) => left.localeCompare(right));

  return Promise.all(
    entries.map(async ([path, load]) => {
      const injection = await load();
      if (typeof injection !== "function") {
        throw new TypeError(`Injection module "${path}" must have a default function export.`);
      }

      return { path, run: injection };
    }),
  );
}

export async function getInjections(): Promise<LoadedInjection[]> {
  return [
    ...(await loadScope(publicInjectionLoaders)),
    ...(await loadScope(privateInjectionLoaders)),
  ];
}

export default getInjections;

export async function runInjections(context: InjectionContext): Promise<void> {
  for (const injection of await getInjections()) {
    await injection.run(context);
  }
}
