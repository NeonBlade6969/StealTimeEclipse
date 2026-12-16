const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { addModLog, resolveMember, sendModLogToChannel } = require('../../utils/moderation');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runBan(guild, moderatorMember, targetInput, reason) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.BanMembers)) {
        return { error: 'You need the **Ban Members** permission to use this command.' };
    }

    const member = await resolveMember(guild, targetInput);
    const targetId = member ? member.id : targetInput?.replace(/[<@!>]/g, '');
    if (!targetId || !/^\d{17,20}$/.test(targetId)) {
        return { error: 'Please specify a valid member or user ID.' };
    }

    if (targetId === moderatorMember.id) {
        return { error: 'You cannot ban yourself.' };
    }

    if (member) {
        if (!member.bannable) {
            return { error: 'I cannot ban this user. Check my role position and permissions.' };
        }
        if (
            moderatorMember.id !== guild.ownerId &&
            member.roles.highest.position >= moderatorMember.roles.highest.position
        ) {
            return { error: 'You cannot ban someone with an equal or higher role than yours.' };
        }
    }

    const finalReason = reason || 'No reason provided';
    const user = member ? member.user : await guild.client.users.fetch(targetId).catch(() => null);
    const targetTag = user ? user.tag : targetId;

    await guild.members.ban(targetId, { reason: `${finalReason} | By: ${moderatorMember.user.tag}` });

    const record = addModLog(guild.id, {
        type: 'ban',
        targetId,
        targetTag,
        moderatorId: moderatorMember.id,
        moderatorTag: moderatorMember.user.tag,
        moderatorUsername: moderatorMember.user.username,
        moderatorDisplayName: moderatorMember.displayName,
        reason: finalReason
    });

    const embed = successEmbed(
        `User Banned (Case #${record.caseId})`,
        `**User:** <@${targetId}> (\`${targetTag}\`)\n**Reason:** ${finalReason}\n**Moderator:** ${moderatorMember}`
    );
    await sendModLogToChannel(guild, embed);
    return { embed };
}

module.exports = {
    name: 'ban',
    description: 'Ban a member from the server',
    data: new SlashCommandBuilder()
        .setName('ban')
        .setDescription('Ban a member from the server')
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
        .addUserOption((opt) => opt.setName('user').setDescription('User to ban').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason for the ban')),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason');
        const result = await runBan(interaction.guild, interaction.member, user.id, reason);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 5000);
    },

    async executePrefix(message, args) {
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!ban <@user|userId> [reason]`')] }, 5000);
        const reason = args.slice(1).join(' ');
        const result = await runBan(message.guild, message.member, args[0], reason);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 5000);
        return replyAuto(message, { embeds: [result.embed] }, 5000);
    }
};
