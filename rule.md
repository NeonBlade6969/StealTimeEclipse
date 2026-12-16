# Steal Time: Eclipse — AI Agent & Development Rules

## 1. Code Style Rules
- **No Comments in Code**: Do NOT write `//` or `/* ... */` comments in any `.js` source file. Keep all source files pure code only.
- **Module System**: Use CommonJS (`require` / `module.exports`) on Node.js with `discord.js` v14.
- **Auto-Delete Behavior**:
  - Use `replyAuto(source, payload, 5000)` for moderation actions (deletes both user and bot messages after 5 seconds).
  - Use `replyAuto(source, payload, 15000)` for quick utility/config actions (deletes after 15 seconds).
- **Reuse Shared Utilities**:
  - `src/utils/storage.js` (`readJson`, `writeJson`) for JSON persistence in `data/`.
  - `src/utils/embeds.js` (`createEmbed`, `successEmbed`, `errorEmbed`, `replyAuto`).
  - `src/utils/moderation.js` (`addModLog`, `getModLogs`, `getCaseById`, `updateCaseReason`, `getModStats`, `sendModLogToChannel`, `parseDuration`, `parseColorInput`, `resolveMember`).
  - `src/utils/tickets.js`, `src/utils/timers.js`, `src/utils/giveaways.js`, `src/utils/roblox.js`.

## 2. Project Structure
```
src/
  index.js              Entry point (Discord Client + loaders + login)
  config.js             Environment variables and brand constants
  server/
    api.js              HTTP API for Roblox HttpService integration
  handlers/
    commandHandler.js   Auto-loads all commands from src/commands/**
    eventHandler.js     Auto-loads all events from src/events/**
  events/
    ready.js            Presence, invite cache, timer/giveaway/API loops, slash sync
    messageCreate.js    AFK, suggestion enforcement, sticky, tags, bot-channel, prefix cmds
    interactionCreate.js Slash commands + ticket/giveaway/suggest/verify/poll buttons
    guildMemberAdd.js   Autorole, antiraid, invite tracking, welcome greetings
    voiceStateUpdate.js Join-to-Create Temp VC lifecycle
  commands/
    admin/              role, setgreeting, say, embed, setmodlog, autorole, setbotchannel, announce, edit, sticky, unsticky, stealemoji, tag, verify, tempvc
    community/          poll, suggest, starboard, afk, remind, giveaway, reroll, endnow
    general/            help
    logs/               banlogs, kicklogs, timeoutlogs, warninglogs, viewwarnings, modstats, case, reason
    moderation/         ban, unban, tempban, kick, timeout, untimeout, warn, clearwarnings, purge, slowmode, lock, unlock, lockall, nick, quarantine, unquarantine, antiraid, verifyuser, dehoist, note, notes, strike
    roblox/             dailyreward, dailyrewardreset, unlinkroblox, testsword
    roles/              rolecreate, roledelete, rolecolor, temprole, massrole, roleinfo
    staff/              modmail, duty, stafflist, report, reports
    tickets/            setuptickets, close, adduser, removeuser, rename, ticketblacklist, priority, claim
data/                   Runtime JSON storage (ignored by git)
```

## 3. Roblox HTTP API (`src/server/api.js`)
- Header: `x-api-secret: <API_SECRET>`
- `POST /api/roblox/redeem`: `{ code, robloxUserId, robloxUsername, robloxDisplayName }`
- `POST /api/roblox/sword-drop`: `{ robloxUserId, robloxUsername, robloxDisplayName, swordName, chance, caseName, timeAmount, customMessage, rarityColor }`

## 4. Security Rules
- Never commit `.env`, `BOT_TOKEN`, `CLIENT_SECRET`, `API_SECRET`, or `data/` files to GitHub.
