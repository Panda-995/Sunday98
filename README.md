# Sunday98

[English](README.en.md) · [下载安装包](https://github.com/Panda-995/Sunday98/releases/latest)

[![License](https://img.shields.io/badge/License-AGPL--3.0-blue?style=flat-square)](LICENSE)

Sunday98 是由熊猫不是猫制作的 Windows 键盘配置工具，适用于 FOXORA Sunday98。可以用它设置键位、Fn 快捷键和灯光，测试按键，并查看日常按键次数。

![Sunday98 首页按键热力图，使用演示数据](docs/images/heatmap.png)

## 下载与安装

1. 在 [v0.7.0 Release](https://github.com/Panda-995/Sunday98/releases/tag/v0.7.0) 的 **Assets** 中下载 `Sunday98-Setup-v0.7.0-x64.exe`。
2. 使用 Windows 10 或 Windows 11 的 64 位系统，运行安装程序并选择安装位置。升级前请从托盘退出正在运行的旧版。
3. 通过 USB 连接 Sunday98，再打开应用读取当前键盘配置。

应用已通过 USB 实机验证。2.4 GHz 接收器模式尚未完成实机验证。已有便携版可保留完整目录，直接运行 `Sunday98.exe`。

## 功能

- **按键映射与快捷键**：编辑基础层与 Fn 层，支持组合键、单键、鼠标和媒体功能。可以为 Fn 加方向键设置切歌与音量控制。
- **灯光工作室**：16 项可选灯光模式，支持实时预览、色轮与 HEX 选色。可框选多个键位批量配色、使用 WASD 等分区，或把灯光保存成预设。方向键上方的铭牌灯可独立设置七色常亮或渐变。
- **按键测试**：按住时亮红，松开后保留浅红记录。测试页显示按下次数和同时按下的键；Fn 由键盘内部处理，实测未单独上报。
- **按键热力图**：在「我的键盘」下方切换今日、本周、本月和累计，查看各键次数、常用键和每日趋势。常驻托盘时继续统计，可随时暂停。
- **配置与外观**：保存、复制、导入和导出配置，提供九种外观主题、托盘电量提示、后台常驻与可选开机启动。

统计从启用后开始，以系统收到的输出键值计数。长按自动重复不会增加次数。本机只保留分日计数和累计次数。

## 数据与恢复

| 运行方式 | 数据位置 |
| --- | --- |
| 安装版 | `%LOCALAPPDATA%\Sunday98\data` |
| 便携版 | 应用旁的 `data` 文件夹 |
| 源码运行 | 项目里的 `.data` 文件夹 |

配置、设备备份与热力图统计保存在上述目录。安装版升级和卸载会保留这些数据。应用写入设备前会备份相关配置，写入后回读核对。可在「设置 → 设备」恢复首次读取的配置。

## 从源码运行

需要 Windows x64、Node.js 22，以及 Windows .NET Framework 4.x C# 编译器。

```powershell
npm ci
npm run build:input
npm start
```

运行 `npm test` 执行单元测试。运行 `npm run package` 会在项目的上一级目录生成便携版。构建安装包还需要 Inno Setup 6.7 或更新版本。

```powershell
$env:INNO_ISCC = 'C:\Program Files (x86)\Inno Setup 6\ISCC.exe'
npm run installer
```

[架构说明](ARCHITECTURE.md) · [界面设计说明](DESIGN.md) · [第三方素材鸣谢](src/renderer/assets/THIRD-PARTY-NOTICES.txt)

## 作者与使用条款

熊猫不是猫 · [小红书主页](https://xhslink.cn/o/2pNNTwJOYjg)

本项目以 [AGPL-3.0](LICENSE) 开源，可自由使用、修改和再分发，包括商用；基于本项目对外提供网络服务时，需同样以 AGPL-3.0 开源。安装包内附的说明见[授权说明](installer/personal-use.txt)。FOXORA 和其他品牌标识归各自权利人所有。

## 许可证

本项目采用 [AGPL-3.0](LICENSE) 开源协议。
