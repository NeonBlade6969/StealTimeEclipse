const { Events } = require('discord.js');
const config = require('../config');
const { errorEmbed } = require('../utils/embeds');

module.exports = {
    name: Events.MessageCreate,
    async execute(message, client) {
        if (message.author.bot || !message.guild) return;
        if (!message.content.startsWith(config.prefix)) return;

        const args = message.content.slice(config.prefix.length).trim().split(/\s+/);
        const commandName = args.shift()?.toLowerCase();
        if (!commandName) return;

        const resolvedName = client.aliases.get(commandName) || commandName;
        const command = client.commands.get(resolvedName);
        if (!command || !command.executePrefix) return;

        try {
            await command.executePrefix(message, args, client);
        } catch (error) {
            console.error(`Error in prefix command ${resolvedName}:`, error);
            await message.reply({ embeds: [errorEmbed('An unexpected error occurred while running that command.')] }).catch(() => {});
        }
    }
};
