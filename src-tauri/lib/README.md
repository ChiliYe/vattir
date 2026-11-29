# Rust 框架库

`src-tauri/src/lib.rs` 将本目录公开为 crate 根模块 `lib`。crate 内其他 Rust 文件
可以导入共享库模块：

```rust
use crate::lib::resources::read_resource;
use crate::lib::types::log::LogState;
```

应用二进制入口等独立 crate 可通过 crate 名称导入：

```rust
use vattir_lib::lib::resources::read_resource;
```

## 目录约定

- `types/`：跨功能共享类型，按类型主题拆分子模块。
- `log/`：日志实现与 Tauri commands。
- `resources/`：Tauri 附加资源读取功能。

新增模块后，在对应目录的 `mod.rs` 中添加 `pub mod <模块名>;` 声明。根目录下
`mod.rs` 再导出功能目录与 `types/`。

日志状态类型定义在 `types/log.rs`；应用启动时通过 `LogState::default()` 注册状态，
并将 `log` 模块中的 commands 添加到 `generate_handler!`。
