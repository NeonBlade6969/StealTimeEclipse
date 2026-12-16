const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { updateCaseReason } = require('../../utils/moderation');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'reason',
    description: 'Update the reason on an existing moderation case',
    data: new SlashCommandBuilder()
        .setName('reason')
        .setDescription('Update the reason on an existing moderation case')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addStringOption((opt) => opt.setName('case_id').setDescription('Case ID').setRequired(true))
        .addStringOption((opt) => opt.setName('new_reason').setDescription('New reason').setRequired(true)),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Moderate Members** permission.')], ephemeral: true });
        }
        const caseId = interaction.options.getString('case_id', true);
        const newReason = interaction.options.getString('new_reason', true);
        const updated = updateCaseReason(interaction.guild.id, caseId, newReason);
        if (!updated) return replyAuto(interaction, { embeds: [errorEmbed(`Case \`${caseId}\` not found.`)], ephemeral: true });
        return replyAuto(interaction, { embeds: [successEmbed('Case Updated', `Case #${updated.caseId} reason updated to:\n${newReason}`)] }, 5000);
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Moderate Members** permission.')] }, 5000);
        }
        if (!args[0] || !args[1]) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!reason <case_id> <new_reason>`')] }, 5000);
        }
        const newReason = args.slice(1).join(' ');
        const updated = updateCaseReason(message.guild.id, args[0], newReason);
        if (!updated) return replyAuto(message, { embeds: [errorEmbed(`Case \`${args[0]}\` not found.`)] }, 5000);
        return replyAuto(message, { embeds: [successEmbed('Case Updated', `Case #${updated.caseId} reason updated to:\n${newReason}`)] }, 5000);
    }
};
