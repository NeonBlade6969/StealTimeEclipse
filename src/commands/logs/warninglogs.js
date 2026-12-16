const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getModLogs, buildLogsEmbed } = require('../../utils/moderation');
const { errorEmbed } = require('../../utils/embeds');

module.exports = {
    name: 'warninglogs',
    aliases: ['warnlogs'],
    description: 'View recent warnings or filter warnings by a moderator',
    data: new SlashCommandBuilder()
        .setName('warninglogs')
        .setDescription('View recent warnings or filter warnings by a moderator')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addStringOption((opt) => opt.setName('moderator').setDescription('Moderator name, @mention, or ID')),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return interaction.reply({ embeds: [errorEmbed('You need the **Moderate Members** permission to view warning logs.')], ephemeral: true });
        }
        const modQuery = interaction.options.getString('moderator');
        const logs = getModLogs(interaction.guild.id, 'warning', modQuery);
        return interaction.reply({ embeds: [buildLogsEmbed('Warning', logs, modQuery)] });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return message.reply({ embeds: [errorEmbed('You need the **Moderate Members** permission to view warning logs.')] });
        }
        const modQuery = args.join(' ').trim() || null;
        const logs = getModLogs(message.guild.id, 'warning', modQuery);
        return message.reply({ embeds: [buildLogsEmbed('Warning', logs, modQuery)] });
    }
};
