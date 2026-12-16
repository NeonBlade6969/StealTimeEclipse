const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { addModLog, getUserWarnings, resolveMember } = require('../../utils/moderation');
const { createEmbed, errorEmbed } = require('../../utils/embeds');
const config = require('../../config');

async function runWarn(guild, moderatorMember, targetInput, reason) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ModerateMembers)) {
        return { error: 'You need the **Moderate Members** permission to warn users.' };
    }

    const member = await resolveMember(guild, targetInput);
    if (!member) {
        return { error: 'Could not find that member in this server.' };
    }

    if (member.user.bot) {
        return { error: 'You cannot warn a bot.' };
    }

    if (member.id === moderatorMember.id) {
        return { error: 'You cannot warn yourself.' };
    }

    const finalReason = reason || 'No reason provided';

    addModLog(guild.id, {
        type: 'warning',
        targetId: member.id,
        targetTag: member.user.tag,
        moderatorId: moderatorMember.id,
        moderatorTag: moderatorMember.user.tag,
        moderatorUsername: moderatorMember.user.username,
        moderatorDisplayName: moderatorMember.displayName,
        reason: finalReason
    });

    const totalWarnings = getUserWarnings(guild.id, member.id).length;

    await member
        .send({
            embeds: [
                createEmbed({
                    title: `Warning in ${guild.name}`,
                    description: `**Reason:** ${finalReason}\n**Total Warnings:** ${totalWarnings}`,
                    color: config.colors.warning
                })
            ]
        })
        .catch(() => {});

    return {
        embed: createEmbed({
            title: 'User Warned',
            description: `**User:** ${member} (\`${member.user.tag}\`)\n**Reason:** ${finalReason}\n**Total Warnings:** ${totalWarnings}\n**Moderator:** ${moderatorMember}`,
            color: config.colors.warning
        })
    };
}

module.exports = {
    name: 'warn',
    description: 'Warn a member',
    data: new SlashCommandBuilder()
        .setName('warn')
        .setDescription('Warn a member')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption((opt) => opt.setName('user').setDescription('User to warn').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason for the warning').setRequired(true)),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason', true);
        const result = await runWarn(interaction.guild, interaction.member, user.id, reason);
        if (result.error) {
            return interaction.reply({ embeds: [errorEmbed(result.error)], ephemeral: true });
        }
        return interaction.reply({ embeds: [result.embed] });
    },

    async executePrefix(message, args) {
        if (!args[0] || !args[1]) {
            return message.reply({ embeds: [errorEmbed('Usage: `!warn <@user|userId> <reason>`')] });
        }
        const reason = args.slice(1).join(' ');
        const result = await runWarn(message.guild, message.member, args[0], reason);
        if (result.error) {
            return message.reply({ embeds: [errorEmbed(result.error)] });
        }
        return message.reply({ embeds: [result.embed] });
    }
};
