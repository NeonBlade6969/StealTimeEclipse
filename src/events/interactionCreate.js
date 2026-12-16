const { Events } = require('discord.js');
const { errorEmbed } = require('../utils/embeds');
const { handleCreateTicket, handleClaimTicket, closeTicketChannel } = require('../utils/tickets');

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction, client) {
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command || !command.executeSlash) return;

            try {
                await command.executeSlash(interaction, client);
            } catch (error) {
                console.error(`Error in slash command ${interaction.commandName}:`, error);
                const payload = { embeds: [errorEmbed('An unexpected error occurred while running that command.')], ephemeral: true };
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp(payload).catch(() => {});
                } else {
                    await interaction.reply(payload).catch(() => {});
                }
            }
            return;
        }

        if (interaction.isButton()) {
            try {
                if (interaction.customId === 'ticket_create') {
                    await handleCreateTicket(interaction);
                } else if (interaction.customId === 'ticket_claim') {
                    await handleClaimTicket(interaction);
                } else if (interaction.customId === 'ticket_close') {
                    await interaction.deferUpdate();
                    const closed = await closeTicketChannel(interaction.channel, interaction.user);
                    if (!closed) {
                        await interaction.followUp({
                            embeds: [errorEmbed('This channel is not an active ticket.')],
                            ephemeral: true
                        });
                    }
                }
            } catch (error) {
                console.error(`Error in button ${interaction.customId}:`, error);
            }
        }
    }
};
