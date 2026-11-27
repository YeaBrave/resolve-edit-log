# 安装说明

这是用于 DaVinci Resolve 的独立流程整合插件，与 Blackmagic Design 官方无关。

**重要：仓库和安装包都不包含 `WorkflowIntegration.node`。** 这是达芬奇官方提供的流程整合桥接库，不能当作本项目的源码或附件分发。缺少该文件时，插件无法与 DaVinci Resolve 通信，装完后不能直接使用。

## 1. 从官方示例拷贝桥接库

1. 打开已安装的 DaVinci Resolve（请使用 Blackmagic Design 官网版本）。
2. 菜单：`帮助 > 文档 > 开发人员`（Help > Documentation > Developer）。
3. 进入官方示例目录：`Workflow Integrations/Examples/SamplePlugin/`。
4. 复制其中的 `WorkflowIntegration.node`。必须使用与当前系统相同平台的文件：macOS 不要用 Windows 版，Windows 不要用 macOS 版。

把它放到本仓库的插件目录里，最终路径应为：

```text
plugin/com.shortvideo.odometer/WorkflowIntegration.node
```

如果你是从安装包安装，请把该文件放到插件安装目录中，与 `manifest.xml`、`main.js` 等文件在同一文件夹。

### macOS 安装目录

```text
/Library/Application Support/Blackmagic Design/DaVinci Resolve/Workflow Integration Plugins/com.shortvideo.odometer/
```

### Windows 安装目录

```text
%PROGRAMDATA%\Blackmagic Design\DaVinci Resolve\Support\Workflow Integration Plugins\com.shortvideo.odometer\
```

通常等价于：

```text
C:\ProgramData\Blackmagic Design\DaVinci Resolve\Support\Workflow Integration Plugins\com.shortvideo.odometer\
```

## 2. 安装插件文件

先完全退出 DaVinci Resolve，再把 `plugin/com.shortvideo.odometer/` 整个文件夹（含已拷入的 `WorkflowIntegration.node`）复制到上面的安装目录。然后重新打开 DaVinci Resolve，打开项目和时间线，在菜单中进入：

```text
工作区 > 流程整合 > 剪辑里程表
```

## 3. 在达芬奇中开启外部脚本（如需）

若菜单中看不到流程整合，请确认使用的是官网版 DaVinci Resolve，并检查「工作区 > 流程整合」是否可用。App Store 版或功能受限版本可能没有完整的流程整合环境。


## 4. 打开未签名的 macOS 安装包

当前提供的 macOS 安装包尚未签名。从网上下载后，如果系统拦截，请打开「系统设置 > 隐私与安全性」，在提示附近点「仍然打开」。

若提示「已损坏」且没有「仍然打开」按钮，再在终端去掉该文件的隔离属性后打开，例如：

```bash
xattr -d com.apple.quarantine "/path/to/达芬奇剪辑记录-macOS-unsigned.dmg"
```

把路径换成你下载的实际文件位置。
