const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getCaseById } = require('../../utils/moderation');
const { createEmbed, errorEmbed } = require('../../utils/embeds');
const config = require('../../config');

function buildCaseEmbed(entry) {
    const unix = Math.floor(entry.timestamp / 1000);
    const fields = [
        { name: 'Type', value: entry.type.toUpperCase(), inline: true },
        { name: 'Target', value: `<@${entry.targetId}> (\`${entry.targetTag || entry.targetId}\`)`, inline: true },
        { name: 'Moderator', value: `<@${entry.moderatorId}> (\`${entry.moderatorTag || entry.moderatorId}\`)`, inline: true },
        { name: 'Reason', value: entry.reason || 'No reason provided', inline: false },
        { name: 'Date', value: `<t:${unix}:f> (<t:${unix}:R>)`, inline: true }
    ];
    if (entry.duration) {
        fields.push({ name: 'Duration', value: entry.duration, inline: true });
    }
    return createEmbed({
        title: `Case #${entry.caseId || entry.id}`,
        color: config.colors.info,
        fields
    });
}

module.exports = {
    name: 'case',
    description: 'Look up a moderation case by its ID',
    data: new SlashCommandBuilder()
        .setName('case')
        .setDescription('Look up a moderation case by its ID')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addStringOption((opt) => opt.setName('id').setDescription('Case ID').setRequired(true)),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return interaction.reply({ embeds: [errorEmbed('You need the **Moderate Members** permission to view cases.')], ephemeral: true });
        }
        const id = interaction.options.getString('id', true);
        const entry = getCaseById(interaction.guild.id, id);
        if (!entry) return interaction.reply({ embeds: [errorEmbed(`Case \`${id}\` not found.`)], ephemeral: true });
        return interaction.reply({ embeds: [buildCaseEmbed(entry)] });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return message.reply({ embeds: [errorEmbed('You need the **Moderate Members** permission to view cases.')] });
        }
        if (!args[0]) return message.reply({ embeds: [errorEmbed('Usage: `!case <case_id>`')] });
        const entry = getCaseById(message.guild.id, args[0]);
        if (!entry) return message.reply({ embeds: [errorEmbed(`Case \`${args[0]}\` not found.`)] });
        return message.reply({ embeds: [buildCaseEmbed(entry)] });
    }
};
