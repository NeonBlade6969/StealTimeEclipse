const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { setTicketBlacklist, isTicketBlacklisted } = require('../../utils/tickets');
const { resolveMember } = require('../../utils/moderation');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'ticketblacklist',
    description: 'Blacklist or unblacklist a user from creating tickets',
    data: new SlashCommandBuilder()
        .setName('ticketblacklist')
        .setDescription('Blacklist or unblacklist a user from creating tickets')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
        .addUserOption((opt) => opt.setName('user').setDescription('Target user').setRequired(true)),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Channels** permission.')], ephemeral: true });
        }
        const user = interaction.options.getUser('user', true);
        const currentlyBlocked = isTicketBlacklisted(interaction.guild.id, user.id);
        setTicketBlacklist(interaction.guild.id, user.id, !currentlyBlocked);
        const msg = !currentlyBlocked
            ? `${user} has been **blacklisted** from creating tickets.`
            : `${user} has been **removed** from the ticket blacklist.`;
        return replyAuto(interaction, { embeds: [successEmbed('Ticket Blacklist Updated', msg)] }, 5000);
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Channels** permission.')] }, 5000);
        }
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!ticketblacklist <@user>`')] }, 5000);
        const member = await resolveMember(message.guild, args[0]);
        if (!member) return replyAuto(message, { embeds: [errorEmbed('Could not find that user.')] }, 5000);
        const currentlyBlocked = isTicketBlacklisted(message.guild.id, member.id);
        setTicketBlacklist(message.guild.id, member.id, !currentlyBlocked);
        const msg = !currentlyBlocked
            ? `${member} has been **blacklisted** from creating tickets.`
            : `${member} has been **removed** from the ticket blacklist.`;
        return replyAuto(message, { embeds: [successEmbed('Ticket Blacklist Updated', msg)] }, 5000);
    }
};
