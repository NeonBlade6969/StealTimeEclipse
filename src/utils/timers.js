const { readJson, writeJson } = require('./storage');
const { createEmbed } = require('./embeds');
const config = require('../config');

const TIMERS_FILE = 'timers.json';

function addTimer(entry) {
    const timers = readJson(TIMERS_FILE, []);
    const record = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...entry
    };
    timers.push(record);
    writeJson(TIMERS_FILE, timers);
    return record;
}

async function processTimers(client) {
    const timers = readJson(TIMERS_FILE, []);
    if (!Array.isArray(timers) || timers.length === 0) return;

    const now = Date.now();
    const remaining = [];

    for (const timer of timers) {
        if (timer.expiresAt > now) {
            remaining.push(timer);
            continue;
        }

        try {
            if (timer.type === 'tempban') {
                const guild = client.guilds.cache.get(timer.guildId);
                if (guild) {
                    await guild.members.unban(timer.userId, 'Temporary ban expired').catch(() => {});
                }
            } else if (timer.type === 'temprole') {
                const guild = client.guilds.cache.get(timer.guildId);
                if (guild) {
                    const member = await guild.members.fetch(timer.userId).catch(() => null);
                    if (member) {
                        await member.roles.remove(timer.roleId, 'Temporary role expired').catch(() => {});
                    }
                }
            } else if (timer.type === 'remind') {
                const channel = client.channels.cache.get(timer.channelId);
                if (channel) {
                    await channel.send({
                        content: `<@${timer.userId}>`,
                        embeds: [
                            createEmbed({
                                title: 'Reminder',
                                description: timer.message,
                                color: config.colors.info
                            })
                        ]
                    }).catch(() => {});
                }
            } else if (timer.type === 'tempvc') {
                const guild = client.guilds.cache.get(timer.guildId);
                const channel = guild?.channels.cache.get(timer.channelId);
                if (channel) {
                    await channel.delete('Temporary voice channel duration expired').catch(() => {});
                }
            }
        } catch (error) {
            console.error('Timer processing error:', error);
        }
    }

    writeJson(TIMERS_FILE, remaining);
}

function startTimerLoop(client) {
    setInterval(() => {
        processTimers(client).catch(() => {});
    }, 10000);
}

module.exports = {
    addTimer,
    processTimers,
    startTimerLoop
};
