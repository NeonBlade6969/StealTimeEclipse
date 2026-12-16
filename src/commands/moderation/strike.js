const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { addModLog, resolveMember, sendModLogToChannel } = require('../../utils/moderation');
const { createEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

async function runStrike(guild, moderatorMember, targetInput, reason) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.Administrator)) {
        return { error: 'Only administrators can issue staff strikes.' };
    }
    const member = await resolveMember(guild, targetInput);
    if (!member) return { error: 'Could not find that staff member.' };

    const finalReason = reason || 'Policy violation';
    const record = addModLog(guild.id, {
        type: 'strike',
        targetId: member.id,
        targetTag: member.user.tag,
        moderatorId: moderatorMember.id,
        moderatorTag: moderatorMember.user.tag,
        moderatorUsername: moderatorMember.user.username,
        moderatorDisplayName: moderatorMember.displayName,
        reason: finalReason
    });

    const embed = createEmbed({
        title: `Staff Strike Issued (Case #${record.caseId})`,
        description: `**Staff Member:** ${member}\n**Reason:** ${finalReason}\n**Issued By:** ${moderatorMember}`,
        color: config.colors.danger
    });
    await sendModLogToChannel(guild, embed);
    return { embed };
}

module.exports = {
    name: 'strike',
    description: 'Issue an internal staff strike against a moderator',
    data: new SlashCommandBuilder()
        .setName('strike')
        .setDescription('Issue an internal staff strike against a moderator')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addUserOption((opt) => opt.setName('user').setDescription('Staff member').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason for the strike')),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason');
        const result = await runStrike(interaction.guild, interaction.member, user.id, reason);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 5000);
    },

    async executePrefix(message, args) {
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!strike <@user> [reason]`')] }, 5000);
        const result = await runStrike(message.guild, message.member, args[0], args.slice(1).join(' '));
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 5000);
        return replyAuto(message, { embeds: [result.embed] }, 5000);
    }
};
