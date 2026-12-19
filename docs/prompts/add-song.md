# Prompt: add a song

For use once PR 7 has added the song format. Replace the title and artist, then paste everything below the line into your AI assistant.

---

Add **[song title] by [artist]** to the songs library.

Read `AGENTS.md` and `docs/SONG_CONTENT.md` first, then:

1. Tell me whether it should be a `full-score` or a `chord-chart`, and why. If you are not certain it is public domain, use `chord-chart`.
2. Create a `content/…` branch from an up-to-date `main`.
3. Add the JSON file with key, time signature, tempo, sections, chords, capo and an easy piano key. Write your own strumming and left-hand pattern to suit the song.
4. Do not include lyrics, melody, riffs, solos or tab from a copyrighted song, and do not copy from tab or chord sites.
5. Keep `status` as `draft`. List everything you are not certain of in `toVerify`.
6. Tell me which stage it unlocks at for each instrument, and which chords or techniques are not taught yet.
7. Run the checks and open a pull request. In it, list what I should check against the recording.
