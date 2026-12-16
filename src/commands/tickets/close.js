const { SlashCommandBuilder } = require('discord.js');
const { getActiveTicket, closeTicketChannel } = require('../../utils/tickets');
const { errorEmbed } = require('../../utils/embeds');

module.exports = {
    name: 'close',
    aliases: ['closeticket'],
    description: 'Close the current ticket channel',
    data: new SlashCommandBuilder()
        .setName('close')
        .setDescription('Close the current ticket channel'),

    async executeSlash(interaction) {
        const ticket = getActiveTicket(interaction.channel.id);
        if (!ticket) {
            return interaction.reply({ embeds: [errorEmbed('This command can only be used inside an active ticket channel.')], ephemeral: true });
        }

        await interaction.reply({ content: 'Closing ticket...', ephemeral: true });
        await closeTicketChannel(interaction.channel, interaction.user);
    },

    async executePrefix(message) {
        const ticket = getActiveTicket(message.channel.id);
        if (!ticket) {
            return message.reply({ embeds: [errorEmbed('This command can only be used inside an active ticket channel.')] });
        }

        await closeTicketChannel(message.channel, message.author);
    }
};
