# sunbird-plugins

Discord's new native app (**Phoenix**) with [Sunbird](https://github.com/sunbird-tools/sunbird) mods,
plus **21 extra plugins** ported from Vencord, Equicord, IllegalCord and Valenced that have no Sunbird
version yet.

### 👉 [Install page: zerobun0.github.io/sunbird-plugins](https://zerobun0.github.io/sunbird-plugins/)

## Install

| You have | Do this |
|---|---|
| 📱 **Android phone** | [**Download the APK**](https://github.com/zerobun0/sunbird-plugins/releases/download/android-v2/discord-phoenix-sunbird-arm64.apk) (274 MB) on your phone, open it, allow "install unknown apps" if asked, open **Discord Phoenix** and log in. |
| 💻 **Windows 10/11** | [**Download install.bat**](https://zerobun0.github.io/sunbird-plugins/install.bat) and double-click it. Then open Discord with the **Sunbird** shortcut. |
| 🧩 **Sunbird already** | **Settings → Sunbird → Repositories**, add `zerobun0/sunbird-plugins`, install the plugins you want. They auto-update. |

Your normal Discord is never replaced: Discord Phoenix installs as a separate app on both Windows and Android.

<details>
<summary>More detail: what each installer does</summary>

**Android APK** ([release page](https://github.com/zerobun0/sunbird-plugins/releases/tag/android-v2)):
Discord 359.1 Alpha patched with sunbird.tools' own patcher, package `com.discord.phoenix`, arm64,
Android 9+. Comes with Sunbird's catalog plugins and all 21 from this repo. SHA-256
`6cc11d83c567b966d14b94aab6404cf69ea76e9dcc729677f60c954ec6b050ac`. Plugins in the APK don't
auto-update: Sunbird's phone settings have no Repositories page yet, so update with **Settings →
Sunbird → Install plugin** and a file link from the
[latest release](https://github.com/zerobun0/sunbird-plugins/releases/latest), or with the Remote
debug shell on: `adb forward tcp:4242 tcp:4242` and
`curl -X PUT --data-binary @silent-edit.js http://127.0.0.1:4242/plugins/silent-edit`.

**Windows installer** (same as `irm https://zerobun0.github.io/sunbird-plugins/install.ps1 | iex` in
PowerShell): installs Discord Phoenix (from Discord's own server when PowerShell 7 is present,
otherwise the installer Sunbird's site links to; SHA-256 checked either way), installs Sunbird from its
GitHub release, and adds this repo with all its plugins. If SmartScreen warns, click **More info →
Run anyway**.

**Repository:** Sunbird checks the latest release of this repo for updates and verifies every file
against the SHA-256 in `external.json`.
</details>

## Plugins

| Plugin | What it does | Port of |
|---|---|---|
| `silent-edit` | `/silentedit new text` reposts your last message with new text and deletes the original: no "(edited)" tag | IllegalCord SilentEdit |
| `silent-delete` | "Silent delete" in your messages' menu, `/silentpurge N`: throwaway message first so loggers miss it | IllegalCord SilentDelete |
| `detect-block` | Profile shows "This person has blocked you"; "Check if blocked" in the user menu (desktop) | IllegalCord DetectBlock |
| `screenshare-alert` | Notification when someone in your voice channel starts a stream or camera | IllegalCord ScreenShareAlert |
| `voice-server-info` | `/voiceserver`: voice server and region of your call | IllegalCord VoiceServerInfo |
| `whos-watching` | `/watching`, plus alerts when viewers join/leave your stream | Equicord WhosWatching |
| `last-active` | Someone's last message in this server/DM: user menu (desktop) or `/lastactive @user` | Equicord LastActive |
| `export-messages` | `/export N`: last N messages as copyable text | Equicord ExportMessages |
| `who-reacted` | "Who reacted" in the message menu | Vencord WhoReacted |
| `show-connections` | Connected accounts (Steam, Spotify…) on profiles | Vencord ShowConnections |
| `file-download` | "Download attachments" / "Download voice message" in the message menu | Vencord DirectFileDownload, VoiceDownload |
| `split-large-messages` | Long messages are sent in parts instead of refused | Equicord SplitLargeMessages |
| `scheduled-messages` | `/schedule 1h30m text`, `/scheduled`, `/unschedule N` | Equicord ScheduledMessages |
| `sed-edit` | Send `s/old/new/` to edit your last message | Vencord/Equicord SedEnhanced |
| `google-that` | `/google`, `/ddg`, `/lmgtfy` | Equicord GoogleThat |
| `copy-tools` | Copy author ID / bio from the message menu; Copy user ID / bio on people (desktop) | Valenced Fast Copy User ID, Copy Bios |
| `quoter` | "Quote" copies a message as a `>` quote with its author | Valenced Quoter |
| `local-edit-delete` | "Delete locally" / "Edit locally": changes only what you see | Valenced Local Edit Delete |
| `message-reminders` | "Remind me" in the message menu (30 min → tomorrow), `/reminders` | Valenced Message Reminders |
| `hypesquad-switcher` | `/hypesquad bravery\|brilliance\|balance\|leave` | Valenced HypeSquad Switcher |
| `timezones` | `/tz set @user +1`; their local time on their profile | Valenced Timezones |

`voice-server-info`, `whos-watching` and `screenshare-alert` listen for gateway events that a given
Phoenix build may not pass to plugins. When an event is missing they log it and stay idle.

## Already in Sunbird's own catalog

Use the catalog version (Settings → Sunbird): BiggerStreamPreview, CallTimer, DisableCallIdle,
FakeNitro (also unlocks stream quality), MessageLogger, NoTrack (`no-telemetry`), RelationshipNotifier,
ReviewDB, Translate, SpotifyCrack (`spotify-tweaks`), Questify, ClearURLs, AnonymiseFileNames,
PermissionsViewer, GlobalBadges, SilentMessageToggle, ShowTimeoutDuration, typing and voice indicators.
Experiments: **Settings → Sunbird → Staff Unlock**. ServerInfo and FakeDeafen:
[mikhailfur/phoenix-plugins](https://github.com/mikhailfur/phoenix-plugins).

## Not possible on Phoenix (for now)

Phoenix is a compiled Rust app, not the old Electron/React Native client, so plugins that reach into
Discord's audio, video or deep UI have nothing to hook yet: BetterMicrophone, BetterScreenshare and
LimitlessScreenshare pickers (FakeNitro covers quality), BetterYouTubeEmbeds, DiscordHardened,
DisableCameras, FixImagesQuality, ImageZoom, SaveFavoriteGifs, SongSpotlight, StartupTimings,
VoiceStats, WebRTCLeakPrevent, and Valenced's UI plugins (Better Calls, YouBar+, Shiki Codeblocks,
Playback Speed, PetPet, Spotify Tools…).

## Questions

- **Plugins don't show up on Windows.** Open Discord with the **Sunbird** shortcut, not Discord.exe
  directly. Sunbird only loads when it starts the app.
- **Remove it.** Windows: `%LOCALAPPDATA%\Sunbird\sunbird.exe --uninstall`, then delete
  `%LOCALAPPDATA%\DiscordPhoenix`. Android: uninstall "Discord Phoenix" like any app.
- **Something broke.** [Open an issue](https://github.com/zerobun0/sunbird-plugins/issues) with the
  plugin name, your device and what you saw.

## Develop

```
node tests/test.mjs && node tests/test-more.mjs   # fake-Sunbird tests
node scripts/build-index.mjs                       # dist/: plugins + external.json
```

Push a `v*` tag to release; installed copies update from the newest release.
The API is [`phoenix.d.ts`](https://github.com/sunbird-tools/sunbird/blob/main/crates/runtime/phoenix.d.ts).

Client mods break Discord's Terms of Service. Use at your own risk. Not affiliated with Discord or Sunbird.

License: GPL-3.0-or-later.
