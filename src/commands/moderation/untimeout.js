const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { resolveMember } = require('../../utils/moderation');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

async function runUntimeout(guild, moderatorMember, targetInput, reason) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ModerateMembers)) {
        return { error: 'You need the **Moderate Members** permission to use this command.' };
    }

    const member = await resolveMember(guild, targetInput);
    if (!member) {
        return { error: 'Could not find that member in this server.' };
    }

    if (!member.isCommunicationDisabled()) {
        return { error: 'That user is not currently timed out.' };
    }

    if (!member.moderatable) {
        return { error: 'I cannot remove the timeout from this user.' };
    }

    const finalReason = reason || 'No reason provided';
    await member.timeout(null, `${finalReason} | By: ${moderatorMember.user.tag}`);

    return {
        embed: successEmbed(
            'Timeout Removed',
            `**User:** ${member} (\`${member.user.tag}\`)\n**Reason:** ${finalReason}\n**Moderator:** ${moderatorMember}`
        )
    };
}

module.exports = {
    name: 'untimeout',
    aliases: ['unmute'],
    description: 'Remove timeout from a member',
    data: new SlashCommandBuilder()
        .setName('untimeout')
        .setDescription('Remove timeout from a member')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption((opt) => opt.setName('user').setDescription('User to untimeout').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason for removing timeout')),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason');
        const result = await runUntimeout(interaction.guild, interaction.member, user.id, reason);
        if (result.error) {
            return interaction.reply({ embeds: [errorEmbed(result.error)], ephemeral: true });
        }
        return interaction.reply({ embeds: [result.embed] });
    },

    async executePrefix(message, args) {
        if (!args[0]) {
            return message.reply({ embeds: [errorEmbed('Usage: `!untimeout <@user|userId> [reason]`')] });
        }
        const reason = args.slice(1).join(' ');
        const result = await runUntimeout(message.guild, message.member, args[0], reason);
        if (result.error) {
            return message.reply({ embeds: [errorEmbed(result.error)] });
        }
        return message.reply({ embeds: [result.embed] });
    }
};
