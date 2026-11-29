# Tauri 附加资源

将需要随桌面应用分发的文件放在此目录。Tauri 配置会将目录内容打包到应用资源
目录下的 `resources/` 路径中。

Rust 侧可使用 `app.path().resolve("resources/<文件路径>", BaseDirectory::Resource)`
解析资源路径；前端可通过 `@tauri-apps/api/core` 调用项目提供的 `read_resource`
命令读取文件内容：

```ts
import { invoke } from "@tauri-apps/api/core";

const bytes = await invoke<number[]>("read_resource", { path: "example.txt" });
const text = new TextDecoder().decode(new Uint8Array(bytes));
```

`path` 是相对于 `resources/` 的相对路径，不要传入绝对路径或 `..` 路径段。
