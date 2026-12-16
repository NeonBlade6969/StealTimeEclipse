const { SlashCommandBuilder } = require('discord.js');
const { readJson } = require('../../utils/storage');
const { createEmbed } = require('../../utils/embeds');
const config = require('../../config');

function buildLeaderboard(guildId) {
    const data = readJson('invites.json', {});
    const guildInv = data[guildId] || {};
    const sorted = Object.entries(guildInv)
        .sort((a, b) => (b[1].count || 0) - (a[1].count || 0))
        .slice(0, 10);

    if (sorted.length === 0) {
        return createEmbed({
            title: '🏆 Invite Leaderboard',
            description: 'No invites tracked yet.',
            color: config.colors.info
        });
    }

    const lines = sorted.map(([userId, info], i) => `**${i + 1}.** <@${userId}> — **${info.count}** invite(s)`);
    return createEmbed({
        title: '🏆 Invite Leaderboard',
        description: lines.join('\n'),
        color: config.colors.primary
    });
}

module.exports = {
    name: 'inviteleaderboard',
    description: 'Show the top server inviters',
    data: new SlashCommandBuilder()
        .setName('inviteleaderboard')
        .setDescription('Show the top server inviters'),

    async executeSlash(interaction) {
        return interaction.reply({ embeds: [buildLeaderboard(interaction.guild.id)] });
    },

    async executePrefix(message) {
        return message.reply({ embeds: [buildLeaderboard(message.guild.id)] });
    }
};
