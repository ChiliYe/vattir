# TypeScript 库

TypeScript 端可复用的函数和类型统一放在此目录。

`injections.ts` 默认导出 `getInjections()`。调用时会使用 Vite 的懒加载导入，
动态加载 `inject/public/` 和 `inject/private/` 下的 TypeScript 模块，并返回按
公开优先、目录内按路径排序的 `{ path, run }` 列表。调用方可以按自己的业务逻辑
执行这些注入：

```ts
import getInjections, { type InjectionContext } from "./lib/injections";

const injections = await getInjections();
const context: InjectionContext = { app };
for (const injection of injections) {
  await injection.run(context);
}
```

`runInjections(context)` 也可用于按默认顺序执行全部模块。注入模块必须默认导出
接收 `InjectionContext` 的函数。
