const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { sendTicketDropdownPanel, getTicketPanel } = require('../../utils/tickets');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

module.exports = {
    name: 'ticketdropdown',
    description: 'Post a ticket panel with a category dropdown menu',
    data: new SlashCommandBuilder()
        .setName('ticketdropdown')
        .setDescription('Post a ticket panel with a category dropdown menu')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addChannelOption((opt) =>
            opt
                .setName('channel')
                .setDescription('Channel to post the ticket dropdown in')
                .addChannelTypes(ChannelType.GuildText)
                .setRequired(false)
        )
        .addStringOption((opt) =>
            opt.setName('title').setDescription('Panel title').setRequired(false)
        )
        .addStringOption((opt) =>
            opt.setName('description').setDescription('Panel description').setRequired(false)
        ),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return interaction.reply({
                embeds: [errorEmbed('You need the **Manage Server** permission to post a ticket dropdown.')],
                ephemeral: true
            });
        }

        const panel = getTicketPanel(interaction.guild.id);
        if (!panel || !panel.categoryId) {
            return interaction.reply({
                embeds: [errorEmbed('Please run `/setuptickets` first to configure the ticket category.')],
                ephemeral: true
            });
        }

        const targetChannel = interaction.options.getChannel('channel') || interaction.channel;
        const title = interaction.options.getString('title') || 'Steal Time: Eclipse — Tickets';
        const description =
            interaction.options.getString('description') ||
            'Select a category from the dropdown below to open a ticket.';

        await sendTicketDropdownPanel(targetChannel, title, description);

        return interaction.reply({
            embeds: [successEmbed('Ticket Dropdown Posted', `Posted ticket dropdown panel in ${targetChannel}.`)],
            ephemeral: true
        });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return message.reply({
                embeds: [errorEmbed('You need the **Manage Server** permission to post a ticket dropdown.')]
            });
        }

        const panel = getTicketPanel(message.guild.id);
        if (!panel || !panel.categoryId) {
            return message.reply({
                embeds: [errorEmbed('Please run `!setuptickets` first to configure the ticket category.')]
            });
        }

        let targetChannel = message.channel;
        let rawContent = message.content.replace(/^\S+\s*/, '');

        if (args[0]) {
            const maybeChannelId = args[0].replace(/[<#>]/g, '');
            if (/^\d{17,20}$/.test(maybeChannelId) && message.guild.channels.cache.has(maybeChannelId)) {
                targetChannel = message.guild.channels.cache.get(maybeChannelId);
                rawContent = rawContent.replace(/^<#\d{17,20}>\s*/, '');
            }
        }

        const parts = rawContent ? rawContent.split('|').map((p) => p.trim()) : [];
        const title = parts[0] || 'Steal Time: Eclipse — Tickets';
        const description =
            parts[1] || 'Select a category from the dropdown below to open a ticket.';

        await sendTicketDropdownPanel(targetChannel, title, description);
        await message.delete().catch(() => {});
    }
};
