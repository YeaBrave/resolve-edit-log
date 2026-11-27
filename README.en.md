<div align="center">

<img src="docs/readme/cover-en.webp#gh-light-mode-only" width="100%" alt="DaVinci Edit Log">
<img src="docs/readme/cover-en-dark.webp#gh-dark-mode-only" width="100%" alt="DaVinci Edit Log">

**Record meaningful edits and working time on a DaVinci Resolve timeline.**

[中文](README.md) · [English](README.en.md)

</div>

An independent Workflow Integration plugin for DaVinci Resolve. It is not an official Blackmagic Design product.

## Interface

<div align="center">
<img src="docs/assets/software-ui.png" width="420" alt="DaVinci Edit Log interface">
</div>

## Demo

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

It watches the current timeline and turns real editing activity and working time into “today’s mileage,” along with weekly mileage, a attendance streak, and a history window. The panel can stay on top, its opacity is adjustable, and it includes a short note on how the counters work.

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
