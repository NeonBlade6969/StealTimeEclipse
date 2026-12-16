const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getModStats } = require('../../utils/moderation');
const { createEmbed, errorEmbed } = require('../../utils/embeds');
const config = require('../../config');

function buildStatsEmbed(stats, modQuery) {
    return createEmbed({
        title: modQuery ? `Moderation Stats — ${modQuery}` : 'Server Moderation Stats',
        color: config.colors.info,
        fields: [
            { name: 'Bans', value: String(stats.ban), inline: true },
            { name: 'Tempbans', value: String(stats.tempban), inline: true },
            { name: 'Kicks', value: String(stats.kick), inline: true },
            { name: 'Timeouts', value: String(stats.timeout), inline: true },
            { name: 'Warnings', value: String(stats.warning), inline: true },
            { name: 'Quarantines', value: String(stats.quarantine), inline: true },
            { name: 'Total Actions', value: String(stats.total), inline: false }
        ]
    });
}

module.exports = {
    name: 'modstats',
    description: 'Show moderation action counts for a moderator or the server',
    data: new SlashCommandBuilder()
        .setName('modstats')
        .setDescription('Show moderation action counts for a moderator or the server')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addStringOption((opt) => opt.setName('moderator').setDescription('Moderator name, @mention, or ID')),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return interaction.reply({ embeds: [errorEmbed('You need the **Moderate Members** permission to view mod stats.')], ephemeral: true });
        }
        const modQuery = interaction.options.getString('moderator');
        const stats = getModStats(interaction.guild.id, modQuery);
        return interaction.reply({ embeds: [buildStatsEmbed(stats, modQuery)] });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return message.reply({ embeds: [errorEmbed('You need the **Moderate Members** permission to view mod stats.')] });
        }
        const modQuery = args.join(' ').trim() || null;
        const stats = getModStats(message.guild.id, modQuery);
        return message.reply({ embeds: [buildStatsEmbed(stats, modQuery)] });
    }
};
