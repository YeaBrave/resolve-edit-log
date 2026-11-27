<div align="center">

<img src="docs/promo/01_主视觉_量化你的创意时间.webp" width="100%" alt="DaVinci Edit Record: measure the time you actually spend creating">

**Measure the time you actually spend creating. Only real editing counts. Flow adds a bonus. Idle time goes quiet.**

[中文](README.md) · [English](README.en.md)

</div>

DaVinci Edit Record is an independent plugin for DaVinci Resolve. It watches your timeline and turns real edits and working time into “today’s mileage.” Tiny jitters and idle time do not count; once you enter flow, operation mileage gets a bonus. It is not an official Blackmagic Design product.

<div align="center">
<img src="docs/promo/08_功能_只算真干活.webp" width="32%" alt="Only real work counts">
<img src="docs/promo/09_功能_心流增益.webp" width="32%" alt="Flow bonus">
<img src="docs/promo/12_功能_挂机静默.webp" width="32%" alt="Idle silence">
</div>

## Interface

<div align="center">
<img src="docs/assets/software-ui.png" width="420" alt="DaVinci Edit Record interface">
</div>

## The timeline in the middle

The decorative timeline in the center of the panel loops on its own. Click or drag the playhead, or nudge it with the arrow keys, and a line from the copy bank pops up. Those lines belong to specific rules. Open the [demo page](docs/assets/preview.html) to try it. The page reuses the plugin’s real styles, copy bank, and playhead rules. It is not a live DaVinci Resolve recording.

### Playhead click: shuffled copy bank

A click, a drag, or an arrow-key nudge shuffles the product’s word bank and shows one line. The lines are reminders to rest, notes about revision requests, deadline pressure, project backups, and encouragement.

### Entering and leaving flow

When flow starts, the line under the mileage reads: 「外面的一切都停了，只剩你和播放头。这就是心流。」

When flow ends, it reads: 「从高速上下来了。喝口水，刚才那段值得回看。」

### Mileage milestones

The first time today’s mileage reaches each of these marks, a fixed line appears:

- 100 m：不炸工程不闪退，今天一路丝滑。短片靠灵气，长片靠功底。
- 200 m：眼睛和腰背都在默默扛着。停几秒，转转脖子。
- 300 m：思路打开了，手感越来越顺。稳住，后面更省心。
- 400 m：别拿外行的时间标准，卡你后期的专业流程。
- 500 m：耐心从来不会白费，这段铺得扎实。
- 700 m：门槛越低的软件越挤满剪辑大神，而你在逐帧精修。
- 1000 m：时间线越拉越长，心态依旧不慌。这段掐得干净利落。
- 1200 m：不用焦虑进度。安心打磨每一段画面，成品对得起你。
- 1500 m：甲方模糊的需求别往心里去。坚持自己的节奏。
- 1800 m：理顺镜头、捋好节奏，后面事半功倍。
- 2000 m：评价靠情绪，需求靠留白。你用专业帮它填满了。
- 2500 m：你在逐帧精修，别人在模板里拖两下交片。
- 3000 m：坚持自己的标准。修好这条路，它会通向你想要的作品。
- 3500 m：肩膀酸了，手腕也僵了。歇几分钟，时间线不会跑。
- 4000 m：相当于在时间线上修了一条双向四车道。今天的手艺，对得起每一帧画面。
- 4500 m：给自己一个交代，比给甲方一个交代更重要。
- 5000 m：相当于在时间线上铺完了一整条长安街。站起来走走，让眼睛和腰歇一歇。你今天太拼了。
- 8000 m：手比脑快，刀比眼准。但该喝水了，真的。
- 10000 m：今天的手艺和耐心，够横跨一座桥。够了，歇吧。
- 15000 m：身体要紧，别硬扛。明天的时间线还需要你。
- 20000 m：去考建造师证吧。今天到此为止，明天再战。

### Easter eggs

- Late night: today’s mileage has reached 1000 m, and the clock is between 22:00 and 05:00: 「凌晨的时间线特别顺。渲染队列排满，世界只剩你和播放头。」
- Weekend: there is mileage today, and it is Saturday or Sunday: 「休息日还在铺路。素材没出错的话，今天不该是你值班。」
- Final cut: the project or timeline name contains 「最终版」, 「定稿」, or 「打死不改」: 「最终版v17真不改了。懂的都懂。」
- Crash reopen: the plugin is opened again after an unexpected quit: 「自动保存还在吧？不崩一次的项目是不完整的。」
- Long session: today’s working time has reached three hours: 「三小时没保存了。达芬奇不会每次都原谅你。Ctrl+S，就现在。」

## Scoring-rule demo

These four animations replay constructed timeline snapshots through the plugin’s real scoring rules. They show valid edits, today’s mileage, the flow bonus, and idle pause. This is not a live DaVinci Resolve recording. SVG animation often does not run on the GitHub repository page; open the [demo page](docs/assets/preview.html) to play the loops. The replay log is in [docs/demo/scoring-run-summary.json](docs/demo/scoring-run-summary.json).

<table>
<tr>
<td width="50%" align="center">
<a href="docs/assets/valid-edit.svg"><img src="docs/assets/valid-edit.svg" width="100%" alt="Valid edits"></a><br>
<b>Valid edits</b><br>
<sub>A 1-frame tweak is ignored; a 12-frame trim, adding a clip or marker, and an 8-second jump each score 0.5 m after settle</sub>
</td>
<td width="50%" align="center">
<a href="docs/assets/mileage.svg"><img src="docs/assets/mileage.svg" width="100%" alt="Today’s mileage"></a><br>
<b>Today’s mileage</b><br>
<sub>15.7 m from operations plus 367 working seconds, 21.8167 m in this replay</sub>
</td>
</tr>
<tr>
<td width="50%" align="center">
<a href="docs/assets/flow.svg"><img src="docs/assets/flow.svg" width="100%" alt="Flow bonus"></a><br>
<b>Flow bonus</b><br>
<sub>The 30th valid operation enters flow; later operations score 0.6 m. Working minutes are not multiplied</sub>
</td>
<td width="50%" align="center">
<a href="docs/assets/idle-pause.svg"><img src="docs/assets/idle-pause.svg" width="100%" alt="Idle pause"></a><br>
<b>Idle pause</b><br>
<sub>After 5 minutes idle, working time pauses at 365 s, then continues after a 1-second playhead move</sub>
</td>
</tr>
</table>

## What it does

It watches the current timeline and turns real editing activity and working time into “today’s mileage,” along with weekly mileage, an attendance streak, and a history window. The panel can stay on top, its opacity is adjustable, and it includes a short note on how the counters work.

A valid edit is not a raw click count. Once a second, the plugin compares a fingerprint of every clip on every track. That fingerprint includes the track, in and out points, media identity, and clip name; shifts of 3 frames or less are rounded away. Changes to the fingerprint, clip count, or markers, and playhead jumps of more than 3 seconds, are settled once after the timeline is stable, so dragging a clip or the playhead does not keep adding score mid-drag.

## Highlights

- Valid edits are detected from a full-track clip fingerprint, not just the number of clips
- Scoring waits until you finish a drag, then counts once
- Working time pauses after 5 minutes with no valid edit, playhead, clip-count, or marker-count change
- In a flow state, the operation part of mileage is multiplied by 1.2
- Distance spent exploring the panel is counted separately and is not added to the main mileage

## How the numbers work

Today’s mileage is:

**today’s mileage = valid operation mileage + valid working minutes × 1 meter**

Each valid operation is 0.5 meters. After 30 valid operations in 5 minutes, flow starts and that term is 0.6 meters (0.5 × 1.2). Working minutes stay at 1 meter per minute and are not multiplied. Panel exploration uses `100 pixels = 1 meter` and stays off the main mileage.

## Install

**This repository and the installers do not include the official bridge file `WorkflowIntegration.node`. The plugin cannot be used immediately after install.**

You must copy that file from DaVinci Resolve’s official Workflow Integration examples into the plugin folder before it can talk to Resolve. Use the file that matches your operating system.

**Source:** In an installed copy of DaVinci Resolve (the [official Blackmagic Design build](https://www.blackmagicdesign.com/products/davinciresolve)), open `Help > Documentation > Developer`, go to `Workflow Integrations/Examples/SamplePlugin/`, and copy `WorkflowIntegration.node`.

**Destination:**

```text
plugin/com.shortvideo.odometer/WorkflowIntegration.node
```

If the plugin is already installed, put the file in the same folder as `manifest.xml` and `main.js`:

```text
macOS:  /Library/Application Support/Blackmagic Design/DaVinci Resolve/Workflow Integration Plugins/com.shortvideo.odometer/

Windows:  %PROGRAMDATA%\Blackmagic Design\DaVinci Resolve\Support\Workflow Integration Plugins\com.shortvideo.odometer\
```

Full steps: [docs/install.en.md](docs/install.en.md). Then reopen Resolve and open `Workspace > Workflow Integration > 剪辑里程表`.

macOS and Windows installers will be published on the GitHub Release, not in the source tree. The current macOS disk image is unsigned. If the system blocks it, open System Settings > Privacy & Security and click Open Anyway. If it reports the file as damaged and that button is not available, remove the quarantine attribute and open it again.

## Credits

See [docs/CREDITS.md](docs/CREDITS.md).

## License

MIT. See `LICENSE`.
