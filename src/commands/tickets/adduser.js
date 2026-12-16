const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getActiveTicket } = require('../../utils/tickets');
const { resolveMember } = require('../../utils/moderation');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

async function addUserToTicket(channel, moderatorMember, targetInput) {
    const ticket = getActiveTicket(channel.id);
    if (!ticket) {
        return { error: 'This command can only be used inside an active ticket channel.' };
    }

    if (!moderatorMember.permissions.has(PermissionFlagsBits.ManageChannels) && ticket.ownerId !== moderatorMember.id) {
        return { error: 'You do not have permission to add users to this ticket.' };
    }

    const member = await resolveMember(channel.guild, targetInput);
    if (!member) {
        return { error: 'Could not find that member.' };
    }

    await channel.permissionOverwrites.edit(member.id, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true,
        AttachFiles: true
    });

    return { embed: successEmbed('User Added', `${member} has been added to this ticket.`) };
}

module.exports = {
    name: 'adduser',
    aliases: ['add'],
    description: 'Add a member to the current ticket channel',
    data: new SlashCommandBuilder()
        .setName('adduser')
        .setDescription('Add a member to the current ticket channel')
        .addUserOption((opt) => opt.setName('user').setDescription('Member to add').setRequired(true)),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const result = await addUserToTicket(interaction.channel, interaction.member, user.id);
        if (result.error) {
            return interaction.reply({ embeds: [errorEmbed(result.error)], ephemeral: true });
        }
        return interaction.reply({ embeds: [result.embed] });
    },

    async executePrefix(message, args) {
        if (!args[0]) {
            return message.reply({ embeds: [errorEmbed('Usage: `!add <@user|userId>`')] });
        }
        const result = await addUserToTicket(message.channel, message.member, args[0]);
        if (result.error) {
            return message.reply({ embeds: [errorEmbed(result.error)] });
        }
        return message.reply({ embeds: [result.embed] });
    }
};
