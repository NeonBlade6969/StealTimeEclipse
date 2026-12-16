const {
    ChannelType,
    PermissionFlagsBits,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} = require('discord.js');
const { readJson, writeJson } = require('./storage');
const { createEmbed, errorEmbed, successEmbed } = require('./embeds');
const config = require('../config');

const TICKETS_FILE = 'tickets.json';

function getTicketsData() {
    return readJson(TICKETS_FILE, { panels: {}, active: {} });
}

function saveTicketsData(data) {
    writeJson(TICKETS_FILE, data);
}

function setTicketPanel(guildId, panelConfig) {
    const data = getTicketsData();
    const existing = data.panels[guildId] || {};
    data.panels[guildId] = {
        ...existing,
        ...panelConfig,
        count: existing.count || 0
    };
    saveTicketsData(data);
    return data.panels[guildId];
}

function getTicketPanel(guildId) {
    const data = getTicketsData();
    return data.panels[guildId] || null;
}

function getActiveTicket(channelId) {
    const data = getTicketsData();
    return data.active[channelId] || null;
}

async function sendTicketPanel(channel, name, description) {
    const embed = createEmbed({
        title: name,
        description,
        color: config.colors.primary,
        footer: `${config.botName} • Ticket System`
    });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('ticket_create')
            .setLabel('Create Ticket')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🎫')
    );

    return channel.send({ embeds: [embed], components: [row] });
}

async function handleCreateTicket(interaction) {
    const panel = getTicketPanel(interaction.guild.id);
    if (!panel || !panel.categoryId) {
        return interaction.reply({
            embeds: [errorEmbed('Tickets are not configured on this server yet.')],
            ephemeral: true
        });
    }

    const data = getTicketsData();
    const existingChannelId = Object.keys(data.active).find(
        (chId) =>
            data.active[chId].guildId === interaction.guild.id &&
            data.active[chId].ownerId === interaction.user.id
    );

    if (existingChannelId) {
        const existingChannel = interaction.guild.channels.cache.get(existingChannelId);
        if (existingChannel) {
            return interaction.reply({
                embeds: [errorEmbed(`You already have an open ticket: ${existingChannel}.`)],
                ephemeral: true
            });
        }
        delete data.active[existingChannelId];
        saveTicketsData(data);
    }

    const category = interaction.guild.channels.cache.get(panel.categoryId);
    if (!category || category.type !== ChannelType.GuildCategory) {
        return interaction.reply({
            embeds: [errorEmbed('The configured ticket category no longer exists.')],
            ephemeral: true
        });
    }

    data.panels[interaction.guild.id].count = (data.panels[interaction.guild.id].count || 0) + 1;
    const ticketNumber = data.panels[interaction.guild.id].count;
    const cleanUser = interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'user';
    const channelName = `ticket-${ticketNumber}-${cleanUser}`;

    const ticketChannel = await interaction.guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        parent: category.id,
        permissionOverwrites: [
            {
                id: interaction.guild.roles.everyone.id,
                deny: [PermissionFlagsBits.ViewChannel]
            },
            {
                id: interaction.user.id,
                allow: [
                    PermissionFlagsBits.ViewChannel,
                    PermissionFlagsBits.SendMessages,
                    PermissionFlagsBits.ReadMessageHistory,
                    PermissionFlagsBits.AttachFiles
                ]
            },
            {
                id: interaction.client.user.id,
                allow: [
                    PermissionFlagsBits.ViewChannel,
                    PermissionFlagsBits.SendMessages,
                    PermissionFlagsBits.ManageChannels,
                    PermissionFlagsBits.ReadMessageHistory
                ]
            }
        ]
    });

    data.active[ticketChannel.id] = {
        guildId: interaction.guild.id,
        ownerId: interaction.user.id,
        ticketNumber,
        claimedBy: null,
        createdAt: Date.now()
    };
    saveTicketsData(data);

    const welcomeEmbed = createEmbed({
        title: `${panel.name} — Ticket #${ticketNumber}`,
        description: `Hello ${interaction.user}, welcome to your support ticket!\nPlease describe your issue and a staff member will assist you shortly.`,
        color: config.colors.primary,
        fields: [
            { name: 'Opened By', value: `${interaction.user}`, inline: true },
            { name: 'Ticket ID', value: `#${ticketNumber}`, inline: true }
        ]
    });

    const controls = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('ticket_claim')
            .setLabel('Claim Ticket')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🙋'),
        new ButtonBuilder()
            .setCustomId('ticket_close')
            .setLabel('Close Ticket')
            .setStyle(ButtonStyle.Danger)
            .setEmoji('🔒')
    );

    await ticketChannel.send({
        content: `${interaction.user}`,
        embeds: [welcomeEmbed],
        components: [controls]
    });

    return interaction.reply({
        embeds: [successEmbed('Ticket Created', `Your ticket has been opened at ${ticketChannel}.`)],
        ephemeral: true
    });
}

async function handleClaimTicket(interaction) {
    const ticket = getActiveTicket(interaction.channel.id);
    if (!ticket) {
        return interaction.reply({
            embeds: [errorEmbed('This channel is not an active ticket.')],
            ephemeral: true
        });
    }

    if (!interaction.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
        return interaction.reply({
            embeds: [errorEmbed('Only staff members with Manage Channels permission can claim tickets.')],
            ephemeral: true
        });
    }

    const data = getTicketsData();
    data.active[interaction.channel.id].claimedBy = interaction.user.id;
    saveTicketsData(data);

    return interaction.reply({
        embeds: [successEmbed('Ticket Claimed', `This ticket has been claimed by ${interaction.user}.`)]
    });
}

async function closeTicketChannel(channel, closedBy) {
    const data = getTicketsData();
    const ticket = data.active[channel.id];
    if (!ticket) {
        return false;
    }

    delete data.active[channel.id];
    saveTicketsData(data);

    await channel.send({
        embeds: [
            createEmbed({
                title: 'Ticket Closing',
                description: `Ticket #${ticket.ticketNumber} closed by ${closedBy}.\nThis channel will be deleted in 5 seconds.`,
                color: config.colors.warning
            })
        ]
    });

    setTimeout(() => {
        channel.delete(`Ticket #${ticket.ticketNumber} closed by ${closedBy.tag || closedBy.id}`).catch(() => {});
    }, 5000);

    return true;
}

module.exports = {
    setTicketPanel,
    getTicketPanel,
    getActiveTicket,
    sendTicketPanel,
    handleCreateTicket,
    handleClaimTicket,
    closeTicketChannel
};
