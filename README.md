<div align="center">

<img src="docs/readme/cover-zh.webp#gh-light-mode-only" width="100%" alt="达芬奇剪辑记录">
<img src="docs/readme/cover-zh-dark.webp#gh-dark-mode-only" width="100%" alt="达芬奇剪辑记录">

**在达芬奇时间线上，把有效剪辑变化和工作时长记下来。**

[中文](README.md) · [English](README.en.md)

</div>

这是用于 DaVinci Resolve 的独立流程整合插件，与 Blackmagic Design 官方无关。

## 界面

下面是脱敏后的真实插件界面，不是效果图。

<div align="center">
<img src="docs/assets/software-ui.png" width="420" alt="达芬奇剪辑记录界面">
</div>

## 安装

**仓库和安装包都不包含官方桥接库 `WorkflowIntegration.node`。装完后不能直接使用。**

必须先从达芬奇官方 Workflow Integration 示例把这份桥接库拷进插件目录，插件才能和达芬奇通信。请使用与当前系统相同平台的文件。

**来源：** 打开已安装的 DaVinci Resolve（请使用 [Blackmagic Design 官网](https://www.blackmagicdesign.com/products/davinciresolve) 版本），菜单 `帮助 > 文档 > 开发人员`（Help > Documentation > Developer），进入 `Workflow Integrations/Examples/SamplePlugin/`，复制其中的 `WorkflowIntegration.node`。

**目标路径：**

```text
plugin/com.shortvideo.odometer/WorkflowIntegration.node
```

若已安装到系统插件目录，请拷到与 `manifest.xml`、`main.js` 同一文件夹：

```text
macOS:  /Library/Application Support/Blackmagic Design/DaVinci Resolve/Workflow Integration Plugins/com.shortvideo.odometer/

Windows:  %PROGRAMDATA%\Blackmagic Design\DaVinci Resolve\Support\Workflow Integration Plugins\com.shortvideo.odometer\
```

完整步骤见 [docs/install.zh.md](docs/install.zh.md)。拷好后重新打开达芬奇，在菜单中进入 `工作区 > 流程整合 > 剪辑里程表`。

macOS 与 Windows 安装包会放在 GitHub Release，不进入源码目录。当前 macOS 安装包尚未签名。如果系统拦截，请到「系统设置 > 隐私与安全性」里点「仍然打开」。若提示「已损坏」且没有这个按钮，再去掉该文件的隔离属性后打开。

## 致谢

开源依赖、平台接口与工具致谢见 [docs/CREDITS.md](docs/CREDITS.md)。

## License

MIT. See `LICENSE`.
