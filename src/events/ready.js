const { Events, REST, Routes, ActivityType } = require('discord.js');
const config = require('../config');

module.exports = {
    name: Events.ClientReady,
    once: true,
    async execute(client) {
        console.log(`${config.botName} logged in as ${client.user.tag}`);

        client.user.setActivity(`${config.prefix}help | /help`, { type: ActivityType.Watching });

        if (config.clientId && config.token && client.slashData.length > 0) {
            const rest = new REST({ version: '10' }).setToken(config.token);
            try {
                await rest.put(Routes.applicationCommands(config.clientId), {
                    body: client.slashData
                });
                console.log(`Registered ${client.slashData.length} global slash commands.`);
            } catch (error) {
                console.error('Failed to register slash commands:', error);
            }
        }
    }
};
