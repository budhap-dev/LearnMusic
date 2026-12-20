# Release

The app is fully static, and Vercel hosts it. `vercel.json` holds the settings, so there is nothing to set by hand.

The app is live at **https://pickandkeys.vercel.app**. It is the project `pickandkeys` on Vercel, connected to this repository.

## Setting it up again

Only needed if the project on Vercel is ever deleted.

1. Sign in to [vercel.com](https://vercel.com) with GitHub and choose **Add New → Project**.
2. Import `LearnMusic` and name the project `pickandkeys`. Add no environment variables. If `LearnMusic` is not listed, add it on GitHub under **Settings → Applications → Vercel → Configure → Repository access**.
3. Press **Deploy**, then open the address it gives you.

Leave Vercel's Web Analytics and Speed Insights off. The app promises no tracking, and its security policy blocks them.

Vercel's free Hobby plan is for personal, non-commercial use. Check its terms before charging for anything.

## After that

Every merge to `main` goes live by itself. Every pull request gets a preview address of its own, which is a good place to try it on a phone. Previews ask for your Vercel sign-in; the live address does not.

A student who has the app open sees "A new version of Pick & Keys is ready" on the main pages. Lessons and songs are never interrupted. Without pressing the button, they get the new version after closing every tab.

**To undo a release:** open the project on Vercel, choose the last good deployment under **Deployments**, and use **Instant Rollback**.

**A new address loses progress.** Progress and settings belong to the address the app is opened at. Choose a domain before sharing it widely. After a move, a student can use "Save to a file" and "Open a file" in Settings.

## Phone check

Do this on an iPhone and an Android phone before the first release, and after any change to sound or timing.

- [ ] The app opens, and adding it to the home screen gives an icon that opens it full screen.
- [ ] Sound plays after one tap. On an iPhone, also try it with the silent switch on.
- [ ] In *Morning Road*, the highlight moves with the sound. Try it through Bluetooth headphones too.
- [ ] Drums stay in time and sound clear on the phone's speaker.
- [ ] In *Yellow*, open **Set up → Play with the recording** and play the recording on another device. The chart follows the taps, and the app makes no sound.
- [ ] On the Songs page, **Add a song file** lets you choose a ChordPro and an `.mxl` file, and both play.
- [ ] The tuner asks for the microphone, agrees with another tuner on all six strings, and stops when you leave the page.
- [ ] Held sideways, a song fits on the screen, and the screen stays awake while it plays.
- [ ] After visiting Settings, turn on flight mode, close the app and open it again. A lesson and a song still play.
- [ ] Finish a lesson, close the app and open it again. The lesson is still marked as done.
