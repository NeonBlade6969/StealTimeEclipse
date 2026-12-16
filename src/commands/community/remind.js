const { SlashCommandBuilder } = require('discord.js');
const { parseDuration } = require('../../utils/moderation');
const { addTimer } = require('../../utils/timers');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'remind',
    description: 'Set a reminder that pings you in this channel when time is up',
    data: new SlashCommandBuilder()
        .setName('remind')
        .setDescription('Set a reminder that pings you in this channel when time is up')
        .addStringOption((opt) => opt.setName('duration').setDescription('Duration (e.g. 10m, 1h, 1d)').setRequired(true))
        .addStringOption((opt) => opt.setName('message').setDescription('Reminder message').setRequired(true)),

    async executeSlash(interaction) {
        const duration = interaction.options.getString('duration', true);
        const msg = interaction.options.getString('message', true);
        const parsed = parseDuration(duration, 365 * 24 * 60 * 60 * 1000);
        if (!parsed) return replyAuto(interaction, { embeds: [errorEmbed('Invalid duration. Example: `30m`, `2h`, `1d`.')], ephemeral: true });
        addTimer({
            type: 'remind',
            guildId: interaction.guild.id,
            channelId: interaction.channel.id,
            userId: interaction.user.id,
            message: msg,
            expiresAt: Date.now() + parsed.ms
        });
        return replyAuto(interaction, { embeds: [successEmbed('Reminder Set', `I will remind you in **${parsed.label}**: ${msg}`)] }, 15000);
    },

    async executePrefix(message, args) {
        if (args.length < 2) return replyAuto(message, { embeds: [errorEmbed('Usage: `!remind <duration> <message>`')] }, 15000);
        const parsed = parseDuration(args[0], 365 * 24 * 60 * 60 * 1000);
        if (!parsed) return replyAuto(message, { embeds: [errorEmbed('Invalid duration. Example: `30m`, `2h`, `1d`.')] }, 15000);
        const msg = args.slice(1).join(' ');
        addTimer({
            type: 'remind',
            guildId: message.guild.id,
            channelId: message.channel.id,
            userId: message.author.id,
            message: msg,
            expiresAt: Date.now() + parsed.ms
        });
        return replyAuto(message, { embeds: [successEmbed('Reminder Set', `I will remind you in **${parsed.label}**: ${msg}`)] }, 15000);
    }
};
