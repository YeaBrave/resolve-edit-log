<div align="center">

<img src="docs/readme/cover-zh.webp#gh-light-mode-only" width="100%" alt="达芬奇剪辑记录">
<img src="docs/readme/cover-zh-dark.webp#gh-dark-mode-only" width="100%" alt="达芬奇剪辑记录">

**在达芬奇时间线上，把有效剪辑变化和工作时长记下来。**

[中文](README.md) · [English](README.en.md)

</div>

这是用于 DaVinci Resolve 的独立流程整合插件，与 Blackmagic Design 官方无关。

## 界面

<div align="center">
<img src="docs/assets/software-ui.png" width="420" alt="达芬奇剪辑记录界面">
</div>

## 演示

下面四张按插件真实计数规则回放时间线快照，用来说明有效操作、今日里程、心流加力和空闲暂停。这不是达芬奇现场录屏。GitHub 仓库页上动画往往不会动，可打开 [演示页](docs/assets/preview.html) 循环播放。回放记录见 [docs/demo/scoring-run-summary.json](docs/demo/scoring-run-summary.json)。

<table>
<tr>
<td width="50%" align="center">
<a href="docs/assets/valid-edit.svg"><img src="docs/assets/valid-edit.svg" width="100%" alt="有效操作"></a><br>
<b>有效操作</b><br>
<sub>1 帧微调不计分；12 帧修剪、加片段、加标记和 8 秒跳转，稳定后各记 0.5 米</sub>
</td>
<td width="50%" align="center">
<a href="docs/assets/mileage.svg"><img src="docs/assets/mileage.svg" width="100%" alt="今日里程"></a><br>
<b>今日里程</b><br>
<sub>15.7 米操作里程 + 367 秒工作时长，本次结果 21.8167 米</sub>
</td>
</tr>
<tr>
<td width="50%" align="center">
<a href="docs/assets/flow.svg"><img src="docs/assets/flow.svg" width="100%" alt="心流加力"></a><br>
<b>心流加力</b><br>
<sub>第 30 次进入心流，之后操作按 0.6 米计；工作分钟不乘 1.2</sub>
</td>
<td width="50%" align="center">
<a href="docs/assets/idle-pause.svg"><img src="docs/assets/idle-pause.svg" width="100%" alt="空闲暂停"></a><br>
<b>空闲暂停</b><br>
<sub>5 分钟无活动后工作时长停在 365 秒，播放头移动 1 秒后继续</sub>
</td>
</tr>
</table>

## 功能

它盯着当前时间线，把真正发生过的剪辑变化和工作时长记成「今日里程」，并保留本周里程、连续出勤和历史记录。窗口可置顶，透明度可调，面板里也可以打开算法说明。

有效操作不是靠手点次数，而是每秒查看一次时间线，比较全轨道片段指纹。指纹包含轨道、入出点、素材身份和片段名称，3 帧以内的微小偏移会被舍入忽略。指纹、片段数量、标记的变化，以及播放头超过 3 秒的跳转，都会等到时间线稳定后再结算一次，避免拖着片段或播放头不松手时被中间过程连续加分。

## 亮点

- 用全轨道片段指纹判断有效剪辑，而不是只数片段个数
- 拖动未松手时不刷分，稳定后再记一次
- 5 分钟没有任何有效编辑、播放头、片段数或标记数变化时，工作时长暂停累计
- 心流状态下，操作部分里程按 1.2 倍计算
- 在面板上移动产生的探索距离单独统计，不计入主里程

## 算法

今日里程按下面的方式计算：

**今日里程 = 有效操作里程 + 有效工作分钟数 × 1 米**

每次有效操作计 0.5 米。5 分钟内满 30 次后进入心流，这项按 1.2 倍计为 0.6 米；工作分钟仍按每分钟 1 米，不乘 1.2。面板探索距离按 `100 像素 = 1 米` 单独累计，不进入今日里程。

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
