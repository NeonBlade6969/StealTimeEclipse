const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { addModLog, resolveMember } = require('../../utils/moderation');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

async function runKick(guild, moderatorMember, targetInput, reason) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.KickMembers)) {
        return { error: 'You need the **Kick Members** permission to use this command.' };
    }

    const member = await resolveMember(guild, targetInput);
    if (!member) {
        return { error: 'Could not find that member in this server.' };
    }

    if (member.id === moderatorMember.id) {
        return { error: 'You cannot kick yourself.' };
    }

    if (!member.kickable) {
        return { error: 'I cannot kick this user. Check my role position and permissions.' };
    }

    if (
        moderatorMember.id !== guild.ownerId &&
        member.roles.highest.position >= moderatorMember.roles.highest.position
    ) {
        return { error: 'You cannot kick someone with an equal or higher role than yours.' };
    }

    const finalReason = reason || 'No reason provided';
    await member.kick(`${finalReason} | By: ${moderatorMember.user.tag}`);

    addModLog(guild.id, {
        type: 'kick',
        targetId: member.id,
        targetTag: member.user.tag,
        moderatorId: moderatorMember.id,
        moderatorTag: moderatorMember.user.tag,
        moderatorUsername: moderatorMember.user.username,
        moderatorDisplayName: moderatorMember.displayName,
        reason: finalReason
    });

    return {
        embed: successEmbed(
            'User Kicked',
            `**User:** ${member} (\`${member.user.tag}\`)\n**Reason:** ${finalReason}\n**Moderator:** ${moderatorMember}`
        )
    };
}

module.exports = {
    name: 'kick',
    description: 'Kick a member from the server',
    data: new SlashCommandBuilder()
        .setName('kick')
        .setDescription('Kick a member from the server')
        .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
        .addUserOption((opt) => opt.setName('user').setDescription('User to kick').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason for the kick')),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason');
        const result = await runKick(interaction.guild, interaction.member, user.id, reason);
        if (result.error) {
            return interaction.reply({ embeds: [errorEmbed(result.error)], ephemeral: true });
        }
        return interaction.reply({ embeds: [result.embed] });
    },

    async executePrefix(message, args) {
        if (!args[0]) {
            return message.reply({ embeds: [errorEmbed('Usage: `!kick <@user|userId> [reason]`')] });
        }
        const reason = args.slice(1).join(' ');
        const result = await runKick(message.guild, message.member, args[0], reason);
        if (result.error) {
            return message.reply({ embeds: [errorEmbed(result.error)] });
        }
        return message.reply({ embeds: [result.embed] });
    }
};
