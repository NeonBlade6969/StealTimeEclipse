const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

async function runUnban(guild, moderatorMember, targetInput, reason) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.BanMembers)) {
        return { error: 'You need the **Ban Members** permission to use this command.' };
    }

    const userId = targetInput?.replace(/[<@!>]/g, '');
    if (!userId || !/^\d{17,20}$/.test(userId)) {
        return { error: 'Please provide a valid user ID to unban.' };
    }

    const ban = await guild.bans.fetch(userId).catch(() => null);
    if (!ban) {
        return { error: 'That user is not currently banned.' };
    }

    const finalReason = reason || 'No reason provided';
    await guild.members.unban(userId, `${finalReason} | By: ${moderatorMember.user.tag}`);

    return {
        embed: successEmbed(
            'User Unbanned',
            `**User:** ${ban.user.tag} (\`${userId}\`)\n**Reason:** ${finalReason}\n**Moderator:** ${moderatorMember}`
        )
    };
}

module.exports = {
    name: 'unban',
    description: 'Unban a user by their ID',
    data: new SlashCommandBuilder()
        .setName('unban')
        .setDescription('Unban a user by their ID')
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
        .addStringOption((opt) => opt.setName('userid').setDescription('User ID to unban').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason for the unban')),

    async executeSlash(interaction) {
        const userId = interaction.options.getString('userid', true);
        const reason = interaction.options.getString('reason');
        const result = await runUnban(interaction.guild, interaction.member, userId, reason);
        if (result.error) {
            return interaction.reply({ embeds: [errorEmbed(result.error)], ephemeral: true });
        }
        return interaction.reply({ embeds: [result.embed] });
    },

    async executePrefix(message, args) {
        if (!args[0]) {
            return message.reply({ embeds: [errorEmbed('Usage: `!unban <userId> [reason]`')] });
        }
        const reason = args.slice(1).join(' ');
        const result = await runUnban(message.guild, message.member, args[0], reason);
        if (result.error) {
            return message.reply({ embeds: [errorEmbed(result.error)] });
        }
        return message.reply({ embeds: [result.embed] });
    }
};
