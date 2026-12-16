const { SlashCommandBuilder } = require('discord.js');
const { resolveMember } = require('../../utils/moderation');
const { createEmbed, errorEmbed } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
    name: 'avatar',
    description: 'Show a user\'s full-size avatar',
    data: new SlashCommandBuilder()
        .setName('avatar')
        .setDescription('Show a user\'s full-size avatar')
        .addUserOption((opt) => opt.setName('user').setDescription('Target user')),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user') || interaction.user;
        return interaction.reply({
            embeds: [createEmbed({ title: `${user.tag}'s Avatar`, image: user.displayAvatarURL({ dynamic: true, size: 1024 }), color: config.colors.primary })]
        });
    },

    async executePrefix(message, args) {
        let user = message.author;
        if (args[0]) {
            const member = await resolveMember(message.guild, args[0]);
            if (!member) return message.reply({ embeds: [errorEmbed('User not found.')] });
            user = member.user;
        }
        return message.reply({
            embeds: [createEmbed({ title: `${user.tag}'s Avatar`, image: user.displayAvatarURL({ dynamic: true, size: 1024 }), color: config.colors.primary })]
        });
    }
};
