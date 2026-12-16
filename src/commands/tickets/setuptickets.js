const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { setTicketPanel, sendTicketPanel } = require('../../utils/tickets');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

module.exports = {
    name: 'setuptickets',
    description: 'Set up the ticket panel in a channel and configure the ticket category',
    data: new SlashCommandBuilder()
        .setName('setuptickets')
        .setDescription('Set up the ticket panel in a channel and configure the ticket category')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addChannelOption((opt) =>
            opt
                .setName('channel')
                .setDescription('Channel where the ticket creation panel will be posted')
                .addChannelTypes(ChannelType.GuildText)
                .setRequired(true)
        )
        .addChannelOption((opt) =>
            opt
                .setName('category')
                .setDescription('Category where new ticket channels will be created')
                .addChannelTypes(ChannelType.GuildCategory)
                .setRequired(true)
        )
        .addStringOption((opt) =>
            opt.setName('name').setDescription('Title of the ticket panel').setRequired(true)
        )
        .addStringOption((opt) =>
            opt.setName('description').setDescription('Description shown on the ticket panel').setRequired(true)
        ),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return interaction.reply({ embeds: [errorEmbed('You need the **Manage Server** permission to set up tickets.')], ephemeral: true });
        }

        const panelChannel = interaction.options.getChannel('channel', true);
        const category = interaction.options.getChannel('category', true);
        const name = interaction.options.getString('name', true);
        const description = interaction.options.getString('description', true);

        setTicketPanel(interaction.guild.id, {
            panelChannelId: panelChannel.id,
            categoryId: category.id,
            name,
            description
        });

        await sendTicketPanel(panelChannel, name, description);

        return interaction.reply({
            embeds: [
                successEmbed(
                    'Tickets Configured',
                    `Ticket panel posted in ${panelChannel}.\nNew tickets will be created under **${category.name}**.`
                )
            ],
            ephemeral: true
        });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return message.reply({ embeds: [errorEmbed('You need the **Manage Server** permission to set up tickets.')] });
        }

        const channelId = args[0]?.replace(/[<#>]/g, '');
        const categoryId = args[1]?.replace(/[<#>]/g, '');
        const panelChannel = message.guild.channels.cache.get(channelId);
        const category = message.guild.channels.cache.get(categoryId);

        const rest = args.slice(2).join(' ').split('|').map((s) => s.trim());
        const name = rest[0];
        const description = rest[1];

        if (
            !panelChannel ||
            panelChannel.type !== ChannelType.GuildText ||
            !category ||
            category.type !== ChannelType.GuildCategory ||
            !name ||
            !description
        ) {
            return message.reply({
                embeds: [errorEmbed('Usage: `!setuptickets <#channel> <categoryId> <name> | <description>`')]
            });
        }

        setTicketPanel(message.guild.id, {
            panelChannelId: panelChannel.id,
            categoryId: category.id,
            name,
            description
        });

        await sendTicketPanel(panelChannel, name, description);

        return message.reply({
            embeds: [
                successEmbed(
                    'Tickets Configured',
                    `Ticket panel posted in ${panelChannel}.\nNew tickets will be created under **${category.name}**.`
                )
            ]
        });
    }
};
