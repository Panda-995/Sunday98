# Sunday98

[简体中文](README.md) · [Download the installer](https://github.com/Panda-995/Sunday98/releases/latest)

[![License](https://img.shields.io/badge/License-AGPL--3.0-blue?style=flat-square)](LICENSE)

Sunday98 is a Windows configuration app for the FOXORA Sunday98 keyboard, made by 熊猫不是猫 (Panda-995). Use it to configure keys, Fn shortcuts, and lighting, test key input, and see how often you use each key.

![Sunday98 key heatmap showing sample data](docs/images/heatmap.png)

## Download and install

1. Download `Sunday98-Setup-v0.7.0-x64.exe` from **Assets** on the [v0.7.0 release page](https://github.com/Panda-995/Sunday98/releases/tag/v0.7.0).
2. Run the installer on 64-bit Windows 10 or Windows 11 and choose an installation folder. If upgrading, quit the running version from the system tray first.
3. Connect the Sunday98 over USB, then open the app to read the current keyboard configuration.

USB was tested on physical hardware. The 2.4 GHz receiver mode still needs hardware verification. If you already have the portable build, keep its folder intact and run `Sunday98.exe`.

## Features

- **Key mapping and shortcuts.** Edit the base and Fn layers with key combinations, single keys, mouse actions, and media controls. Assign Fn plus the arrow keys to track navigation and volume.
- **Lighting Studio.** Choose from 16 lighting modes and preview them in the app. Pick colors with the HSV wheel or enter a HEX value. Select multiple keys to apply color together, use regions such as WASD, or save a lighting preset. Set the badge light above the arrow keys independently to one of seven steady colors or a gradient.
- **Key tester.** A held key lights up red. It stays pale red after release until the test is cleared. The tester shows press counts and simultaneous inputs. The keyboard handles Fn internally and did not report it as a standalone key during testing.
- **Key heatmap.** On the home page, switch between today, this week, this month, and all time to view counts, frequently used keys, and daily trends. Counting continues while the app is in the tray and can be paused anytime.
- **Profiles and appearance.** Save, duplicate, import, and export profiles. Choose from nine themes, check battery status in the tray, and optionally start the app with Windows.

The heatmap starts collecting when enabled and counts the key outputs received by Windows. Automatic key repeats do not add to the count. The app stores only daily counts and lifetime totals locally.

## Data and recovery

| Mode | Data location |
| --- | --- |
| Installed | `%LOCALAPPDATA%\Sunday98\data` |
| Portable | The `data` folder next to the app |
| From source | The project's `.data` folder |

These folders contain profiles, device backups, and heatmap counts. Upgrading or uninstalling the installed build retains user data. The app backs up the relevant device settings before writing, then reads them back to verify the change. Use **Settings → Device** to restore the configuration saved on first connection.

## Run from source

You need Windows x64, Node.js 22, and the Windows .NET Framework 4.x C# compiler.

```powershell
npm ci
npm run build:input
npm start
```

Run `npm test` for unit tests. Run `npm run package` to build a portable folder next to the project directory. Building the installer also requires Inno Setup 6.7 or later.

```powershell
$env:INNO_ISCC = 'C:\Program Files (x86)\Inno Setup 6\ISCC.exe'
npm run installer
```

[Architecture](ARCHITECTURE.md) · [Interface design](DESIGN.md) · [Third-party notices](src/renderer/assets/THIRD-PARTY-NOTICES.txt)

## Author and terms of use

熊猫不是猫 · [Xiaohongshu profile](https://xhslink.cn/o/2pNNTwJOYjg)

Released under [AGPL-3.0](LICENSE): free to use, modify and redistribute, including commercially. Network services built on this project must be released under AGPL-3.0 as well. See the [notice shipped with the installer](installer/personal-use.txt). FOXORA and other brand marks belong to their respective owners.

## License

This project is licensed under [AGPL-3.0](LICENSE).

---

## Support

If this project helps you, your support is greatly appreciated!

<p align="center">
  <img src=".github/赞赏码.png" width="200" alt="Tip QR code">
  <br>
  <sub>Tip QR code</sub>
</p>
