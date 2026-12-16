const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { readJson } = require('../../utils/storage');
const { resolveMember } = require('../../utils/moderation');
const { createEmbed, errorEmbed } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
    name: 'notes',
    description: 'View all internal staff notes saved on a member',
    data: new SlashCommandBuilder()
        .setName('notes')
        .setDescription('View all internal staff notes saved on a member')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption((opt) => opt.setName('user').setDescription('Target member').setRequired(true)),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return interaction.reply({ embeds: [errorEmbed('You need the **Moderate Members** permission to view staff notes.')], ephemeral: true });
        }
        const user = interaction.options.getUser('user', true);
        const data = readJson('notes.json', {});
        const list = data[interaction.guild.id]?.[user.id] || [];
        if (list.length === 0) {
            return interaction.reply({ embeds: [errorEmbed(`No staff notes found for ${user}.`)], ephemeral: true });
        }
        const lines = list.slice(0, 10).map((n, i) => `**${i + 1}.** ${n.text}\nBy: <@${n.authorId}> • <t:${Math.floor(n.timestamp / 1000)}:R>`);
        return interaction.reply({
            embeds: [createEmbed({ title: `Staff Notes — ${user.tag}`, description: lines.join('\n\n'), color: config.colors.info })],
            ephemeral: true
        });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return message.reply({ embeds: [errorEmbed('You need the **Moderate Members** permission to view staff notes.')] });
        }
        if (!args[0]) return message.reply({ embeds: [errorEmbed('Usage: `!notes <@user>`')] });
        const member = await resolveMember(message.guild, args[0]);
        if (!member) return message.reply({ embeds: [errorEmbed('Could not find that member.')] });

        const data = readJson('notes.json', {});
        const list = data[message.guild.id]?.[member.id] || [];
        if (list.length === 0) {
            return message.reply({ embeds: [errorEmbed(`No staff notes found for ${member}.`)] });
        }
        const lines = list.slice(0, 10).map((n, i) => `**${i + 1}.** ${n.text}\nBy: <@${n.authorId}> • <t:${Math.floor(n.timestamp / 1000)}:R>`);
        return message.reply({
            embeds: [createEmbed({ title: `Staff Notes — ${member.user.tag}`, description: lines.join('\n\n'), color: config.colors.info })]
        });
    }
};
