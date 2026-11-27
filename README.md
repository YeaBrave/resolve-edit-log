<div align="center">

<img src="docs/promo/01_主视觉_量化你的创意时间.webp" width="100%" alt="达芬奇剪辑记录：量化你的创意时间">

**量化你的创意时间。只算真干活，心流加力，挂机静默。**

[中文](README.md) · [English](README.en.md)

</div>

达芬奇剪辑记录（DaVinci Edit Record）是给 DaVinci Resolve 用的独立插件。它看着你的时间线，把真正发生过的剪辑和工作时长记成「今日里程」。细微抖动和挂机不算；进入心流时，操作里程会加力。它不是 Blackmagic Design 的官方产品。

<div align="center">
<img src="docs/promo/08_功能_只算真干活.webp" width="32%" alt="只算真干活">
<img src="docs/promo/09_功能_心流增益.webp" width="32%" alt="心流增益">
<img src="docs/promo/12_功能_挂机静默.webp" width="32%" alt="挂机静默">
</div>

## 界面

<div align="center">
<img src="docs/assets/software-ui.png" width="420" alt="达芬奇剪辑记录界面">
</div>

## 中间这条时间线

产品中间的预览时间线会自己循环走动。点击或拖动播放头，也可以用方向键微调，会从词库里打乱后弹出一句旁白。这些句子都有所属规则，不是随手写的。打开 [演示页](docs/assets/preview.html) 可以点按体验。演示页复用了插件的真实样式、词库和播放头规则，不是达芬奇现场录屏。

### 播放头点按：词库旁白

点击、拖动中间的预览时间线，或用方向键移动播放头时，会打乱词库后弹出一句。内容是休息提醒、改需求、赶工、工程备份和打气这类旁白。

### 心流进出

进入心流时，里程下方会写：「外面的一切都停了，只剩你和播放头。这就是心流。」

离开心流时会写：「从高速上下来了。喝口水，刚才那段值得回看。」

### 里程节点

今日里程第一次到达这些整数时，会弹出对应的固定文案：

- 100 米：不炸工程不闪退，今天一路丝滑。短片靠灵气，长片靠功底。
- 200 米：眼睛和腰背都在默默扛着。停几秒，转转脖子。
- 300 米：思路打开了，手感越来越顺。稳住，后面更省心。
- 400 米：别拿外行的时间标准，卡你后期的专业流程。
- 500 米：耐心从来不会白费，这段铺得扎实。
- 700 米：门槛越低的软件越挤满剪辑大神，而你在逐帧精修。
- 1000 米：时间线越拉越长，心态依旧不慌。这段掐得干净利落。
- 1200 米：不用焦虑进度。安心打磨每一段画面，成品对得起你。
- 1500 米：甲方模糊的需求别往心里去。坚持自己的节奏。
- 1800 米：理顺镜头、捋好节奏，后面事半功倍。
- 2000 米：评价靠情绪，需求靠留白。你用专业帮它填满了。
- 2500 米：你在逐帧精修，别人在模板里拖两下交片。
- 3000 米：坚持自己的标准。修好这条路，它会通向你想要的作品。
- 3500 米：肩膀酸了，手腕也僵了。歇几分钟，时间线不会跑。
- 4000 米：相当于在时间线上修了一条双向四车道。今天的手艺，对得起每一帧画面。
- 4500 米：给自己一个交代，比给甲方一个交代更重要。
- 5000 米：相当于在时间线上铺完了一整条长安街。站起来走走，让眼睛和腰歇一歇。你今天太拼了。
- 8000 米：手比脑快，刀比眼准。但该喝水了，真的。
- 10000 米：今天的手艺和耐心，够横跨一座桥。够了，歇吧。
- 15000 米：身体要紧，别硬扛。明天的时间线还需要你。
- 20000 米：去考建造师证吧。今天到此为止，明天再战。

### 彩蛋

- 凌晨：今日里程达到 1000 米，并且当前时间在 22:00 到 05:00 之间，会写：「凌晨的时间线特别顺。渲染队列排满，世界只剩你和播放头。」
- 周末：当天已有里程，并且是周六或周日，会写：「休息日还在铺路。素材没出错的话，今天不该是你值班。」
- 最终版：工程名或时间线名里出现「最终版」「定稿」或「打死不改」，会写：「最终版v17真不改了。懂的都懂。」
- 崩溃重开：异常退出后重新打开，会写：「自动保存还在吧？不崩一次的项目是不完整的。」
- 久未保存：今日工作时长满三小时，会写：「三小时没保存了。达芬奇不会每次都原谅你。Ctrl+S，就现在。」

## 计数规则演示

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
