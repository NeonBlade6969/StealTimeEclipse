const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { parseDuration } = require('../../utils/moderation');
const { createGiveaway } = require('../../utils/giveaways');
const { errorEmbed, replyAuto } = require('../../utils/embeds');

const GIVEAWAY_HOST_ROLE_ID = '1582848076115083274';

module.exports = {
    name: 'giveaway',
    description: 'Start a button-based giveaway',
    data: new SlashCommandBuilder()
        .setName('giveaway')
        .setDescription('Start a button-based giveaway')
        .addStringOption((opt) => opt.setName('duration').setDescription('Duration (e.g. 10m, 1h, 1d)').setRequired(true))
        .addIntegerOption((opt) => opt.setName('winners').setDescription('Number of winners').setRequired(true).setMinValue(1).setMaxValue(20))
        .addStringOption((opt) => opt.setName('prize').setDescription('Giveaway prize').setRequired(true)),

    async executeSlash(interaction) {
        if (!interaction.member.roles.cache.has(GIVEAWAY_HOST_ROLE_ID)) {
            return replyAuto(interaction, { embeds: [errorEmbed(`Only members with <@&${GIVEAWAY_HOST_ROLE_ID}> can host giveaways.`)], ephemeral: true });
        }
        const duration = interaction.options.getString('duration', true);
        const winners = interaction.options.getInteger('winners', true);
        const prize = interaction.options.getString('prize', true);
        const parsed = parseDuration(duration, 30 * 24 * 60 * 60 * 1000);
        if (!parsed) return replyAuto(interaction, { embeds: [errorEmbed('Invalid duration. Example: `10m`, `1h`, `1d`.')], ephemeral: true });
        await createGiveaway(interaction.channel, interaction.user.id, prize, winners, parsed.ms);
        return interaction.reply({ content: 'Giveaway started!', ephemeral: true });
    },

    async executePrefix(message, args) {
        if (!message.member.roles.cache.has(GIVEAWAY_HOST_ROLE_ID)) {
            return replyAuto(message, { embeds: [errorEmbed(`Only members with <@&${GIVEAWAY_HOST_ROLE_ID}> can host giveaways.`)] }, 5000);
        }
        if (args.length < 3) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!giveaway <duration> <winners> <prize>`')] }, 15000);
        }
        const parsed = parseDuration(args[0], 30 * 24 * 60 * 60 * 1000);
        const winners = parseInt(args[1], 10);
        const prize = args.slice(2).join(' ');
        if (!parsed || isNaN(winners) || winners < 1 || !prize) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!giveaway <duration> <winners> <prize>`')] }, 15000);
        }
        await createGiveaway(message.channel, message.author.id, prize, winners, parsed.ms);
        await message.delete().catch(() => {});
    }
};
