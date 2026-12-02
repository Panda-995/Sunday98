# Sunday98 USB independent heart light

Evidence collected 2026-11-19 against connected 258A:010C, firmware 1.02, report 6. Original OEM executable was inspected without altering D:/Sunday 98.

The OEM SideLED serializer at 0x49ebe2–0x49ec0c writes four bytes in the 128-byte configuration block: decimal offsets 18 (mode), 19 (palette index), 20 (brightness), 21 (speed). Read command 0x84 and write command 0x04 are the same recovered configuration operations already used by the application. The OEM SideLED log format is at 0x6279c0. Device family Fw24 uses this path; the other family's 0x32 path is not used here.

Physical observations: mode 1 changes colors, brightness 0 extinguishes the lamp; mode 2 did not produce blue steady; mode 3, color 2, brightness 4 produced blue steady, explicitly confirmed by the user. Initial slot-94 theory was not relied on and that slot was not modified. The lamp uses independent SideLED settings rather than a remappable physical key.

OEM palette mapping: 0 red, 1 green, 2 blue, 3 yellow, 4 magenta, 5 cyan, 6 white, 7 multicolor. UI exposes seven fixed colors for mode 3 and native gradient mode 1. Existing mode 2 is preserved if encountered, without inventing an effect name. Brightness and speed are integers 0–4. No guessed control opcode, firmware flashing, random command scan or arbitrary RGB write is exposed.

The UI hardware test applied blue steady, off and mode 1 through the named application API and verified readback. All four key layers and main lighting matched the pre-test snapshot. Finally all seven original blocks were restored through the verified backup path. Historical per-version test artifacts were removed during the latest-version cleanup. Physical color confirmation is blue only; other native colors and speed values are based on OEM mapping, not separate visual confirmation. Software gradient preview has not been calibrated frame-for-frame against firmware.

OEM disassembly excerpts remain under research/emblem-side-*.asm and g5-full.asm. Original device configuration was restored after each probe. Device backups are retained with the current portable data. Historical per-version probe artifacts are no longer part of the workspace.

2026-11-19 follow-up: mode 2/color 7/speed 0 did not yield seven-color on/off feedback. A second test of mode 2/color 0/speed 1 was described by the user as still gradient. No breathing mode is exposed. Main lighting speed correction was separately physically confirmed by the user; it does not change independent emblem offsets.
