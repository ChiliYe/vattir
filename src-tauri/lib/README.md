# Rust 框架库

框架 Rust 库模块集中放在此目录。`src-tauri/src/lib.rs` 将本目录的 `mod.rs`
公开为 crate 根模块 `lib`，因此同一 crate 中的 Rust 文件可以导入：

```rust
use crate::lib::resources::read_resource;
```

应用二进制入口等独立 crate 可通过 crate 名称导入：

```rust
use vattir_lib::lib::resources::read_resource;
```

在此目录新增模块文件后，请在 `mod.rs` 中添加对应的 `pub mod <模块名>;`
声明；然后可从 crate 内任意 Rust 模块通过 `crate::lib::<模块名>` 使用。
