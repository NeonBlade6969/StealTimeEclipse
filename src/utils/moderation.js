const { readJson, writeJson } = require('./storage');
const { createEmbed, errorEmbed } = require('./embeds');
const config = require('../config');

const LOG_FILE = 'modlogs.json';

function addModLog(guildId, entry) {
    const data = readJson(LOG_FILE, {});
    if (!data[guildId]) {
        data[guildId] = [];
    }
    const maxCase = data[guildId].reduce((max, item) => {
        const num = Number(item.caseId) || 0;
        return num > max ? num : max;
    }, 0);
    const record = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        caseId: maxCase + 1,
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
    let filtered = type ? guildLogs.filter((log) => log.type === type) : guildLogs;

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

function getCaseById(guildId, caseQuery) {
    const data = readJson(LOG_FILE, {});
    const guildLogs = data[guildId] || [];
    const str = String(caseQuery).replace(/^#/, '');
    return guildLogs.find((log) => String(log.caseId) === str || log.id === str) || null;
}

function updateCaseReason(guildId, caseQuery, newReason) {
    const data = readJson(LOG_FILE, {});
    const guildLogs = data[guildId] || [];
    const str = String(caseQuery).replace(/^#/, '');
    const target = guildLogs.find((log) => String(log.caseId) === str || log.id === str);
    if (!target) return null;
    target.reason = newReason;
    writeJson(LOG_FILE, data);
    return target;
}

function getModStats(guildId, moderatorQuery = null) {
    const logs = getModLogs(guildId, null, moderatorQuery);
    const counts = { ban: 0, tempban: 0, kick: 0, timeout: 0, warning: 0, quarantine: 0, strike: 0, total: logs.length };
    for (const log of logs) {
        if (counts[log.type] !== undefined) counts[log.type] += 1;
    }
    return counts;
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

async function sendModLogToChannel(guild, embed) {
    const guilds = readJson('guilds.json', {});
    const channelId = guilds[guild.id]?.modLogChannelId;
    if (!channelId) return;
    const channel = guild.channels.cache.get(channelId);
    if (channel) {
        await channel.send({ embeds: [embed] }).catch(() => {});
    }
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
        const caseLabel = log.caseId ? `Case #${log.caseId} • ` : '';
        return [
            `**${index + 1}.** ${caseLabel}<@${log.targetId}> (\`${log.targetTag || log.targetId}\`)`,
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

function parseDuration(input, maxMs = 28 * 24 * 60 * 60 * 1000) {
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
    if (ms <= 0 || ms > maxMs) return null;
    return { ms, label: `${value}${unit}` };
}

function parseColorInput(input) {
    if (!input) return null;
    const trimmed = String(input).trim();
    const hex = trimmed.replace(/^#/, '');
    if (/^[0-9a-fA-F]{6}$/.test(hex)) {
        return parseInt(hex, 16);
    }
    const rgbMatch = trimmed.match(/^(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})$/);
    if (rgbMatch) {
        const r = Math.min(255, parseInt(rgbMatch[1], 10));
        const g = Math.min(255, parseInt(rgbMatch[2], 10));
        const b = Math.min(255, parseInt(rgbMatch[3], 10));
        return (r << 16) + (g << 8) + b;
    }
    return null;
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
    getCaseById,
    updateCaseReason,
    getModStats,
    getUserWarnings,
    clearUserWarnings,
    sendModLogToChannel,
    buildLogsEmbed,
    parseDuration,
    parseColorInput,
    resolveMember
};
