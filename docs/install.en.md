# Install

This is an independent Workflow Integration plugin for DaVinci Resolve. It is not an official Blackmagic Design product.

**Important: neither this repository nor the installers include `WorkflowIntegration.node`.** That file is Blackmagic’s official Workflow Integration bridge and must not be redistributed as part of this project. Without it, the plugin cannot talk to DaVinci Resolve and will not run after a normal copy.

## 1. Copy the official bridge

1. Open DaVinci Resolve (use the build from Blackmagic Design’s website).
2. Choose `Help > Documentation > Developer`.
3. Open `Workflow Integrations/Examples/SamplePlugin/`.
4. Copy `WorkflowIntegration.node` from that folder. Use the file for your current platform: do not mix the macOS and Windows builds.

Place it next to this project’s plugin files, so the path is:

```text
plugin/com.shortvideo.odometer/WorkflowIntegration.node
```

If you installed from a package, put the file in the installed plugin folder, alongside `manifest.xml` and `main.js`.

### macOS

```text
/Library/Application Support/Blackmagic Design/DaVinci Resolve/Workflow Integration Plugins/com.shortvideo.odometer/
```

### Windows

```text
%PROGRAMDATA%\Blackmagic Design\DaVinci Resolve\Support\Workflow Integration Plugins\com.shortvideo.odometer\
```

Typically:

```text
C:\ProgramData\Blackmagic Design\DaVinci Resolve\Support\Workflow Integration Plugins\com.shortvideo.odometer\
```

## 2. Install the plugin files

Quit DaVinci Resolve completely. Copy the entire `plugin/com.shortvideo.odometer/` folder (including the official node you just added) into the directory above. Reopen Resolve, open a project and a timeline, then choose:

```text
Workspace > Workflow Integration > 剪辑里程表
```

The public English name is DaVinci Edit Record. The plugin window and the Resolve menu both use the name in the manifest:「剪辑里程表」.


## 3. Opening the unsigned macOS disk image

The current macOS disk image is unsigned. After you download it, if the system blocks it, open System Settings > Privacy & Security and click Open Anyway next to the message.

If macOS reports the file as damaged and that button is not available, remove the quarantine attribute in Terminal, then open it again:

```bash
xattr -d com.apple.quarantine "/path/to/达芬奇剪辑记录-macOS-unsigned.dmg"
```

Replace the path with the file you actually downloaded.
