# Steal Time: Eclipse — AI Agent & Development Rules

## 1. Code Style Rules
- **No Comments in Code**: Do NOT write `//` or `/* ... */` comments in any `.js` source file. Keep all source files pure code only.
- **Module System**: Use CommonJS (`require` / `module.exports`) on Node.js with `discord.js` v14.
- **Reuse Shared Utilities**:
  - Use `src/utils/storage.js` (`readJson`, `writeJson`) for all JSON persistence in `data/`.
  - Use `src/utils/embeds.js` (`createEmbed`, `successEmbed`, `errorEmbed`) for consistent bot embeds.
  - Use `src/utils/moderation.js` (`addModLog`, `getModLogs`, `getUserWarnings`, `clearUserWarnings`, `buildLogsEmbed`, `parseDuration`, `resolveMember`) for moderation logging and lookup.
  - Use `src/utils/tickets.js` for ticket panel and ticket channel lifecycle operations.

## 2. Project Structure
```
src/
  index.js              Entry point (Discord Client + loaders + login)
  config.js             Environment variables and brand constants
  handlers/
    commandHandler.js   Auto-loads all commands from src/commands/**
    eventHandler.js     Auto-loads all events from src/events/**
  events/
    ready.js            Sets presence and registers global slash commands
    messageCreate.js    Handles prefix (!) commands and aliases
    interactionCreate.js Handles slash (/) commands and ticket buttons
    guildMemberAdd.js   Sends configured welcome greetings
  commands/
    admin/              role, setgreeting, say, embed
    general/            help
    logs/               banlogs, kicklogs, timeoutlogs, warninglogs, viewwarnings
    moderation/         ban, unban, kick, timeout, untimeout, warn, clearwarnings
    tickets/            setuptickets, close, adduser, removeuser
  utils/
    storage.js          JSON file storage helpers
    embeds.js           Embed factory helpers
    moderation.js       Moderation log & member resolution helpers
    tickets.js          Ticket panel & channel helpers
data/                   Runtime JSON storage (ignored by git)
```

## 3. Command Contract
Every file in `src/commands/<category>/<name>.js` must export:
- `name`: lowercase command name
- `aliases`: optional array of prefix aliases
- `description`: short description
- `data`: `SlashCommandBuilder` instance
- `executeSlash(interaction, client)`: slash command handler
- `executePrefix(message, args, client)`: prefix command handler

## 4. Security Rules
- Never commit `.env`, `BOT_TOKEN`, `CLIENT_SECRET`, or `data/` files to GitHub.
- Always validate Discord permissions (`BanMembers`, `KickMembers`, `ModerateMembers`, `ManageRoles`, `ManageMessages`, `ManageGuild`) and role hierarchy before executing privileged actions.

## 5. Verification
Before pushing changes:
1. Run `node -c` on modified `.js` files to verify syntax.
2. Verify all commands load cleanly without runtime import errors.
