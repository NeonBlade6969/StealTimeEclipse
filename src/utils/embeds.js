const { EmbedBuilder } = require('discord.js');
const config = require('../config');

function createEmbed({ title, description, color = config.colors.primary, fields = [], footer, thumbnail, image }) {
    const embed = new EmbedBuilder()
        .setColor(color)
        .setTimestamp();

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

module.exports = {
    createEmbed,
    errorEmbed,
    successEmbed
};
