const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { addModLog, parseDuration, resolveMember } = require('../../utils/moderation');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

async function runTimeout(guild, moderatorMember, targetInput, durationInput, reason) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ModerateMembers)) {
        return { error: 'You need the **Moderate Members** permission to use this command.' };
    }

    const member = await resolveMember(guild, targetInput);
    if (!member) {
        return { error: 'Could not find that member in this server.' };
    }

    if (member.id === moderatorMember.id) {
        return { error: 'You cannot timeout yourself.' };
    }

    const parsed = parseDuration(durationInput);
    if (!parsed) {
        return { error: 'Invalid duration. Use formats like `10m`, `1h`, `1d`, `1w` (max 28d).' };
    }

    if (!member.moderatable) {
        return { error: 'I cannot timeout this user. Check my role position and permissions.' };
    }

    if (
        moderatorMember.id !== guild.ownerId &&
        member.roles.highest.position >= moderatorMember.roles.highest.position
    ) {
        return { error: 'You cannot timeout someone with an equal or higher role than yours.' };
    }

    const finalReason = reason || 'No reason provided';
    await member.timeout(parsed.ms, `${finalReason} | By: ${moderatorMember.user.tag}`);

    addModLog(guild.id, {
        type: 'timeout',
        targetId: member.id,
        targetTag: member.user.tag,
        moderatorId: moderatorMember.id,
        moderatorTag: moderatorMember.user.tag,
        moderatorUsername: moderatorMember.user.username,
        moderatorDisplayName: moderatorMember.displayName,
        duration: parsed.label,
        reason: finalReason
    });

    return {
        embed: successEmbed(
            'User Timed Out',
            `**User:** ${member} (\`${member.user.tag}\`)\n**Duration:** ${parsed.label}\n**Reason:** ${finalReason}\n**Moderator:** ${moderatorMember}`
        )
    };
}

module.exports = {
    name: 'timeout',
    aliases: ['mute'],
    description: 'Timeout a member for a specified duration',
    data: new SlashCommandBuilder()
        .setName('timeout')
        .setDescription('Timeout a member for a specified duration')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption((opt) => opt.setName('user').setDescription('User to timeout').setRequired(true))
        .addStringOption((opt) => opt.setName('duration').setDescription('Duration (e.g. 10m, 1h, 1d)').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason for the timeout')),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const duration = interaction.options.getString('duration', true);
        const reason = interaction.options.getString('reason');
        const result = await runTimeout(interaction.guild, interaction.member, user.id, duration, reason);
        if (result.error) {
            return interaction.reply({ embeds: [errorEmbed(result.error)], ephemeral: true });
        }
        return interaction.reply({ embeds: [result.embed] });
    },

    async executePrefix(message, args) {
        if (!args[0] || !args[1]) {
            return message.reply({ embeds: [errorEmbed('Usage: `!timeout <@user|userId> <duration> [reason]`')] });
        }
        const reason = args.slice(2).join(' ');
        const result = await runTimeout(message.guild, message.member, args[0], args[1], reason);
        if (result.error) {
            return message.reply({ embeds: [errorEmbed(result.error)] });
        }
        return message.reply({ embeds: [result.embed] });
    }
};
