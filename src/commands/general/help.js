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
                name: 'Moderation & Security',
                value: [
                    `\`${p}ban\`, \`${p}unban\`, \`${p}tempban\`, \`${p}kick\`, \`${p}timeout\`, \`${p}untimeout\``,
                    `\`${p}warn\`, \`${p}clearwarnings\`, \`${p}purge\`, \`${p}slowmode\`, \`${p}nick\``,
                    `\`${p}lock\`, \`${p}unlock\`, \`${p}lockall\`, \`${p}dehoist\`, \`${p}strike\``,
                    `\`${p}quarantine\`, \`${p}unquarantine\`, \`${p}antiraid\`, \`${p}verifyuser\``,
                    `\`${p}note\`, \`${p}notes\`, \`${p}altcheck\``
                ].join('\n')
            },
            {
                name: 'Logs & Cases',
                value: `\`${p}banlogs\`, \`${p}kicklogs\`, \`${p}timeoutlogs\`, \`${p}warninglogs\`, \`${p}viewwarnings\`, \`${p}modstats\`, \`${p}case\`, \`${p}reason\``
            },
            {
                name: 'Roles & Admin',
                value: [
                    `\`${p}role\`, \`${p}rolecreate\`, \`${p}roledelete\`, \`${p}rolecolor\`, \`${p}temprole\`, \`${p}massrole\`, \`${p}roleinfo\``,
                    `\`${p}setgreeting\`, \`${p}autorole\`, \`${p}setmodlog\`, \`${p}setbotchannel\`, \`${p}verify\`, \`${p}tempvc\``,
                    `\`${p}say\`, \`${p}embed\`, \`${p}announce\`, \`${p}edit\`, \`${p}sticky\`, \`${p}unsticky\`, \`${p}tag\`, \`${p}stealemoji\``
                ].join('\n')
            },
            {
                name: 'Tickets & Staff',
                value: [
                    `\`${p}setuptickets\`, \`${p}claim\`, \`${p}close\`, \`${p}add\`, \`${p}remove\`, \`${p}rename\`, \`${p}priority\`, \`${p}ticketblacklist\``,
                    `\`${p}modmail\`, \`${p}duty\`, \`${p}stafflist\`, \`${p}report\`, \`${p}reports\``
                ].join('\n')
            },
            {
                name: 'Community, Utility & Roblox',
                value: [
                    `\`${p}userinfo\`, \`${p}serverinfo\`, \`${p}avatar\`, \`${p}ping\`, \`${p}uptime\`, \`${p}boosters\`, \`${p}invites\`, \`${p}inviteleaderboard\``,
                    `\`${p}poll\`, \`${p}suggest\`, \`${p}starboard\`, \`${p}afk\`, \`${p}remind\`, \`${p}giveaway\`, \`${p}reroll\`, \`${p}endnow\``,
                    `\`${p}dailyreward\`, \`${p}dailyrewardreset\`, \`${p}unlinkroblox\`, \`${p}testsword\``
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
