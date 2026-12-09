# Sound

There is no sample library in this project and no third-party audio of any kind.
Every cue is synthesised by `sound/design.py` from noise and plain oscillators,
then mastered by `sound/master.py`.

**Licence: nothing to clear.** No CC0 pack, no attribution, no stock sting. The
audio and the script are ours, so the sound can ship in a public repo and in a
commercial video without a credit line or a licence file.

That is a choice, not a shortcut. A CC0 paper rustle is the same rustle every
other short video already uses, and a sample you have to vet is a liability the
moment the repo is public. Synthesising the palette also buys the thing a sample
pack cannot: the cues are placed at exact samples, 1600 samples per frame at
30 fps, so a hit lands on the frame the picture lands on.

## The palette

| sound | what it is |
| --- | --- |
| room tone | mains hum (50/100/150/250 Hz, slowly drifting), filtered air, a distant motor on a 12 Hz tremble |
| paper pull | noise with a falling centre of gravity, a low thud as the sheet lands flat, a second flap |
| ink roller | banded noise with a 9.5 Hz surface texture, dry tack as the roller lifts |
| brass kiss | three short metal modes plus a 1.5 ms transient |
| brayer tap | a click with a small wooden body and no tail |
| stamp hit | a pitched-down sub, a wood resonance, a paper slap, a broadband click |
| steel clank | six inharmonic partials in detuned pairs, so they beat like a struck plate |
| perforation punch | a pin through paper: dry, high, 50 ms |
| rule scrape | gritty band noise with an uneven grain |
| barcode tick | a 20 ms tick, one per bar |

Nothing here is a riser, a whoosh, a swell or a logo sting. There is no music
track and no drum loop. The bed is the room the press is in.

## Where each cue sits

Both clips are 30 fps. Frame numbers are the frame the picture changes on,
measured off the rendered MP4 by frame differencing, and the audio is placed on
that same frame.

### print-poster (7.0 s, 210 frames)

| frame | time | cue |
| --- | --- | --- |
| 0 | 0.000 s | paper pulled onto the table |
| 15 | 0.500 s | kicker strip lands (dry brayer tap) |
| 34 | 1.133 s | headline line 1 ink pass (roller) |
| 45 | 1.500 s | brass overprint line 1 |
| 48 | 1.600 s | headline line 2 ink pass (roller) |
| 106 | 3.533 s | subline sheet slide |
| 131 | 4.367 s | THE STAMP - heavy hit |
| 151 | 5.033 s | brand word lands (tap) |

### print-ticket (9.0 s, 270 frames)

| frame | time | cue |
| --- | --- | --- |
| 1 | 0.033 s | card fed in and dropped |
| 27 | 0.900 s | header lands (tap) |
| 50 | 1.667 s | perforation punch 1 |
| 70 | 2.333 s | THE NUMERAL - steel on steel |
| 97 | 3.233 s | brass overprint on the numeral |
| 105 | 3.500 s | perforation punch 2 |
| 119 | 3.967 s | label lands (tap) |
| 141 | 4.700 s | subline sheet slide |
| 160 | 5.333 s | perforation punch 3 |
| 168 | 5.600 s | the rule is drawn |
| 184 | 6.133 s | barcode bar 1 prints |
| 185 | 6.167 s | barcode bar 2 prints |
| 186 | 6.200 s | barcode bar 3 prints |
| 188 | 6.267 s | barcode bar 4 prints |
| 189 | 6.300 s | barcode bar 5 prints |
| 190 | 6.333 s | barcode bar 6 prints |
| 192 | 6.400 s | barcode bar 7 prints |
| 193 | 6.433 s | barcode bar 8 prints |
| 194 | 6.467 s | barcode bar 9 prints |
| 196 | 6.533 s | barcode bar 10 prints |
| 197 | 6.567 s | barcode bar 11 prints |
| 198 | 6.600 s | barcode bar 12 prints |
| 200 | 6.667 s | barcode bar 13 prints |
| 201 | 6.700 s | barcode bar 14 prints |
| 202 | 6.733 s | barcode bar 15 prints |
| 204 | 6.800 s | barcode bar 16 prints |
| 205 | 6.833 s | barcode bar 17 prints |
| 207 | 6.900 s | barcode bar 18 prints |
| 208 | 6.933 s | barcode bar 19 prints |
| 209 | 6.967 s | barcode bar 20 prints |
| 211 | 7.033 s | barcode bar 21 prints |
| 212 | 7.067 s | barcode bar 22 prints |
| 213 | 7.100 s | barcode bar 23 prints |
| 215 | 7.167 s | perforation punch 4 |
| 215 | 7.167 s | barcode bar 24 prints |
| 250 | 8.333 s | sheet settles |

The anchor of each clip is the loudest moment in it: the stamp at frame 131 of
the poster, the steel clank at frame 70 of the ticket. Both sit about 17 dB above
the room tone, which is the whole point of the bed being there.

## Master

| clip | integrated | true peak | room tone |
| --- | --- | --- | --- |
| print-poster | -19.0 LUFS | -1.4 dBTP | -21 dBFS RMS |
| print-ticket | -19.7 LUFS | -1.1 dBTP | -21 dBFS RMS |

Deliberately not squashed to -14 LUFS: on a seven second clip with one heavy hit,
chasing that number only flattens the hit. The platform will normalise it.

## Rebuild

    python3 sound/design.py     # synthesises the two cue sheets
    python3 sound/master.py     # pins the room tone, limits the peaks
    ffmpeg -i renders/x.mp4 -i sound/poster-master.wav -map 0:v -map 1:a \
           -c:v copy -c:a aac -b:a 192k -movflags +faststart out.mp4

The picture is copied, never re-encoded, so the video stream is bit-identical to
the silent render.
