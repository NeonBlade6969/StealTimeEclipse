const crypto = require('crypto');
const { readJson, writeJson } = require('./storage');
const { createEmbed } = require('./embeds');
const config = require('../config');

const ROBLOX_FILE = 'roblox.json';
const DAY_MS = 24 * 60 * 60 * 1000;

function getRobloxData() {
    const data = readJson(ROBLOX_FILE, { codes: {}, users: {}, links: {} });
    if (!data.codes) data.codes = {};
    if (!data.users) data.users = {};
    if (!data.links) data.links = {};
    return data;
}

function saveRobloxData(data) {
    writeJson(ROBLOX_FILE, data);
}

function generateDailyCode(discordId, discordTag) {
    const data = getRobloxData();
    const userRecord = data.users[discordId] || {
        lastClaimAt: 0,
        firstRedeemed: false,
        robloxUserId: null,
        robloxUsername: null
    };

    const now = Date.now();
    if (userRecord.lastClaimAt && now - userRecord.lastClaimAt < DAY_MS) {
        const nextClaimUnix = Math.floor((userRecord.lastClaimAt + DAY_MS) / 1000);
        return { cooldown: true, nextClaimUnix };
    }

    const codeId = crypto.randomBytes(3).toString('hex').toUpperCase();
    const code = `STE-DAILY-${codeId}`;
    const rewardTime = Math.floor(Math.random() * (5000 - 300 + 1)) + 300;

    data.codes[code] = {
        code,
        discordId,
        discordTag,
        rewardTime,
        redeemed: false,
        createdAt: now
    };
    userRecord.lastClaimAt = now;
    data.users[discordId] = userRecord;
    saveRobloxData(data);

    return { cooldown: false, code, rewardTime };
}

function redeemDailyCode(codeInput, robloxUserId, robloxUsername, robloxDisplayName) {
    const code = String(codeInput || '').trim().toUpperCase();
    const data = getRobloxData();
    const entry = data.codes[code];

    if (!entry) {
        return { ok: false, error: 'Invalid daily code.' };
    }
    if (entry.redeemed) {
        return { ok: false, error: 'This code has already been redeemed.' };
    }

    const discordId = entry.discordId;
    const userRecord = data.users[discordId] || {
        lastClaimAt: entry.createdAt,
        firstRedeemed: false,
        robloxUserId: null,
        robloxUsername: null
    };

    const rbxId = String(robloxUserId);
    if (userRecord.robloxUserId && userRecord.robloxUserId !== rbxId) {
        return { ok: false, error: 'This Discord account is already linked to a different Roblox account.' };
    }

    const existingDiscordForRoblox = data.links[rbxId];
    if (existingDiscordForRoblox && existingDiscordForRoblox !== discordId) {
        return { ok: false, error: 'This Roblox account is already linked to another Discord account.' };
    }

    const isFirstTime = !userRecord.firstRedeemed;
    entry.redeemed = true;
    entry.redeemedAt = Date.now();
    entry.robloxUserId = rbxId;
    entry.robloxUsername = robloxUsername;

    userRecord.firstRedeemed = true;
    userRecord.robloxUserId = rbxId;
    userRecord.robloxUsername = robloxUsername;
    userRecord.robloxDisplayName = robloxDisplayName || robloxUsername;

    data.users[discordId] = userRecord;
    data.links[rbxId] = discordId;
    saveRobloxData(data);

    return {
        ok: true,
        rewardTime: entry.rewardTime,
        firstTime: isFirstTime,
        chatTag: isFirstTime ? 'Community Member' : null,
        discordId,
        discordTag: entry.discordTag
    };
}

function resetDailyReward(targetDiscordId = null) {
    const data = getRobloxData();
    if (targetDiscordId) {
        if (!data.users[targetDiscordId]) return false;
        data.users[targetDiscordId].lastClaimAt = 0;
        saveRobloxData(data);
        return true;
    }

    for (const id of Object.keys(data.users)) {
        data.users[id].lastClaimAt = 0;
    }
    saveRobloxData(data);
    return true;
}

function unlinkRobloxAccount(discordId) {
    const data = getRobloxData();
    const userRecord = data.users[discordId];
    if (!userRecord || !userRecord.robloxUserId) return false;

    delete data.links[userRecord.robloxUserId];
    userRecord.robloxUserId = null;
    userRecord.robloxUsername = null;
    userRecord.robloxDisplayName = null;
    data.users[discordId] = userRecord;
    saveRobloxData(data);
    return true;
}

function getDiscordIdByRoblox(robloxUserId) {
    const data = getRobloxData();
    return data.links[String(robloxUserId)] || null;
}

function getRarityVisuals(chanceNum) {
    if (chanceNum >= 1000000000) {
        return { star: '✴️', color: 0x22c55e };
    }
    if (chanceNum >= 100000000) {
        return { star: '💠', color: 0x2563eb };
    }
    if (chanceNum >= 1000000) {
        return { star: '🌟', color: 0x8b5cf6 };
    }
    return { star: '✦', color: 0x3b82f6 };
}

async function sendSwordDropEmbed(client, payload) {
    const channel = client.channels.cache.get(config.swordDropChannelId) ||
        await client.channels.fetch(config.swordDropChannelId).catch(() => null);
    if (!channel) {
        return { ok: false, error: 'Sword drop channel not found.' };
    }

    const username = payload.robloxUsername || 'Unknown';
    const displayName = payload.robloxDisplayName || username;
    const playerLabel = displayName !== username ? `${displayName}(@${username})` : username;

    const chanceNum = Number(String(payload.chance || '0').replace(/,/g, '')) || 0;
    const formattedChance = chanceNum > 0 ? chanceNum.toLocaleString('en-US') : String(payload.chance || 'Unknown');
    const visuals = getRarityVisuals(chanceNum);
    const color = payload.rarityColor ? parseInt(String(payload.rarityColor).replace('#', ''), 16) || visuals.color : visuals.color;

    const quoteLine = payload.customMessage
        ? `> **${playerLabel}** ${payload.customMessage}`
        : `> **${playerLabel}** HAS FOUND **${payload.swordName}**, CHANCE OF **1 IN ${formattedChance}**`;

    const unix = Math.floor(Date.now() / 1000);
    const fields = [
        { name: 'Case', value: String(payload.caseName || 'Unknown'), inline: true },
        { name: 'Rarity', value: String(payload.rarity || 'Unknown'), inline: true }
    ];
    if (payload.variant) {
        fields.push({ name: 'Variant', value: String(payload.variant), inline: true });
    }
    if (payload.serial !== undefined && payload.serial !== null && payload.serial !== '') {
        fields.push({ name: 'Serial', value: `#${payload.serial}`, inline: true });
    }
    if (payload.exists !== undefined && payload.exists !== null) {
        fields.push({ name: 'Exists', value: String(payload.exists), inline: true });
    }
    fields.push(
        { name: 'Time', value: String(payload.timeAmount ?? '0'), inline: true },
        { name: 'Time Discovered', value: `<t:${unix}:R>`, inline: true }
    );

    const linkedDiscordId = payload.robloxUserId ? getDiscordIdByRoblox(payload.robloxUserId) : null;
    if (linkedDiscordId) {
        fields.push({ name: 'Discord', value: `<@${linkedDiscordId}>`, inline: true });
    }

    const embed = createEmbed({
        title: `${visuals.star} ${playerLabel}`,
        description: quoteLine,
        color,
        fields
    });

    await channel.send({ embeds: [embed] });
    return { ok: true };
}

module.exports = {
    generateDailyCode,
    redeemDailyCode,
    resetDailyReward,
    unlinkRobloxAccount,
    getDiscordIdByRoblox,
    sendSwordDropEmbed
};
