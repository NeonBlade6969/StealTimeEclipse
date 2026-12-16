const { readJson, writeJson } = require('./storage');
const { createEmbed, errorEmbed } = require('./embeds');
const config = require('../config');

const LOG_FILE = 'modlogs.json';

function addModLog(guildId, entry) {
    const data = readJson(LOG_FILE, {});
    if (!data[guildId]) {
        data[guildId] = [];
    }
    const record = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        ...entry
    };
    data[guildId].unshift(record);
    writeJson(LOG_FILE, data);
    return record;
}

function getModLogs(guildId, type, moderatorQuery = null) {
    const data = readJson(LOG_FILE, {});
    const guildLogs = data[guildId] || [];
    let filtered = guildLogs.filter((log) => log.type === type);

    if (moderatorQuery) {
        const cleanQuery = moderatorQuery.replace(/[<@!>]/g, '').toLowerCase();
        filtered = filtered.filter((log) =>
            log.moderatorId === cleanQuery ||
            (log.moderatorTag && log.moderatorTag.toLowerCase().includes(cleanQuery)) ||
            (log.moderatorUsername && log.moderatorUsername.toLowerCase().includes(cleanQuery)) ||
            (log.moderatorDisplayName && log.moderatorDisplayName.toLowerCase().includes(cleanQuery))
        );
    }

    return filtered;
}

function getUserWarnings(guildId, userId) {
    const data = readJson(LOG_FILE, {});
    const guildLogs = data[guildId] || [];
    return guildLogs.filter((log) => log.type === 'warning' && log.targetId === userId);
}

function clearUserWarnings(guildId, userId) {
    const data = readJson(LOG_FILE, {});
    const guildLogs = data[guildId] || [];
    const beforeCount = guildLogs.length;
    data[guildId] = guildLogs.filter((log) => !(log.type === 'warning' && log.targetId === userId));
    writeJson(LOG_FILE, data);
    return beforeCount - data[guildId].length;
}

function buildLogsEmbed(typeLabel, logs, moderatorQuery = null) {
    if (logs.length === 0) {
        const suffix = moderatorQuery ? ` by **${moderatorQuery}**` : '';
        return errorEmbed(`No ${typeLabel.toLowerCase()} logs found${suffix}.`);
    }

    const recent = logs.slice(0, 10);
    const lines = recent.map((log, index) => {
        const unix = Math.floor(log.timestamp / 1000);
        const durationText = log.duration ? ` | Duration: **${log.duration}**` : '';
        return [
            `**${index + 1}.** <@${log.targetId}> (\`${log.targetTag || log.targetId}\`)`,
            `Reason: ${log.reason || 'No reason provided'}${durationText}`,
            `By: <@${log.moderatorId}> (\`${log.moderatorTag || log.moderatorId}\`) • <t:${unix}:f> (<t:${unix}:R>)`
        ].join('\n');
    });

    const title = moderatorQuery
        ? `${typeLabel} Logs — Moderator: ${moderatorQuery}`
        : `Recent ${typeLabel} Logs`;

    return createEmbed({
        title,
        description: lines.join('\n\n'),
        color: config.colors.info,
        footer: `Showing ${recent.length} of ${logs.length} total ${typeLabel.toLowerCase()}s`
    });
}

function parseDuration(input) {
    if (!input) return null;
    const match = String(input).trim().match(/^(\d+)(s|m|h|d|w)$/i);
    if (!match) return null;
    const value = parseInt(match[1], 10);
    const unit = match[2].toLowerCase();
    const multipliers = {
        s: 1000,
        m: 60 * 1000,
        h: 60 * 60 * 1000,
        d: 24 * 60 * 60 * 1000,
        w: 7 * 24 * 60 * 60 * 1000
    };
    const ms = value * multipliers[unit];
    const maxTimeout = 28 * 24 * 60 * 60 * 1000;
    if (ms <= 0 || ms > maxTimeout) return null;
    return { ms, label: `${value}${unit}` };
}

async function resolveMember(guild, input) {
    if (!input) return null;
    const id = input.replace(/[<@!>]/g, '');
    if (/^\d{17,20}$/.test(id)) {
        try {
            return await guild.members.fetch(id);
        } catch {
            return null;
        }
    }
    const members = await guild.members.fetch({ query: input, limit: 1 }).catch(() => null);
    return members ? members.first() || null : null;
}

module.exports = {
    addModLog,
    getModLogs,
    getUserWarnings,
    clearUserWarnings,
    buildLogsEmbed,
    parseDuration,
    resolveMember
};
