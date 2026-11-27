# Scoring replay (not a live Resolve recording)

This log was produced by replaying timeline snapshots through the same scoring rules as `plugin/com.shortvideo.odometer` (fingerprint snap of 3 frames, 900ms structure settle, 1600ms playhead settle, 900ms dedup, flow after 30 operations in 5 minutes at 1.2× operation meters, silence after 5 minutes with no activity). It is **not** a screen recording from DaVinci Resolve.

Final: 31 operations, 15.7 operation meters, 367 work seconds, today mileage 21.8167 m, flow=false, silent=false.

Recorded operations:

- t=1768471204000: trim-12-frames-settle +0.5 m, count=1, today=0.5667 m, flow=false
- t=1768471206000: add-clip-settle +0.5 m, count=2, today=1.1 m, flow=false
- t=1768471208000: add-marker-settle +0.5 m, count=3, today=1.6333 m, flow=false
- t=1768471211000: playhead-jump-8s-settle +0.5 m, count=4, today=2.1833 m, flow=false
- t=1768471215000: burst-edit-1 +0.5 m, count=5, today=2.75 m, flow=false
- t=1768471217000: burst-edit-2 +0.5 m, count=6, today=3.2833 m, flow=false
- t=1768471219000: burst-edit-3 +0.5 m, count=7, today=3.8167 m, flow=false
- t=1768471221000: burst-edit-4 +0.5 m, count=8, today=4.35 m, flow=false
- t=1768471223000: burst-edit-5 +0.5 m, count=9, today=4.8833 m, flow=false
- t=1768471225000: burst-edit-6 +0.5 m, count=10, today=5.4167 m, flow=false
- t=1768471227000: burst-edit-7 +0.5 m, count=11, today=5.95 m, flow=false
- t=1768471229000: burst-edit-8 +0.5 m, count=12, today=6.4833 m, flow=false
- t=1768471231000: burst-edit-9 +0.5 m, count=13, today=7.0167 m, flow=false
- t=1768471233000: burst-edit-10 +0.5 m, count=14, today=7.55 m, flow=false
- t=1768471235000: burst-edit-11 +0.5 m, count=15, today=8.0833 m, flow=false
- t=1768471237000: burst-edit-12 +0.5 m, count=16, today=8.6167 m, flow=false
- t=1768471239000: burst-edit-13 +0.5 m, count=17, today=9.15 m, flow=false
- t=1768471241000: burst-edit-14 +0.5 m, count=18, today=9.6833 m, flow=false
- t=1768471243000: burst-edit-15 +0.5 m, count=19, today=10.2167 m, flow=false
- t=1768471245000: burst-edit-16 +0.5 m, count=20, today=10.75 m, flow=false
- t=1768471247000: burst-edit-17 +0.5 m, count=21, today=11.2833 m, flow=false
- t=1768471249000: burst-edit-18 +0.5 m, count=22, today=11.8167 m, flow=false
- t=1768471251000: burst-edit-19 +0.5 m, count=23, today=12.35 m, flow=false
- t=1768471253000: burst-edit-20 +0.5 m, count=24, today=12.8833 m, flow=false
- t=1768471255000: burst-edit-21 +0.5 m, count=25, today=13.4167 m, flow=false
- t=1768471257000: burst-edit-22 +0.5 m, count=26, today=13.95 m, flow=false
- t=1768471259000: burst-edit-23 +0.5 m, count=27, today=14.4833 m, flow=false
- t=1768471261000: burst-edit-24 +0.5 m, count=28, today=15.0167 m, flow=false
- t=1768471263000: burst-edit-25 +0.5 m, count=29, today=15.55 m, flow=false
- t=1768471265000: enter-flow-on-30th-operation +0.6 m, count=30, today=16.1833 m, flow=true
- t=1768471267000: edit-while-in-flow +0.6 m, count=31, today=16.8167 m, flow=true
