const { Events, REST, Routes, ActivityType } = require('discord.js');
const config = require('../config');
const { startTimerLoop } = require('../utils/timers');
const { startGiveawayLoop } = require('../utils/giveaways');
const { startApiServer } = require('../server/api');

module.exports = {
    name: Events.ClientReady,
    once: true,
    async execute(client) {
        console.log(`${config.botName} logged in as ${client.user.tag}`);

        client.user.setActivity(`${config.prefix}help | /help`, { type: ActivityType.Watching });

        for (const guild of client.guilds.cache.values()) {
            const invites = await guild.invites.fetch().catch(() => null);
            if (invites) {
                client.inviteCache.set(guild.id, new Map(invites.map((inv) => [inv.code, inv.uses || 0])));
            }
        }

        startTimerLoop(client);
        startGiveawayLoop(client);
        startApiServer(client);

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
