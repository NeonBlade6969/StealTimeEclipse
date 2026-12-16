const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { createEmbed, successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
    name: 'reports',
    description: 'View or update member reports',
    data: new SlashCommandBuilder()
        .setName('reports')
        .setDescription('View or update member reports')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addStringOption((opt) =>
            opt.setName('status').setDescription('Filter by status').addChoices(
                { name: 'open', value: 'open' },
                { name: 'resolved', value: 'resolved' },
                { name: 'dismissed', value: 'dismissed' }
            )
        )
        .addIntegerOption((opt) => opt.setName('resolve_id').setDescription('Mark a report ID as resolved'))
        .addIntegerOption((opt) => opt.setName('dismiss_id').setDescription('Mark a report ID as dismissed')),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Moderate Members** permission.')], ephemeral: true });
        }
        const data = readJson('reports.json', {});
        const list = data[interaction.guild.id] || [];
        const resolveId = interaction.options.getInteger('resolve_id');
        const dismissId = interaction.options.getInteger('dismiss_id');

        if (resolveId || dismissId) {
            const targetId = resolveId || dismissId;
            const newStatus = resolveId ? 'resolved' : 'dismissed';
            const report = list.find((r) => r.id === targetId);
            if (!report) return replyAuto(interaction, { embeds: [errorEmbed(`Report #${targetId} not found.`)], ephemeral: true });
            report.status = newStatus;
            writeJson('reports.json', data);
            return replyAuto(interaction, { embeds: [successEmbed('Report Updated', `Report #${targetId} marked as **${newStatus.toUpperCase()}**.`)] }, 15000);
        }

        const filter = interaction.options.getString('status');
        const filtered = filter ? list.filter((r) => r.status === filter) : list;
        if (filtered.length === 0) return interaction.reply({ embeds: [errorEmbed('No matching reports found.')], ephemeral: true });

        const lines = filtered.slice(0, 10).map((r) => `**#${r.id}** [${r.status.toUpperCase()}] <@${r.targetId}> — ${r.reason} (by <@${r.reporterId}>)`);
        return interaction.reply({ embeds: [createEmbed({ title: 'Member Reports', description: lines.join('\n'), color: config.colors.info })] });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Moderate Members** permission.')] }, 5000);
        }
        const data = readJson('reports.json', {});
        const list = data[message.guild.id] || [];
        const sub = args[0]?.toLowerCase();

        if ((sub === 'resolve' || sub === 'dismiss') && args[1]) {
            const id = parseInt(args[1], 10);
            const report = list.find((r) => r.id === id);
            if (!report) return replyAuto(message, { embeds: [errorEmbed(`Report #${id} not found.`)] }, 15000);
            report.status = sub === 'resolve' ? 'resolved' : 'dismissed';
            writeJson('reports.json', data);
            return replyAuto(message, { embeds: [successEmbed('Report Updated', `Report #${id} marked as **${report.status.toUpperCase()}**.`)] }, 15000);
        }

        const filter = ['open', 'resolved', 'dismissed'].includes(sub) ? sub : null;
        const filtered = filter ? list.filter((r) => r.status === filter) : list;
        if (filtered.length === 0) return message.reply({ embeds: [errorEmbed('No matching reports found.')] });

        const lines = filtered.slice(0, 10).map((r) => `**#${r.id}** [${r.status.toUpperCase()}] <@${r.targetId}> — ${r.reason} (by <@${r.reporterId}>)`);
        return message.reply({ embeds: [createEmbed({ title: 'Member Reports', description: lines.join('\n'), color: config.colors.info })] });
    }
};
