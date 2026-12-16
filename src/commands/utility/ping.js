const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
    name: 'ping',
    description: 'Check the bot\'s latency',
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Check the bot\'s latency'),

    async executeSlash(interaction, client) {
        const embed = createEmbed({
            title: '🏓 Pong!',
            description: `WebSocket Ping: **${client.ws.ping}ms**`,
            color: config.colors.info
        });
        return replyAuto(interaction, { embeds: [embed] }, 15000);
    },

    async executePrefix(message, args, client) {
        const embed = createEmbed({
            title: '🏓 Pong!',
            description: `WebSocket Ping: **${client.ws.ping}ms**`,
            color: config.colors.info
        });
        return replyAuto(message, { embeds: [embed] }, 15000);
    }
};
