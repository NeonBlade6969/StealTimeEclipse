const { SlashCommandBuilder } = require('discord.js');
const { readJson } = require('../../utils/storage');
const { resolveMember } = require('../../utils/moderation');
const { createEmbed, errorEmbed } = require('../../utils/embeds');
const config = require('../../config');

function buildInvitesEmbed(guildId, user) {
    const data = readJson('invites.json', {});
    const count = data[guildId]?.[user.id]?.count || 0;
    return createEmbed({
        title: `Invites — ${user.tag}`,
        description: `${user} has invited **${count}** member(s) to the server.`,
        color: config.colors.info,
        thumbnail: user.displayAvatarURL({ dynamic: true })
    });
}

module.exports = {
    name: 'invites',
    description: 'Check how many members a user has invited',
    data: new SlashCommandBuilder()
        .setName('invites')
        .setDescription('Check how many members a user has invited')
        .addUserOption((opt) => opt.setName('user').setDescription('Target user')),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user') || interaction.user;
        return interaction.reply({ embeds: [buildInvitesEmbed(interaction.guild.id, user)] });
    },

    async executePrefix(message, args) {
        let user = message.author;
        if (args[0]) {
            const member = await resolveMember(message.guild, args[0]);
            if (!member) return message.reply({ embeds: [errorEmbed('User not found.')] });
            user = member.user;
        }
        return message.reply({ embeds: [buildInvitesEmbed(message.guild.id, user)] });
    }
};
