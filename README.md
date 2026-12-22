# Sunday98

[下载安装包](https://github.com/Panda-995/Sunday98/releases/latest) · [English](README.en.md) · [![AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue?style=flat-square)](LICENSE)

想把 **Fn + 方向键** 设成切歌、调音量，又不想改掉方向键本身的功能？在 Sunday98 里，改 Fn 层就行。你还可以单独设置方向键上方的铭牌灯，或者打开热力图，看看自己一天到底敲了多少次退格键。

这是熊猫不是猫为 **FOXORA Sunday98** 做的 Windows 本地配置工具。支持 Windows 10 / 11 x64。**建议用 USB 连接**，这个模式已经过实机验证，2.4 GHz 接收器模式尚未完成实测。

![「我的键盘」按键热力图，图中为演示数据](docs/images/heatmap.png)

## 第一次连接

1. 打开 [Releases](https://github.com/Panda-995/Sunday98/releases/latest)，在 **Assets** 下下载文件名以 `Sunday98-Setup-` 开头的 x64 安装程序。以 [v0.7.0](https://github.com/Panda-995/Sunday98/releases/tag/v0.7.0) 为例，对应文件是 `Sunday98-Setup-v0.7.0-x64.exe`。
2. 如果旧版还在后台运行，先从系统托盘退出，再安装新版。已有便携版的用户请保留完整目录，运行其中的 `Sunday98.exe`。
3. 用 USB 接好键盘，启动应用，等它读出当前配置。准备试几套键位或灯效的话，可以先复制一份配置，改完再导出留存。

## 从一组快捷键开始

打开键位编辑，切到 **Fn 层**，把左右方向键分别设为上一曲、下一曲，上下方向键设为提高、降低音量。写入后打开播放器试一下：单按方向键仍是原来的功能，按住 Fn 再按方向键才控制播放。除了媒体功能，也可以分配单键、组合键和鼠标操作。

**按键测试里，单按 Fn 没亮是正常的。** 这把键盘在内部处理 Fn，实测不会单独上报。其他按键按住时显示红色，松开后留下浅红色记录。测试页还能看到按下次数和当前同时按住的键。

### 键区和铭牌灯分开调

灯光工作室提供 16 种模式，支持实时预览。想突出游戏按键，可以直接选 WASD 分区，也可以框选多个键，用色轮或 HEX 色值统一配色，再存成预设。方向键上方的铭牌灯单独设置，支持七种预设颜色常亮或渐变。

### 热力图统计的是哪个键？

「我的键盘」下方可以切换今日、本周、本月和累计，查看每个键的次数、常用键和每日趋势。统计以 **Windows 收到的输出键值** 为准。比如把 A 映射成 B，按下 A 时，系统收到 B，次数就记在 B 上。长按产生的自动重复不会反复计数。

统计从启用时开始，常驻托盘后继续运行，可以随时暂停。本机仅保存分日计数和累计次数。应用还提供托盘电量提示、可选的开机启动和九种界面主题。

## 恢复键盘与迁移数据

想撤销对键盘的修改，进入 **设置 → 设备**，恢复应用首次读取的配置。这里恢复的是第一次连接时的状态，不一定是出厂设置。应用在写入前备份相关配置，写入后回读核对，失败时会尝试回滚。

要换电脑或备份热力图，请先退出应用，再复制对应的数据目录。这里保存了配置、设备备份和按键统计。安装版升级或卸载后，本地数据会保留。

| 运行方式 | 数据目录 |
| --- | --- |
| 安装版 | `%LOCALAPPDATA%\Sunday98\data` |
| 便携版 | `Sunday98.exe` 旁的 `data` 文件夹 |
| 源码运行 | 项目根目录下的 `.data` |

## 从源码运行

准备 Windows x64、Node.js 22 和 Windows .NET Framework 4.x C# 编译器。在项目根目录打开 PowerShell：

```powershell
npm ci
npm run build:input
npm start
```

使用 `npm test` 运行单元测试，使用 `npm run package` 在项目的上一级目录生成便携版。要制作安装包，还需安装 Inno Setup 6.7 或更新版本，并按实际路径指定编译器：

```powershell
$env:INNO_ISCC = 'C:\Program Files (x86)\Inno Setup 6\ISCC.exe'
npm run installer
```

[架构说明](ARCHITECTURE.md) · [界面设计](DESIGN.md) · [第三方素材鸣谢](src/renderer/assets/THIRD-PARTY-NOTICES.txt)

## 作者与许可

作者：[熊猫不是猫](https://xhslink.cn/o/2pNNTwJOYjg)。项目采用 [AGPL-3.0](LICENSE)，允许商用、修改和再分发，请遵守许可证中的版权声明和源码提供要求。另见[安装包内的授权说明](installer/personal-use.txt)。FOXORA 及其他品牌标识归各自权利人所有。

---

## Support | 支持

如果这个项目对你有帮助，欢迎赞赏支持！

<p align="center">
  <img src=".github/赞赏码.png" width="200" alt="赞赏码">
  <br>
  <sub>赞赏码</sub>
</p>
