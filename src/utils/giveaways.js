const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { readJson, writeJson } = require('./storage');
const { createEmbed, errorEmbed, successEmbed } = require('./embeds');
const config = require('../config');

const GIVEAWAYS_FILE = 'giveaways.json';

function getGiveaways() {
    return readJson(GIVEAWAYS_FILE, {});
}

function saveGiveaways(data) {
    writeJson(GIVEAWAYS_FILE, data);
}

function pickWinners(entries, count) {
    const pool = [...new Set(entries)];
    const winners = [];
    while (winners.length < count && pool.length > 0) {
        const idx = Math.floor(Math.random() * pool.length);
        winners.push(pool.splice(idx, 1)[0]);
    }
    return winners;
}

async function createGiveaway(channel, hostId, prize, winnerCount, durationMs) {
    const endsAt = Date.now() + durationMs;
    const unix = Math.floor(endsAt / 1000);

    const embed = createEmbed({
        title: `🎉 ${prize}`,
        description: [
            `Click **Enter Giveaway** below to join!`,
            `**Winners:** ${winnerCount}`,
            `**Hosted by:** <@${hostId}>`,
            `**Ends:** <t:${unix}:R> (<t:${unix}:f>)`
        ].join('\n'),
        color: config.colors.primary,
        footer: 'Entries: 0'
    });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('giveaway_enter')
            .setLabel('Enter Giveaway (0)')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🎉')
    );

    const msg = await channel.send({ embeds: [embed], components: [row] });
    const data = getGiveaways();
    data[msg.id] = {
        messageId: msg.id,
        channelId: channel.id,
        guildId: channel.guild.id,
        hostId,
        prize,
        winnerCount,
        endsAt,
        ended: false,
        entries: [],
        winners: []
    };
    saveGiveaways(data);
    return msg;
}

async function handleGiveawayEnter(interaction) {
    const data = getGiveaways();
    const gw = data[interaction.message.id];
    if (!gw || gw.ended) {
        return interaction.reply({ embeds: [errorEmbed('This giveaway has already ended.')], ephemeral: true });
    }

    if (gw.entries.includes(interaction.user.id)) {
        gw.entries = gw.entries.filter((id) => id !== interaction.user.id);
        saveGiveaways(data);
        await updateGiveawayMessage(interaction.message, gw);
        return interaction.reply({ embeds: [successEmbed('Left Giveaway', 'Your entry has been removed.')], ephemeral: true });
    }

    gw.entries.push(interaction.user.id);
    saveGiveaways(data);
    await updateGiveawayMessage(interaction.message, gw);
    return interaction.reply({ embeds: [successEmbed('Entered!', `You entered the giveaway for **${gw.prize}**!`)], ephemeral: true });
}

async function updateGiveawayMessage(message, gw) {
    const unix = Math.floor(gw.endsAt / 1000);
    const embed = createEmbed({
        title: `🎉 ${gw.prize}`,
        description: [
            `Click **Enter Giveaway** below to join!`,
            `**Winners:** ${gw.winnerCount}`,
            `**Hosted by:** <@${gw.hostId}>`,
            `**Ends:** <t:${unix}:R> (<t:${unix}:f>)`
        ].join('\n'),
        color: config.colors.primary,
        footer: `Entries: ${gw.entries.length}`
    });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('giveaway_enter')
            .setLabel(`Enter Giveaway (${gw.entries.length})`)
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🎉')
    );

    await message.edit({ embeds: [embed], components: [row] }).catch(() => {});
}

async function endGiveaway(client, messageId) {
    const data = getGiveaways();
    const gw = data[messageId];
    if (!gw || gw.ended) return null;

    gw.ended = true;
    const winners = pickWinners(gw.entries, gw.winnerCount);
    gw.winners = winners;
    saveGiveaways(data);

    const channel = client.channels.cache.get(gw.channelId);
    if (!channel) return gw;

    const msg = await channel.messages.fetch(gw.messageId).catch(() => null);
    const winnerText = winners.length > 0 ? winners.map((id) => `<@${id}>`).join(', ') : 'No valid entries';

    if (msg) {
        const endedEmbed = createEmbed({
            title: `🎉 ${gw.prize} (Ended)`,
            description: [
                `**Winner(s):** ${winnerText}`,
                `**Hosted by:** <@${gw.hostId}>`,
                `**Total Entries:** ${gw.entries.length}`
            ].join('\n'),
            color: config.colors.success
        });
        await msg.edit({ embeds: [endedEmbed], components: [] }).catch(() => {});
    }

    if (winners.length > 0) {
        await channel.send({ content: `🎉 Congratulations ${winnerText}! You won **${gw.prize}**!` }).catch(() => {});
    } else {
        await channel.send({ content: `Giveaway for **${gw.prize}** ended with no entries.` }).catch(() => {});
    }

    return gw;
}

async function rerollGiveaway(client, messageId) {
    const data = getGiveaways();
    const gw = data[messageId];
    if (!gw) return { error: 'Giveaway not found.' };
    if (!gw.ended) return { error: 'That giveaway has not ended yet. Use `!endnow` first.' };
    if (gw.entries.length === 0) return { error: 'No entries to reroll.' };

    const winners = pickWinners(gw.entries, gw.winnerCount);
    gw.winners = winners;
    saveGiveaways(data);

    const channel = client.channels.cache.get(gw.channelId);
    const winnerText = winners.map((id) => `<@${id}>`).join(', ');
    if (channel) {
        await channel.send({ content: `🎉 **Reroll!** New winner(s) for **${gw.prize}**: ${winnerText}!` }).catch(() => {});
    }

    return { winners, prize: gw.prize };
}

function startGiveawayLoop(client) {
    setInterval(async () => {
        const data = getGiveaways();
        const now = Date.now();
        for (const id of Object.keys(data)) {
            if (!data[id].ended && data[id].endsAt <= now) {
                await endGiveaway(client, id).catch(() => {});
            }
        }
    }, 10000);
}

module.exports = {
    getGiveaways,
    createGiveaway,
    handleGiveawayEnter,
    endGiveaway,
    rerollGiveaway,
    startGiveawayLoop
};
