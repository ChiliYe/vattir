# Vattir

## 简介

基于 Tauri 构建的桌面/网页端双端部署的应用框架。

### 名称含义

Vattir(Vite+Animation+typescript+TaurI+Rust)，瑞典语中含义为⌈水⌋，我们希望提供如水一般单纯、包容的开发框架

## 核心特性

### 榫卯抽象

Vattier 通过开发时 ruleset 机制集中定义 API 类型和基础实现，再由不同平台或项目
提供具体实现。

这种方式允许开发者根据自己的技术栈组合不同的实现。

彼此分开却又相互依赖、松散却又健壮，这就是榫卯的特点。

新增或调整框架插口（公共 API、类型、注入上下文、平台 Provider、Tauri command 等）
时，必须同步更新对应模块文档，并说明如何新增模块或接入替代实现。目录与职责索引：

| 内容 | 位置 | 接入说明 |
| --- | --- | --- |
| TypeScript 类型、注入加载与框架 API | `src/lib/` | [src/lib/README.md](src/lib/README.md) |
| 跨功能共享 TypeScript 类型 | `src/lib/types/` | [src/lib/types/README.md](src/lib/types/README.md) |
| i18n 入口与语言文件合并 | `src/lib/i18n/`、`resources/i18n/`、`inject/*/i18n/` | [src/lib/i18n/README.md](src/lib/i18n/README.md) |
| 公开/私有注入 | `inject/public/`、`inject/private/` | [inject/public/README.md](inject/public/README.md)、[inject/private/README.md](inject/private/README.md) |
| Tauri 附加资源 | `resources/` | [resources/README.md](resources/README.md) |
| Rust 类型、功能模块与 Tauri commands | `src-tauri/lib/` | [src-tauri/lib/README.md](src-tauri/lib/README.md) |

已有插口的模块新增方法也应以对应文档为准；若代码接口发生变化，应一并修正示例、
接入步骤和本索引，避免文档与实际实现脱节。

### 生成器动画

我们注意到，动画的本质是随一个个对象的状态变化，按顺序绘制出不同内容

在ts中，有这种可用于存储不变/可变状态且按顺序更新的工具——生成器/迭代器

我们将初始化逻辑放在生成器中，动画逻辑放在迭代器中，通过 `next()` 方法推进的方式来绘制动画

## Animation

### 生成器范式



## 开发相关

### 环境要求

- Node.js 20.19 或更高版本
- Rust，以及 Tauri 在对应平台所需的原生依赖

### 开发

```sh
npm install
npm run tauri dev
```

### 创建和更新项目

使用 Vattir CLI 创建项目时，会先通过 Vite 的 `vanilla-ts` 模板初始化，再加入 Tauri、
注入和资源骨架：

```sh
npx vattir create my-vattir-app
cd my-vattir-app
npm run tauri dev
```

也可以先单独创建 Vite 项目，再安装 CLI 并初始化骨架：

```sh
npm create vite@latest my-vattir-app -- --template vanilla-ts
cd my-vattir-app
npm install -D vattir
npx vattir init
```

新版本发布后，更新 CLI 包并同步框架文件：

```sh
npm install -D vattir@latest
npx vattir update
```

更新会自动替换未修改过的框架文件，并保留本地修改；若确实要强制覆盖，可运行
`npx vattir update --force`。也可在兼容当前版本范围时使用 `npm update vattir`。

### 构建

```sh
npm run tauri build
```

### vattir框架功能

#### 注入模块

- `inject/public/`：可提交到 Git 的公开注入模块。
- `inject/private/`：本地私有注入模块；Git 忽略其中的内容，保留目录说明。

注入模块以 TypeScript 编写，默认导出接收 `InjectionContext` 的函数。应用启动时会
通过 `src/lib/injections/` 中默认导出的异步 `getInjections()` 动态加载，并依次运行
公开和私有模块；同一目录下按路径排序。也可使用 `@inject/public/*` 和
`@inject/private/*` 别名导入模块。详见对应目录及 `src/lib/README.md`。

#### 附加资源

将需要随桌面应用分发的文件放入根目录 `resources/`。Tauri 会把它们打包到应用
附加资源目录。前端可以通过 `read_resource` 命令读取，Rust 侧可使用 Tauri
`BaseDirectory::Resource` 路径解析器。详见 [resources/README.md](resources/README.md)。

#### 国际化（i18n）

主语言文件放在 `resources/i18n/<locale>/<namespace>.ts`，公开或本地补充翻译分别放在
`inject/public/i18n/` 与 `inject/private/i18n/`。统一使用非 React 的
`src/lib/i18n` 默认导入入口，语言模块会动态导入；`t()` 的命名空间、翻译键和插值
参数均提供类型检查。
详细结构、合并优先级和扩展方法见 [i18n 接入文档](src/lib/i18n/README.md)。

#### Rust 库

框架 Rust 库放在 `src-tauri/lib/`，类型集中于 `types/`，功能按目录组织，例如日志在
`log/`、附加资源在 `resources/`。通过 `src-tauri/src/lib.rs` 暴露为 `lib` 模块，
crate 内可使用 `crate::lib::resources::read_resource` 导入。新增模块时，在对应的
`mod.rs` 中添加 `pub mod` 声明。详见
[src-tauri/lib/README.md](src-tauri/lib/README.md)。

#### 日志

跨平台日志 API 和 `IConsole`/`LogProvider` 类型集中在 `src/lib/types/` 与
`src/lib/log/`。应用通过 `openLogFile()` 获取日志实例；默认 Tauri/Web provider 位于
`src/lib/log/providers/`，由框架入口根据运行环境注册。私有注入也可以注册替代实现。
Tauri 日志写入应用数据目录下的 `Logs/`。

### 许可证

本项目采用 MIT 许可证，详见 [LICENSE](LICENSE)。
