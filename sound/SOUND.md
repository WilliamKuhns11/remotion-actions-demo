# Sound

Two sounds a clip. A soft paper move at the head, one low heavy hit on the anchor
frame, and a hum you only notice when it stops. Nothing else.

There is no sample library here and no third-party audio of any kind. Every sound
is synthesised by `sound/design.py` from sine partials and one band-limited noise
move, then mastered by `sound/master.py`.

**Licence: nothing to clear.** No CC0 pack, no attribution, no stock sting. The
audio and the script are ours, so the sound can ship in a public repo and in
commercial video without a credit line or a licence file.

## Why so little

The first version had a cue on every event in the picture: a tap on the kicker,
roller passes on each headline line, a tick on the brass overprint, perforations,
barcode ticks, reverb. It sounded busy and scratchy to a real ear, which is the
only ear that counts. All of it is gone.

The rule that came out of that: **if a cue needs noise to exist, it does not
exist.** Everything is kept below about 700 Hz, so nothing reads as a tick, a
click or a hiss.

## The three layers

| sound | what it is | where |
| --- | --- | --- |
| paper move | 110-700 Hz band noise, half a second, slow fade in and out, no edge | frame 0 (poster), frame 1 (ticket) |
| the hit | a 78 Hz to 44 Hz pitch drop plus partials at 71, 104, 186, 262 and 331 Hz, low-passed at 620 Hz, 8 ms rise | frame 131 (poster), frame 70 (ticket) |
| bed | 48/96/144 Hz hum, low-passed at 260 Hz, no air and no noise in it | under everything, -33.6 dBFS RMS |

The 262 and 331 Hz partials in the hit are there for one reason: a phone speaker
cannot move 71 Hz, and without them the hit would be silent on a phone.

## Master

| clip | integrated | peak (master / after AAC) | bed |
| --- | --- | --- | --- |
| print-poster | -27.5 LUFS | -5.0 / -1.9 dBFS | -33.6 dBFS RMS |
| print-ticket | -30.3 LUFS | -5.0 / -2.0 dBFS | -33.7 dBFS RMS |

Deliberately quiet, and deliberately not squashed. There are two events in seven
seconds, so chasing an integrated loudness target would only mean crushing the one
sound that matters. -5 dBFS in the master because the AAC encoder overshoots this
material by about 3 dB; that keeps the decoded file clear of full scale.

## Rebuild

    python3 sound/design.py     # synthesises the two cue sheets
    python3 sound/master.py     # one static gain to the peak ceiling
    ffmpeg -i renders/x.mp4 -i sound/poster-master.wav -map 0:v -map 1:a \
           -c:v copy -c:a aac -b:a 192k -movflags +faststart out.mp4

The picture is copied, never re-encoded, so the video stream stays bit-identical
to the silent render.
