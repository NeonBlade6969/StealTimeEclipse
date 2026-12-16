const { EmbedBuilder } = require('discord.js');
const config = require('../config');

function createEmbed({ title, description, color = config.colors.primary, fields = [], footer, thumbnail, image, author }) {
    const embed = new EmbedBuilder()
        .setColor(color)
        .setTimestamp();

    if (author) embed.setAuthor(author);
    if (title) embed.setTitle(title);
    if (description) embed.setDescription(description);
    if (fields.length > 0) embed.addFields(fields);
    if (thumbnail) embed.setThumbnail(thumbnail);
    if (image) embed.setImage(image);
    embed.setFooter({ text: footer || config.botName });

    return embed;
}

function errorEmbed(message) {
    return createEmbed({
        title: 'Error',
        description: message,
        color: config.colors.danger
    });
}

function successEmbed(title, message) {
    return createEmbed({
        title,
        description: message,
        color: config.colors.success
    });
}

async function replyAuto(source, payload, deleteMs = 0) {
    const isInteraction = typeof source.isChatInputCommand === 'function' || typeof source.isButton === 'function';
    if (isInteraction) {
        const msg = source.replied || source.deferred
            ? await source.followUp({ ...payload, fetchReply: true }).catch(() => null)
            : await source.reply({ ...payload, fetchReply: true }).catch(() => null);
        if (deleteMs > 0 && msg && !payload.ephemeral) {
            setTimeout(() => source.deleteReply().catch(() => {}), deleteMs);
        }
        return msg;
    }

    const sent = await source.reply(payload).catch(() => null);
    if (deleteMs > 0) {
        setTimeout(() => {
            if (sent) sent.delete().catch(() => {});
            source.delete().catch(() => {});
        }, deleteMs);
    }
    return sent;
}

module.exports = {
    createEmbed,
    errorEmbed,
    successEmbed,
    replyAuto
};
