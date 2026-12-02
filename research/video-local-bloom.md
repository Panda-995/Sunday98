# Local bloom reference

The supplied 6.2-second, 30 fps video shows cyan light near the pressed letter cluster followed by quick fade. User observed on Sunday98: native option 4 lights a complete row; native option 7 expands through the whole keyboard. Neither matches a fixed local radius.

Static original-driver evidence: CDevG5KB vtable at 0x62827c includes config writer 0x49c5f0 (command 0x04), custom RGB writer 0x49c890 (0x06), palette writer 0x49cd20 (0x0a). GetRealData reads 0x88; a matching verified volatile RGB frame writer and local-radius field were not recovered. Existing safe command allowlist remains unchanged. No unknown writes or firmware modifications were attempted. This documents the current recovered interface, not a claim that the hardware could never support new firmware.
