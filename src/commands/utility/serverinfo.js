const { SlashCommandBuilder } = require('discord.js');
const { createEmbed } = require('../../utils/embeds');
const config = require('../../config');

function buildServerInfo(guild) {
    const created = Math.floor(guild.createdTimestamp / 1000);
    return createEmbed({
        title: guild.name,
        color: config.colors.primary,
        thumbnail: guild.iconURL({ dynamic: true, size: 512 }),
        fields: [
            { name: 'Owner', value: `<@${guild.ownerId}>`, inline: true },
            { name: 'Members', value: String(guild.memberCount), inline: true },
            { name: 'Channels', value: String(guild.channels.cache.size), inline: true },
            { name: 'Roles', value: String(guild.roles.cache.size), inline: true },
            { name: 'Boost Level', value: `Tier ${guild.premiumTier} (${guild.premiumSubscriptionCount || 0} boosts)`, inline: true },
            { name: 'Created', value: `<t:${created}:R>`, inline: true }
        ],
        footer: `Server ID: ${guild.id}`
    });
}

module.exports = {
    name: 'serverinfo',
    aliases: ['servernfo'],
    description: 'Display server statistics and information',
    data: new SlashCommandBuilder()
        .setName('serverinfo')
        .setDescription('Display server statistics and information'),

    async executeSlash(interaction) {
        return interaction.reply({ embeds: [buildServerInfo(interaction.guild)] });
    },

    async executePrefix(message) {
        return message.reply({ embeds: [buildServerInfo(message.guild)] });
    }
};
