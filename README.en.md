<div align="center">

<img src="docs/readme/cover-en.webp#gh-light-mode-only" width="100%" alt="DaVinci Edit Log">
<img src="docs/readme/cover-en-dark.webp#gh-dark-mode-only" width="100%" alt="DaVinci Edit Log">

**Record meaningful edits and working time on a DaVinci Resolve timeline.**

[中文](README.md) · [English](README.en.md)

</div>

An independent Workflow Integration plugin for DaVinci Resolve. It is not an official Blackmagic Design product.

## Interface

This is a sanitized shot of the real plugin UI, not a mockup.

<div align="center">
<img src="docs/assets/software-ui.png" width="420" alt="DaVinci Edit Log interface">
</div>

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
