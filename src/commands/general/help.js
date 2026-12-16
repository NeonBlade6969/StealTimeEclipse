const { SlashCommandBuilder } = require('discord.js');
const { createEmbed } = require('../../utils/embeds');
const config = require('../../config');

function buildHelpEmbed() {
    const p = config.prefix;
    return createEmbed({
        title: `${config.botName} — Commands`,
        description: `All commands support both \`${p}prefix\` and \`/slash\` formats.`,
        color: config.colors.primary,
        fields: [
            {
                name: 'Moderation',
                value: [
                    `\`${p}ban <@user> [reason]\` — Ban a member`,
                    `\`${p}unban <userId> [reason]\` — Unban a user`,
                    `\`${p}kick <@user> [reason]\` — Kick a member`,
                    `\`${p}timeout <@user> <duration> [reason]\` — Timeout a member`,
                    `\`${p}untimeout <@user> [reason]\` — Remove a timeout`,
                    `\`${p}warn <@user> <reason>\` — Warn a member`,
                    `\`${p}clearwarnings <@user>\` — Clear a user's warnings`
                ].join('\n')
            },
            {
                name: 'Logs & Warnings',
                value: [
                    `\`${p}banlogs [moderator]\` — View recent bans or filter by moderator`,
                    `\`${p}kicklogs [moderator]\` — View recent kicks or filter by moderator`,
                    `\`${p}timeoutlogs [moderator]\` — View recent timeouts or filter by moderator`,
                    `\`${p}warninglogs [moderator]\` — View recent warnings or filter by moderator`,
                    `\`${p}viewwarnings [@user]\` — View your own or another player's warnings`
                ].join('\n')
            },
            {
                name: 'Roles, Greeting & Messaging',
                value: [
                    `\`${p}role <add|remove> <@user> <@role>\` — Manage member roles`,
                    `\`${p}setgreeting <#channel> <message>\` — Set welcome greeting (\`off\` to disable)`,
                    `\`${p}say [#channel] <message>\` — Send a message as the bot`,
                    `\`${p}embed [#channel] <title> | <description> | [color]\` — Send an embed`
                ].join('\n')
            },
            {
                name: 'Tickets',
                value: [
                    `\`/setuptickets\` / \`${p}setuptickets <#channel> <categoryId> <name> | <description>\``,
                    `\`${p}close\` — Close the current ticket channel`,
                    `\`${p}adduser <@user>\` / \`${p}removeuser <@user>\` — Manage ticket members`
                ].join('\n')
            }
        ]
    });
}

module.exports = {
    name: 'help',
    description: 'Show all available commands',
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Show all available commands'),

    async executeSlash(interaction) {
        return interaction.reply({ embeds: [buildHelpEmbed()] });
    },

    async executePrefix(message) {
        return message.reply({ embeds: [buildHelpEmbed()] });
    }
};
