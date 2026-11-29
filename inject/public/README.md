# 公开注入

将可提交到 Git 的注入模块放在此目录。`example.ts` 展示了注入模块的基本写法。
Vite 会将此目录下的 TypeScript
模块打包进应用；模块路径别名为 `@inject/public/*`，可从应用逻辑或其他模块导入。

每个注入模块应默认导出一个接收 `InjectionContext` 的函数。应用启动时会先执行
公开注入，再执行本地私有注入；同一目录下按模块路径排序，支持异步函数。

```ts
import type { InjectionContext } from "../../src/lib/injections";

export default function inject({ app }: InjectionContext): void {
  app.dataset.exampleInjection = "loaded";
}
```

也可以在模块中导出具名工具，并从具体逻辑按需导入：

```ts
import { helper } from "@inject/public/helper";
```
