# 私有注入

将不应提交到 Git 的本地注入模块放在此目录。Git 会忽略此目录中的内容，
但保留本说明文件以确保目录存在。

私有模块与公开模块遵循相同的默认导出约定，并通过 `@inject/private/*` 导入。
应用启动时，私有注入会在公开注入之后执行。请勿在这里放置密钥等需要保密的
运行时凭据：前端注入模块会被打包进应用，最终用户可以检查其内容。

## 新增本地注入模块

在此目录新建 `.ts` 文件，默认导出接收 `InjectionContext` 的函数：

```ts
import type { InjectionContext } from "../../src/lib";

export default function configureLocalFeature({ app }: InjectionContext): void {
  app.dataset.localFeature = "enabled";
}
```

无需修改加载器或手工注册。模块会在所有公开注入之后按路径顺序运行。由于目录内容
被 Git 忽略，本地模块不会提交到远程；需要和团队共享的模块应放在 `inject/public/`。
