const { SlashCommandBuilder } = require('discord.js');
const { claimTicket } = require('../../utils/tickets');
const { errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'claim',
    description: 'Claim the current ticket channel',
    data: new SlashCommandBuilder()
        .setName('claim')
        .setDescription('Claim the current ticket channel'),

    async executeSlash(interaction) {
        const result = await claimTicket(interaction.channel, interaction.member);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] });
    },

    async executePrefix(message) {
        const result = await claimTicket(message.channel, message.member);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 5000);
        return replyAuto(message, { embeds: [result.embed] });
    }
};
