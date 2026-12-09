# sunbird-plugins

Plugins for [Sunbird](https://github.com/sunbird-tools/sunbird), the mod for Discord's new native
client (Phoenix), on Windows, Linux, macOS, Android and iOS. They are ports of Vencord, Equicord,
IllegalCord and Valenced plugins that have no Sunbird version yet.

**New PC, everything in one go (Windows 10/11):** download and double-click
[`install.bat`](https://zerobun0.github.io/sunbird-plugins/install.bat), or paste this in PowerShell:

```
irm https://zerobun0.github.io/sunbird-plugins/install.ps1 | iex
```

It installs Discord Phoenix (from Discord's own server when PowerShell 7 is present, otherwise the installer
Sunbird's site links to; SHA-256 checked either way), installs Sunbird from its GitHub release, and adds this
repo with all its plugins. Your normal Discord is not touched. Open Discord with the **Sunbird** shortcut afterwards.
Undo: `%LOCALAPPDATA%\Sunbird\sunbird.exe --uninstall`.

**Desktop (auto-updates):** in Discord, open **Settings → Sunbird → Repositories**, add
`zerobun0/sunbird-plugins`, then install the plugins you want from it. Sunbird checks the latest
release of this repo for updates and verifies every file against the SHA-256 in `external.json`.

**Android / iOS:** Sunbird's mobile settings have no Repositories page yet. Use **Settings → Sunbird →
Install plugin** with a link to a file from the
[latest release](https://github.com/zerobun0/sunbird-plugins/releases/latest) (these don't auto-update),
or with the Remote debug shell on: `adb forward tcp:4242 tcp:4242` and
`curl -X PUT --data-binary @silent-edit.js http://127.0.0.1:4242/plugins/silent-edit`.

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

## Develop

```
node tests/test.mjs && node tests/test-more.mjs   # fake-Sunbird tests
node scripts/build-index.mjs                       # dist/: plugins + external.json
```

Push a `v*` tag to release; installed copies update from the newest release.
The API is [`phoenix.d.ts`](https://github.com/sunbird-tools/sunbird/blob/main/crates/runtime/phoenix.d.ts).

Client mods break Discord's Terms of Service. Use at your own risk. Not affiliated with Discord or Sunbird.

License: GPL-3.0-or-later.
