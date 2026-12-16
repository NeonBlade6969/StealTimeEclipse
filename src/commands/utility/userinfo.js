const { SlashCommandBuilder } = require('discord.js');
const { resolveMember } = require('../../utils/moderation');
const { createEmbed, errorEmbed } = require('../../utils/embeds');
const config = require('../../config');

function buildUserInfo(member) {
    const joined = Math.floor(member.joinedTimestamp / 1000);
    const created = Math.floor(member.user.createdTimestamp / 1000);
    const roles = member.roles.cache
        .filter((r) => r.id !== member.guild.roles.everyone.id)
        .sort((a, b) => b.position - a.position)
        .map((r) => `${r}`)
        .slice(0, 15)
        .join(', ') || 'None';

    return createEmbed({
        title: `User Info — ${member.user.tag}`,
        color: member.displayColor || config.colors.primary,
        thumbnail: member.user.displayAvatarURL({ dynamic: true, size: 512 }),
        fields: [
            { name: 'ID', value: member.id, inline: true },
            { name: 'Nickname', value: member.nickname || 'None', inline: true },
            { name: 'Bot', value: member.user.bot ? 'Yes' : 'No', inline: true },
            { name: 'Account Created', value: `<t:${created}:f> (<t:${created}:R>)`, inline: false },
            { name: 'Joined Server', value: `<t:${joined}:f> (<t:${joined}:R>)`, inline: false },
            { name: 'Roles', value: roles, inline: false }
        ]
    });
}

module.exports = {
    name: 'userinfo',
    description: 'Show information about a user',
    data: new SlashCommandBuilder()
        .setName('userinfo')
        .setDescription('Show information about a user')
        .addUserOption((opt) => opt.setName('user').setDescription('Target member')),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user') || interaction.user;
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        if (!member) return interaction.reply({ embeds: [errorEmbed('Member not found.')], ephemeral: true });
        return interaction.reply({ embeds: [buildUserInfo(member)] });
    },

    async executePrefix(message, args) {
        const member = args[0] ? await resolveMember(message.guild, args[0]) : message.member;
        if (!member) return message.reply({ embeds: [errorEmbed('Member not found.')] });
        return message.reply({ embeds: [buildUserInfo(member)] });
    }
};
