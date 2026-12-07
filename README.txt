TuneForge for Spotify (Windows) - no install, nothing runs in the background.

BEFORE YOU START: if you downloaded the zip, right-click it > Properties > tick "Unblock" > OK, THEN extract it.

1. "1-Check-only (changes nothing).cmd"
   Builds the patched file in your TEMP folder and compares it with the verified build. Spotify is not touched.
   Spotify can stay open for this step.
2. "2-Apply.cmd"   (only after step 1 says IDENTICAL)
   Quit Spotify first. Replaces Apps\xpui.spa. The unmodified original is saved in %APPDATA%\TuneForge\originals.
3. "3-Restore-original.cmd"   Puts the unmodified file back.
4. "Start Spotify with TuneForge.cmd"   Use this instead of the normal Spotify icon.
   If Spotify updated itself, it re-applies TuneForge before starting. If anything fails, Spotify just starts unmodified.

INSIDE SPOTIFY: press Ctrl+Alt+, or click the TuneForge gear button in the top navigation bar to open settings. For StarryNight, make sure BOTH “StarryNight theme” is enabled under Extensions AND “StarryNight visual theme” is enabled under Snippets, then reload Spotify. Choose a StarryNight colour scheme under Colors. The extension creates the small glowing stars and animated shooting stars; the snippet styles the sky, modern side-player layout and rotating album art. TuneForge toolbar buttons use the current global navigation/player containers, with legacy anchors retained as a fallback.
   Settings are stored inside Spotify and survive TuneForge re-applying after a Spotify update.
Permanent TuneForge copyright and third-party attribution are shown in the bottom of the in-app settings panel. There is no hide/remove toggle; removing TuneForge removes the footer too.

Only Apps\xpui.spa is ever written. Spotify.exe, the DLLs and v8_context_snapshot.bin are only read.
Your own CSS: payload\user.css. StarryNight includes seven colour schemes (Base, Cotton Candy, Forest, Galaxy, Orange, Sky and Sunrise). Extra extensions/snippets: put the file in payload\ext or payload\snippets and add an entry to payload\manifest.js, then run Apply again.
Not affiliated with Spotify or Spicetify.

StarryNight design reference: https://github.com/sansmoraxz/spicetify-themes/tree/master/StarryNight
Original theme credit: Brandon Chen (b-chen00) and contributors. TuneForge uses a compatibility-focused implementation of the visual style; it does not install Spicetify.

StarryNight compatibility note:
Spotify 1.3.6.1921 removed the old Root__top-container, Root__main-view, Root__now-playing-bar and main-nowPlayingBar-* classes. TuneForge now follows the upstream StarryNight layout fix: it finds the root grid through #global-nav-bar, tags the playbar/right-sidebar grid slots, and styles the current data-testid hooks for the circular cover art and controls. A CSS alias layer remains as a compatibility aid for older Spotify selectors.
References: https://github.com/spicetify/spicetify-themes/pull/1315, https://github.com/spicetify/cli/blob/master/css-map.json and https://github.com/sansmoraxz/spicetify-themes/tree/master/StarryNight


BRANDING
The TuneForge settings footer displays only 'TuneForge'. It can be shown or hidden from Extensions > TuneForge footer. The footer renderer is a required TuneForge core component; removing that component causes the TuneForge settings interface to fail closed. This is a tamper deterrent, not cryptographic protection: anyone with local source access can still modify software they control.


Free status line: In TuneForge settings > Extensions, toggle 'Free status line' to show or hide the TF free: play/pause status text. This does not disable Free Enhancements, hotkeys, or player controls.

Spotify versions TuneForge knows: 1.3.11.2657 (confirmed running on a real Spotify) and 1.3.12.2781 (checked offline only: patch builds identically and parses; not yet confirmed running). For any other version, Apply needs -AllowUnvalidated and the launcher passes it.

STORE (settings > Store): a first-party catalog bundled with TuneForge. Nothing is downloaded: Install turns on an item that already ships inside the package, Uninstall turns it off. Items marked Untested have not been confirmed on a real Spotify yet.
Included: Queue Manager (Ctrl+Alt+U), Full Screen Now Playing (Ctrl+Alt+F), A-B Loop (Ctrl+Alt+1/2/0), Sleep Timer (Ctrl+Alt+Z), Copy Track Info (Ctrl+Alt+C), four colour themes, and a snippet that hides the back/forward arrows.
To add your own item: put the file in payload\ext or payload\snippets, add an entry to payload\manifest.js with "optional":true, and run Apply again.

APPS, UI THEMES, UI DESIGNS AND THE INSTALLED PAGE
- Settings > Store now also lists Apps, UI themes (colours plus a layout stylesheet) and UI designs (layout only). All are first-party and bundled; nothing is downloaded.
- Settings > Installed lists everything that is active, grouped, with on/off switches, Open, Apply and Uninstall.
- Apps open as a page over Spotify's main view. Open them from the Apps button in the top bar, or press Ctrl+Alt+A. They do NOT add a sidebar entry or back/forward history; this is TuneForge's own page host, not Spotify's router.
- Included apps: Hotkeys (reference), Session Stats (in memory only, nothing saved or sent), Track Notes (saved only on this computer).
- Everything new is marked Untested until it has been confirmed on a real Spotify. The layout CSS targets Spotify's own page hooks (now-playing-bar, now-playing-widget-v2, main-view-container) and may need adjusting if Spotify changes them.

WRITING YOUR OWN APP
1. Put a file in payload\apps, for example payload\apps\my-app.js, that calls:
     TuneForge.apps.register({ id: 'my-app', mount: function (el, api) { el.textContent = 'Hello'; return { unmount: function () {} }; } });
   api gives you: Spicetify, h(tag, css, text), button(label, fn, primary), close(), storage.get/set(key), every(ms, fn).
2. Add an entry to the "apps" list in payload\manifest.js with "optional":true and "file":"apps/my-app.js" (add "background":true only if it must run before it is opened).
3. Run Apply again, then install it from the Store.
Only files listed in manifest.js are ever loaded.

EXPERIMENTAL AUDIO AD CONTROL
Settings > Store > Extensions > TuneForge Audio Ad Control. Install it, leave it enabled, and reload Spotify. It attempts to redirect Spotify's native ad-server endpoints to an unused local loopback address, but only when the current Spotify build exposes the required Ads Settings service. It is marked Untested until confirmed on a real client.

This is a TuneForge-native implementation informed by the MIT-licensed spotify-no-ads project. It does not install Spicetify, run a remote installer, download code, access account credentials, spoof Premium, mute audio, skip tracks, or change playback quality. It only changes Spotify's in-memory ad endpoint settings. Spotify's internal APIs are undocumented and can change, so it may not block every ad or work on your Spotify version. Check its state with window.TuneForgeNoAds.status() in Spotify's developer console. To stop it, uninstall or disable it in the TuneForge Store and reload Spotify; reloading restores Spotify's normal ad routing. Its disable command stops reapplying the setting but a Spotify reload is required to clear the current session's endpoint override. Modifying Spotify may conflict with Spotify's terms.

COMMUNITY MARKETPLACE (settings > Community)
- Live catalogue discovery reads public GitHub repositories tagged with the Spicetify Marketplace topics. Search works across loaded entries; use Load more to fetch additional repositories. Results are cached in the current Spotify session for 20 minutes.
- Extensions and themes are read from each repository's manifest.json. Snippets come from the public Spicetify Marketplace snippets catalogue. Community Apps are directory listings only: Spicetify Apps are not compatible with TuneForge's app host, so TuneForge does not install or execute them.
- Community Extensions are third-party JavaScript. Install requires a separate confirmation, pins the source URL to a Git commit, and does not auto-update. Enabling, disabling or removing an extension requires reloading Spotify. JavaScript extensions run inside Spotify and are not sandboxed; only install code from authors you trust.
- Community Themes and Snippets are CSS. TuneForge rejects @import and several script-like CSS constructs, but CSS is not a security sandbox and can still request external image resources. Themes include colour schemes and layout CSS.
- Community items are stored locally in Spotify's local storage. The Installed page separates community items from bundled TuneForge items. Removing an extension takes effect after Spotify reloads.
- GitHub rate limits and repository availability can affect catalogue results. The catalogue is community-maintained, not reviewed or endorsed by TuneForge. No automatic background updates are performed.
