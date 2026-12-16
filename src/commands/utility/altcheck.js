const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { resolveMember } = require('../../utils/moderation');
const { createEmbed, errorEmbed } = require('../../utils/embeds');
const config = require('../../config');

function buildAltCheck(member, client) {
    const ageDays = Math.floor((Date.now() - member.user.createdTimestamp) / (1000 * 60 * 60 * 24));
    const hasCustomAvatar = Boolean(member.user.avatar);
    const mutualGuilds = client.guilds.cache.filter((g) => g.members.cache.has(member.id)).size;

    const flags = [];
    if (ageDays < 7) flags.push('Account younger than 7 days');
    else if (ageDays < 30) flags.push('Account younger than 30 days');
    if (!hasCustomAvatar) flags.push('Default Discord avatar');

    const risk = flags.length >= 2 ? 'HIGH' : flags.length === 1 ? 'MEDIUM' : 'LOW';
    const color = risk === 'HIGH' ? config.colors.danger : risk === 'MEDIUM' ? config.colors.warning : config.colors.success;

    return createEmbed({
        title: `Alt Check — ${member.user.tag}`,
        color,
        thumbnail: member.user.displayAvatarURL({ dynamic: true }),
        fields: [
            { name: 'Risk Level', value: `**${risk}**`, inline: true },
            { name: 'Account Age', value: `${ageDays} day(s)`, inline: true },
            { name: 'Custom Avatar', value: hasCustomAvatar ? 'Yes' : 'No', inline: true },
            { name: 'Mutual Servers (with bot)', value: String(mutualGuilds), inline: true },
            { name: 'Flags', value: flags.length > 0 ? flags.join('\n') : 'None', inline: false }
        ]
    });
}

module.exports = {
    name: 'altcheck',
    description: 'Inspect a member\'s account age and profile for suspected alt behavior',
    data: new SlashCommandBuilder()
        .setName('altcheck')
        .setDescription('Inspect a member\'s account age and profile for suspected alt behavior')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption((opt) => opt.setName('user').setDescription('Member to inspect').setRequired(true)),

    async executeSlash(interaction, client) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return interaction.reply({ embeds: [errorEmbed('You need the **Moderate Members** permission.')], ephemeral: true });
        }
        const user = interaction.options.getUser('user', true);
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        if (!member) return interaction.reply({ embeds: [errorEmbed('Member not found.')], ephemeral: true });
        return interaction.reply({ embeds: [buildAltCheck(member, client)] });
    },

    async executePrefix(message, args, client) {
        if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return message.reply({ embeds: [errorEmbed('You need the **Moderate Members** permission.')] });
        }
        if (!args[0]) return message.reply({ embeds: [errorEmbed('Usage: `!altcheck <@user>`')] });
        const member = await resolveMember(message.guild, args[0]);
        if (!member) return message.reply({ embeds: [errorEmbed('Member not found.')] });
        return message.reply({ embeds: [buildAltCheck(member, client)] });
    }
};
