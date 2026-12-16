const { SlashCommandBuilder } = require('discord.js');
const { createEmbed } = require('../../utils/embeds');

async function buildBoostersEmbed(guild) {
    await guild.members.fetch();
    const boosters = guild.members.cache
        .filter((m) => m.premiumSinceTimestamp)
        .sort((a, b) => a.premiumSinceTimestamp - b.premiumSinceTimestamp);

    if (boosters.size === 0) {
        return createEmbed({
            title: 'Server Boosters',
            description: 'There are currently no boosters in this server.',
            color: 0xf47fff
        });
    }

    const lines = boosters.map((m, idx) => {
        const unix = Math.floor(m.premiumSinceTimestamp / 1000);
        return `**${idx + 1}.** ${m} — boosting since <t:${unix}:R>`;
    });

    return createEmbed({
        title: `🚀 Server Boosters (${boosters.size})`,
        description: [...lines].slice(0, 20).join('\n'),
        color: 0xf47fff
    });
}

module.exports = {
    name: 'boosters',
    description: 'List all current server boosters and how long they have been boosting',
    data: new SlashCommandBuilder()
        .setName('boosters')
        .setDescription('List all current server boosters and how long they have been boosting'),

    async executeSlash(interaction) {
        return interaction.reply({ embeds: [await buildBoostersEmbed(interaction.guild)] });
    },

    async executePrefix(message) {
        return message.reply({ embeds: [await buildBoostersEmbed(message.guild)] });
    }
};
