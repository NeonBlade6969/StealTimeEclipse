const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getActiveTicket } = require('../../utils/tickets');
const { resolveMember } = require('../../utils/moderation');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

async function removeUserFromTicket(channel, moderatorMember, targetInput) {
    const ticket = getActiveTicket(channel.id);
    if (!ticket) {
        return { error: 'This command can only be used inside an active ticket channel.' };
    }

    if (!moderatorMember.permissions.has(PermissionFlagsBits.ManageChannels) && ticket.ownerId !== moderatorMember.id) {
        return { error: 'You do not have permission to remove users from this ticket.' };
    }

    const member = await resolveMember(channel.guild, targetInput);
    if (!member) {
        return { error: 'Could not find that member.' };
    }

    if (member.id === ticket.ownerId) {
        return { error: 'You cannot remove the ticket owner.' };
    }

    await channel.permissionOverwrites.delete(member.id);

    return { embed: successEmbed('User Removed', `${member} has been removed from this ticket.`) };
}

module.exports = {
    name: 'removeuser',
    aliases: ['remove'],
    description: 'Remove a member from the current ticket channel',
    data: new SlashCommandBuilder()
        .setName('removeuser')
        .setDescription('Remove a member from the current ticket channel')
        .addUserOption((opt) => opt.setName('user').setDescription('Member to remove').setRequired(true)),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const result = await removeUserFromTicket(interaction.channel, interaction.member, user.id);
        if (result.error) {
            return interaction.reply({ embeds: [errorEmbed(result.error)], ephemeral: true });
        }
        return interaction.reply({ embeds: [result.embed] });
    },

    async executePrefix(message, args) {
        if (!args[0]) {
            return message.reply({ embeds: [errorEmbed('Usage: `!remove <@user|userId>`')] });
        }
        const result = await removeUserFromTicket(message.channel, message.member, args[0]);
        if (result.error) {
            return message.reply({ embeds: [errorEmbed(result.error)] });
        }
        return message.reply({ embeds: [result.embed] });
    }
};
