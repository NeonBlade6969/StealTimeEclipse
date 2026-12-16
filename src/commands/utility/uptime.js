const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

function formatUptime(ms) {
    const sec = Math.floor(ms / 1000) % 60;
    const min = Math.floor(ms / (1000 * 60)) % 60;
    const hrs = Math.floor(ms / (1000 * 60 * 60)) % 24;
    const days = Math.floor(ms / (1000 * 60 * 60 * 24));
    return `${days}d ${hrs}h ${min}m ${sec}s`;
}

module.exports = {
    name: 'uptime',
    description: 'Show how long the bot has been online',
    data: new SlashCommandBuilder()
        .setName('uptime')
        .setDescription('Show how long the bot has been online'),

    async executeSlash(interaction, client) {
        const embed = createEmbed({
            title: '⏱️ Bot Uptime',
            description: `Online for **${formatUptime(client.uptime || 0)}**`,
            color: config.colors.info
        });
        return replyAuto(interaction, { embeds: [embed] }, 15000);
    },

    async executePrefix(message, args, client) {
        const embed = createEmbed({
            title: '⏱️ Bot Uptime',
            description: `Online for **${formatUptime(client.uptime || 0)}**`,
            color: config.colors.info
        });
        return replyAuto(message, { embeds: [embed] }, 15000);
    }
};
