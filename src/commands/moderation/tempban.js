const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { addModLog, parseDuration, resolveMember, sendModLogToChannel } = require('../../utils/moderation');
const { addTimer } = require('../../utils/timers');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runTempBan(guild, moderatorMember, targetInput, durationInput, reason) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.BanMembers)) {
        return { error: 'You need the **Ban Members** permission to tempban.' };
    }

    const parsed = parseDuration(durationInput, 365 * 24 * 60 * 60 * 1000);
    if (!parsed) return { error: 'Invalid duration. Example: `1h`, `1d`, `7d`.' };

    const member = await resolveMember(guild, targetInput);
    const targetId = member ? member.id : targetInput?.replace(/[<@!>]/g, '');
    if (!targetId || !/^\d{17,20}$/.test(targetId)) {
        return { error: 'Please specify a valid member or user ID.' };
    }
    if (targetId === moderatorMember.id) return { error: 'You cannot tempban yourself.' };

    if (member) {
        if (!member.bannable) return { error: 'I cannot ban this user.' };
        if (moderatorMember.id !== guild.ownerId && member.roles.highest.position >= moderatorMember.roles.highest.position) {
            return { error: 'You cannot tempban someone with an equal or higher role.' };
        }
    }

    const finalReason = reason || 'No reason provided';
    const user = member ? member.user : await guild.client.users.fetch(targetId).catch(() => null);
    const targetTag = user ? user.tag : targetId;

    await guild.members.ban(targetId, { reason: `[Tempban ${parsed.label}] ${finalReason} | By: ${moderatorMember.user.tag}` });

    addTimer({
        type: 'tempban',
        guildId: guild.id,
        userId: targetId,
        expiresAt: Date.now() + parsed.ms
    });

    const record = addModLog(guild.id, {
        type: 'tempban',
        targetId,
        targetTag,
        moderatorId: moderatorMember.id,
        moderatorTag: moderatorMember.user.tag,
        moderatorUsername: moderatorMember.user.username,
        moderatorDisplayName: moderatorMember.displayName,
        duration: parsed.label,
        reason: finalReason
    });

    const embed = successEmbed(
        `User Tempbanned (Case #${record.caseId})`,
        `**User:** <@${targetId}> (\`${targetTag}\`)\n**Duration:** ${parsed.label}\n**Reason:** ${finalReason}\n**Moderator:** ${moderatorMember}`
    );
    await sendModLogToChannel(guild, embed);
    return { embed };
}

module.exports = {
    name: 'tempban',
    description: 'Temporarily ban a member for a set duration',
    data: new SlashCommandBuilder()
        .setName('tempban')
        .setDescription('Temporarily ban a member for a set duration')
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
        .addUserOption((opt) => opt.setName('user').setDescription('User to tempban').setRequired(true))
        .addStringOption((opt) => opt.setName('duration').setDescription('Duration (e.g. 1h, 1d, 7d)').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason for the tempban')),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const duration = interaction.options.getString('duration', true);
        const reason = interaction.options.getString('reason');
        const result = await runTempBan(interaction.guild, interaction.member, user.id, duration, reason);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 5000);
    },

    async executePrefix(message, args) {
        if (!args[0] || !args[1]) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!tempban <@user|userId> <duration> [reason]`')] }, 5000);
        }
        const reason = args.slice(2).join(' ');
        const result = await runTempBan(message.guild, message.member, args[0], args[1], reason);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 5000);
        return replyAuto(message, { embeds: [result.embed] }, 5000);
    }
};
