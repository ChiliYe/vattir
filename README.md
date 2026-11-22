# Vattir

## 简介

基于 Tauri 构建的桌面/网页端双端部署的应用框架。

### 名称含义

Vattir(Vite+Animation+typescript+TaurI+Rust)，瑞典语中含义为⌈水⌋，我们希望提供如水一般单纯、包容的开发框架

## 核心特性

### 榫卯抽象

Vattier通过开发时ruleset机制，将api的类型集中到一起，只提供类型，不提供实现

这种方式允许开发者根据自己的技术栈组合不同的实现

彼此分开却又相互依赖、松散却又健壮，这就是榫卯的特点

## 开发相关

### 环境要求

- Node.js 20.19 或更高版本
- Rust，以及 Tauri 在对应平台所需的原生依赖

### 开发

```sh
npm install
npm run tauri dev
```

### 构建

```sh
npm run tauri build
```

### 许可证

本项目采用 MIT 许可证，详见 [LICENSE](LICENSE)。
