const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runSlowmode(channel, member, seconds) {
    if (!member.permissions.has(PermissionFlagsBits.ManageChannels)) {
        return { error: 'You need the **Manage Channels** permission to set slowmode.' };
    }
    if (isNaN(seconds) || seconds < 0 || seconds > 21600) {
        return { error: 'Slowmode must be between `0` and `21600` seconds (6 hours).' };
    }
    await channel.setRateLimitPerUser(seconds);
    const desc = seconds === 0 ? `Slowmode disabled in ${channel}.` : `Slowmode set to **${seconds}s** in ${channel}.`;
    return { embed: successEmbed('Slowmode Updated', desc) };
}

module.exports = {
    name: 'slowmode',
    description: 'Set or disable slowmode in the current channel',
    data: new SlashCommandBuilder()
        .setName('slowmode')
        .setDescription('Set or disable slowmode in the current channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
        .addIntegerOption((opt) => opt.setName('seconds').setDescription('Seconds (0 to disable)').setRequired(true).setMinValue(0).setMaxValue(21600)),

    async executeSlash(interaction) {
        const seconds = interaction.options.getInteger('seconds', true);
        const result = await runSlowmode(interaction.channel, interaction.member, seconds);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message, args) {
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!slowmode <seconds|off>`')] }, 15000);
        const seconds = args[0].toLowerCase() === 'off' ? 0 : parseInt(args[0], 10);
        const result = await runSlowmode(message.channel, message.member, seconds);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
