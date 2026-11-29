# TypeScript 库

TypeScript 端可复用的函数和类型统一放在此目录。

- `types/`：跨功能共用的协议和类型。
- `injections/`：加载及执行注入模块。
- `log/`：日志 API、默认 provider 注册和平台实现。

`injections/` 默认导出 `getInjections()`。调用时会使用 Vite 的懒加载导入，
动态加载 `inject/public/` 和 `inject/private/` 下的 TypeScript 模块，并返回按
公开优先、目录内按路径排序的 `{ path, run }` 列表。调用方可以按自己的业务逻辑
执行这些注入：

```ts
import getInjections, { type InjectionContext } from "./injections";

const injections = await getInjections();
const context: InjectionContext = { app };
for (const injection of injections) {
  await injection.run(context);
}
```

`runInjections(context)` 也可用于按默认顺序执行全部模块。注入模块必须默认导出
接收 `InjectionContext` 的函数。

## 日志 API

`types/` 集中定义跨功能共享的类型。`log/` 存放日志 API 和具体平台 provider；
应用入口通过 `registerDefaultLogProvider()` 注册默认实现，私有注入可在此基础上
替换 provider。

```ts
import { openLogFile } from "./log";

const log = await openLogFile();
await log.note("Application started");
await log.warn("A recoverable issue occurred");
await log.error("An operation failed");
```
