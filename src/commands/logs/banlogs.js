const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getModLogs, buildLogsEmbed } = require('../../utils/moderation');
const { errorEmbed } = require('../../utils/embeds');

module.exports = {
    name: 'banlogs',
    description: 'View recent bans or filter bans by a moderator',
    data: new SlashCommandBuilder()
        .setName('banlogs')
        .setDescription('View recent bans or filter bans by a moderator')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addStringOption((opt) => opt.setName('moderator').setDescription('Moderator name, @mention, or ID')),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return interaction.reply({ embeds: [errorEmbed('You need the **Moderate Members** permission to view ban logs.')], ephemeral: true });
        }
        const modQuery = interaction.options.getString('moderator');
        const logs = getModLogs(interaction.guild.id, 'ban', modQuery);
        return interaction.reply({ embeds: [buildLogsEmbed('Ban', logs, modQuery)] });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return message.reply({ embeds: [errorEmbed('You need the **Moderate Members** permission to view ban logs.')] });
        }
        const modQuery = args.join(' ').trim() || null;
        const logs = getModLogs(message.guild.id, 'ban', modQuery);
        return message.reply({ embeds: [buildLogsEmbed('Ban', logs, modQuery)] });
    }
};
