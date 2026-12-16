const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getActiveTicket } = require('../../utils/tickets');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runRename(channel, member, newName) {
    const ticket = getActiveTicket(channel.id);
    if (!ticket) return { error: 'This command can only be used inside an active ticket channel.' };
    if (!member.permissions.has(PermissionFlagsBits.ManageChannels) && ticket.ownerId !== member.id) {
        return { error: 'You do not have permission to rename this ticket.' };
    }
    const clean = newName.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 90);
    if (!clean) return { error: 'Please provide a valid channel name.' };
    await channel.setName(clean);
    return { embed: successEmbed('Ticket Renamed', `Renamed ticket channel to **#${clean}**.`) };
}

module.exports = {
    name: 'rename',
    description: 'Rename the current ticket channel',
    data: new SlashCommandBuilder()
        .setName('rename')
        .setDescription('Rename the current ticket channel')
        .addStringOption((opt) => opt.setName('name').setDescription('New ticket name').setRequired(true)),

    async executeSlash(interaction) {
        const name = interaction.options.getString('name', true);
        const result = await runRename(interaction.channel, interaction.member, name);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message, args) {
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!rename <new-name>`')] }, 15000);
        const result = await runRename(message.channel, message.member, args.join('-'));
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
