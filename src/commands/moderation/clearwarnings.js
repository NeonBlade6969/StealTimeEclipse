const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { clearUserWarnings, resolveMember } = require('../../utils/moderation');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

async function runClearWarnings(guild, moderatorMember, targetInput) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ModerateMembers)) {
        return { error: 'You need the **Moderate Members** permission to clear warnings.' };
    }

    const member = await resolveMember(guild, targetInput);
    const targetId = member ? member.id : targetInput?.replace(/[<@!>]/g, '');
    if (!targetId || !/^\d{17,20}$/.test(targetId)) {
        return { error: 'Please specify a valid user or user ID.' };
    }

    const cleared = clearUserWarnings(guild.id, targetId);
    if (cleared === 0) {
        return { error: 'That user has no warnings to clear.' };
    }

    return {
        embed: successEmbed(
            'Warnings Cleared',
            `Cleared **${cleared}** warning(s) for <@${targetId}>.`
        )
    };
}

module.exports = {
    name: 'clearwarnings',
    aliases: ['clearwarns'],
    description: 'Clear all warnings for a user',
    data: new SlashCommandBuilder()
        .setName('clearwarnings')
        .setDescription('Clear all warnings for a user')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption((opt) => opt.setName('user').setDescription('User to clear warnings for').setRequired(true)),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const result = await runClearWarnings(interaction.guild, interaction.member, user.id);
        if (result.error) {
            return interaction.reply({ embeds: [errorEmbed(result.error)], ephemeral: true });
        }
        return interaction.reply({ embeds: [result.embed] });
    },

    async executePrefix(message, args) {
        if (!args[0]) {
            return message.reply({ embeds: [errorEmbed('Usage: `!clearwarnings <@user|userId>`')] });
        }
        const result = await runClearWarnings(message.guild, message.member, args[0]);
        if (result.error) {
            return message.reply({ embeds: [errorEmbed(result.error)] });
        }
        return message.reply({ embeds: [result.embed] });
    }
};
