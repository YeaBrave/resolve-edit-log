# Acknowledgements / 致谢

Please keep this list when you reuse or redistribute the project.

转载或再分发时请保留本致谢。

## Platform / 平台与接口

| Name | Author / Source | Role | Notes |
| --- | --- | --- | --- |
| [DaVinci Resolve](https://www.blackmagicdesign.com/products/davinciresolve) Workflow Integration | Blackmagic Design | Host application and official Workflow Integration interface | This project is an independent plugin, not an official Blackmagic product. The official bridge file `WorkflowIntegration.node` is **not** shipped in this repository or in the installers. Get it from the official Workflow Integration examples that come with DaVinci Resolve (Help > Documentation > Developer). |
| Electron | OpenJS Foundation and Electron contributors | Runtime used by Resolve Workflow Integration plugins | Provided by the DaVinci Resolve host, not vendored here. |

## Tools / 工具

| Name | Author / Source | Role |
| --- | --- | --- |
| [Claude](https://www.anthropic.com) | Anthropic | Assistance while preparing the public writeup and package |

Claude is a product of Anthropic, PBC. It is credited as a tool used in preparing this public package, not as a shipped software dependency, and not as a copyright holder of this project.

本仓库核心插件代码没有第三方 npm 或 CDN 依赖。The plugin itself has no third-party npm or CDN libraries.
