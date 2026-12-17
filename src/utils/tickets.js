const {
    ChannelType,
    PermissionFlagsBits,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle
} = require('discord.js');
const { readJson, writeJson } = require('./storage');
const { createEmbed, errorEmbed, successEmbed } = require('./embeds');
const config = require('../config');

const TICKETS_FILE = 'tickets.json';

function getTicketsData() {
    const data = readJson(TICKETS_FILE, { panels: {}, active: {}, blacklist: {} });
    if (!data.blacklist) data.blacklist = {};
    return data;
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

function isTicketBlacklisted(guildId, userId) {
    const data = getTicketsData();
    return Array.isArray(data.blacklist[guildId]) && data.blacklist[guildId].includes(userId);
}

function setTicketBlacklist(guildId, userId, add) {
    const data = getTicketsData();
    if (!Array.isArray(data.blacklist[guildId])) data.blacklist[guildId] = [];
    if (add) {
        if (!data.blacklist[guildId].includes(userId)) {
            data.blacklist[guildId].push(userId);
        }
    } else {
        data.blacklist[guildId] = data.blacklist[guildId].filter((id) => id !== userId);
    }
    saveTicketsData(data);
}

const TICKET_CATEGORIES = [
    {
        value: 'support',
        label: 'Support Ticket',
        description: 'Get help from moderators or administrators.',
        emoji: '🛠️'
    },
    {
        value: 'bug_report',
        label: 'Bug Reports',
        description: 'Create a bug report ticket to report bugs.',
        emoji: '🐛'
    },
    {
        value: 'tester_app',
        label: 'Tester Applications',
        description: 'Apply for being an in-game tester.',
        emoji: '🧪'
    },
    {
        value: 'staff_app',
        label: 'Staff Applications',
        description: 'Apply for being an in-game and Discord Staff.',
        emoji: '🛡️'
    },
    {
        value: 'partner_app',
        label: 'Partner Applications',
        description: 'Apply for being an official content creator for this game.',
        emoji: '🤝'
    }
];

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

const TICKET_REVIEW_CHANNEL_ID = '1583127236540633232';

const TICKET_CATEGORY_IDS = {
    support: '1582858288758788156',
    bug_report: '1582858947210121248',
    tester_app: '1582867687401594960',
    staff_app: '1582867722620903474',
    partner_app: '1583109169765163048'
};

const MODAL_CONFIGS = {
    staff_app: {
        title: 'Staff Application',
        fields: [
            { id: 'name', label: 'Your Name & Age', style: TextInputStyle.Short, required: true },
            { id: 'discord_user', label: 'Your Discord Username', style: TextInputStyle.Short, required: true },
            { id: 'reason', label: 'Why should you be Staff?', style: TextInputStyle.Paragraph, required: true },
            { id: 'extra', label: 'Previous Staff Experience', style: TextInputStyle.Paragraph, required: false }
        ]
    },
    partner_app: {
        title: 'Partner Application',
        fields: [
            { id: 'name', label: 'Your Name / Channel Name', style: TextInputStyle.Short, required: true },
            { id: 'discord_user', label: 'Your Discord Username', style: TextInputStyle.Short, required: true },
            { id: 'extra', label: 'Platform & Channel Link', style: TextInputStyle.Short, required: true },
            { id: 'reason', label: 'Why should you be a Partner? (Stats)', style: TextInputStyle.Paragraph, required: true }
        ]
    },
    tester_app: {
        title: 'Tester Application',
        fields: [
            { id: 'name', label: 'Your Name & Roblox Username', style: TextInputStyle.Short, required: true },
            { id: 'discord_user', label: 'Your Discord Username', style: TextInputStyle.Short, required: true },
            { id: 'extra', label: 'Device(s) & Availability', style: TextInputStyle.Short, required: true },
            { id: 'reason', label: 'Why should you be a Tester?', style: TextInputStyle.Paragraph, required: true }
        ]
    },
    bug_report: {
        title: 'Bug Report',
        fields: [
            { id: 'name', label: 'Your Name / Roblox Username', style: TextInputStyle.Short, required: true },
            { id: 'discord_user', label: 'Your Discord Username', style: TextInputStyle.Short, required: true },
            { id: 'reason', label: 'Describe the Bug & Steps to Reproduce', style: TextInputStyle.Paragraph, required: true },
            { id: 'extra', label: 'Expected vs Actual Behavior', style: TextInputStyle.Paragraph, required: false }
        ]
    },
    support: {
        title: 'Support Request',
        fields: [
            { id: 'name', label: 'Your Name', style: TextInputStyle.Short, required: true },
            { id: 'discord_user', label: 'Your Discord Username', style: TextInputStyle.Short, required: true },
            { id: 'reason', label: 'How can we help you?', style: TextInputStyle.Paragraph, required: true }
        ]
    }
};

async function handleShowTicketModal(interaction, ticketType) {
    if (isTicketBlacklisted(interaction.guild.id, interaction.user.id)) {
        return interaction.reply({
            embeds: [errorEmbed('You are blacklisted from submitting tickets.')],
            ephemeral: true
        });
    }

    const cfg = MODAL_CONFIGS[ticketType] || MODAL_CONFIGS.support;
    const modal = new ModalBuilder()
        .setCustomId(`ticket_modal:${ticketType}`)
        .setTitle(cfg.title);

    for (const f of cfg.fields) {
        const input = new TextInputBuilder()
            .setCustomId(f.id)
            .setLabel(f.label)
            .setStyle(f.style)
            .setRequired(f.required);
        modal.addComponents(new ActionRowBuilder().addComponents(input));
    }

    return interaction.showModal(modal);
}

async function handleTicketModalSubmit(interaction) {
    const ticketType = interaction.customId.split(':')[1] || 'support';
    const cfg = MODAL_CONFIGS[ticketType] || MODAL_CONFIGS.support;
    const cat = TICKET_CATEGORIES.find((c) => c.value === ticketType);

    const nameVal = interaction.fields.getTextInputValue('name');
    const discordVal = interaction.fields.getTextInputValue('discord_user');
    const reasonVal = interaction.fields.getTextInputValue('reason');
    let extraVal = '';
    try {
        extraVal = interaction.fields.getTextInputValue('extra');
    } catch {
        extraVal = '';
    }

    const reviewChannel =
        interaction.guild.channels.cache.get(TICKET_REVIEW_CHANNEL_ID) ||
        (await interaction.guild.channels.fetch(TICKET_REVIEW_CHANNEL_ID).catch(() => null));

    if (!reviewChannel) {
        return interaction.reply({
            embeds: [errorEmbed('Review channel not found. Please contact an administrator.')],
            ephemeral: true
        });
    }

    const fields = [
        { name: 'Applicant', value: `${interaction.user} (${interaction.user.id})`, inline: true },
        { name: 'Category', value: `${cat ? `${cat.emoji} ` : ''}${cfg.title}`, inline: true },
        { name: 'Name', value: nameVal, inline: true },
        { name: 'Discord Username', value: discordVal, inline: true },
        { name: cfg.fields.find((f) => f.id === 'reason')?.label || 'Details', value: reasonVal.slice(0, 1024), inline: false }
    ];

    if (extraVal) {
        fields.push({
            name: cfg.fields.find((f) => f.id === 'extra')?.label || 'Additional Info',
            value: extraVal.slice(0, 1024),
            inline: false
        });
    }

    const reviewEmbed = createEmbed({
        title: `📩 New ${cfg.title}`,
        description: `Submitted by ${interaction.user}`,
        color: config.colors.primary,
        fields
    });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`ticket_review:accept:${ticketType}:${interaction.user.id}`)
            .setLabel('Accept')
            .setStyle(ButtonStyle.Success)
            .setEmoji('✅'),
        new ButtonBuilder()
            .setCustomId(`ticket_review:deny:${ticketType}:${interaction.user.id}`)
            .setLabel('Deny')
            .setStyle(ButtonStyle.Danger)
            .setEmoji('❌'),
        new ButtonBuilder()
            .setCustomId(`ticket_review:create:${ticketType}:${interaction.user.id}`)
            .setLabel('Create a Ticket')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🎫')
    );

    await reviewChannel.send({ embeds: [reviewEmbed], components: [row] });

    return interaction.reply({
        embeds: [successEmbed('Submission Received', `Your **${cfg.title}** has been submitted to the staff team!`)],
        ephemeral: true
    });
}

async function handleTicketReviewAction(interaction) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
        return interaction.reply({
            embeds: [errorEmbed('You need **Manage Messages** permission to review submissions.')],
            ephemeral: true
        });
    }

    const [, action, ticketType, userId] = interaction.customId.split(':');
    const cfg = MODAL_CONFIGS[ticketType] || MODAL_CONFIGS.support;
    const oldEmbed = interaction.message.embeds[0];

    if (action === 'accept' || action === 'deny') {
        const isAccept = action === 'accept';
        const updatedEmbed = createEmbed({
            title: `${oldEmbed?.title || cfg.title} — ${isAccept ? 'Accepted ✅' : 'Denied ❌'}`,
            description: `${oldEmbed?.description || ''}\n\n**Reviewed by:** ${interaction.user}`,
            color: isAccept ? config.colors.success : config.colors.error,
            fields: oldEmbed?.fields || []
        });

        await interaction.update({ embeds: [updatedEmbed], components: [] });

        const targetUser = await interaction.client.users.fetch(userId).catch(() => null);
        if (targetUser) {
            await targetUser
                .send({
                    embeds: [
                        createEmbed({
                            title: `${cfg.title} ${isAccept ? 'Accepted' : 'Denied'}`,
                            description: isAccept
                                ? `Good news! Your **${cfg.title}** in **${interaction.guild.name}** has been **accepted** by ${interaction.user}.`
                                : `Your **${cfg.title}** in **${interaction.guild.name}** was **denied** by ${interaction.user}.`,
                            color: isAccept ? config.colors.success : config.colors.error
                        })
                    ]
                })
                .catch(() => {});
        }
        return;
    }

    if (action === 'create') {
        const panel = getTicketPanel(interaction.guild.id);
        const categoryId = TICKET_CATEGORY_IDS[ticketType] || panel?.categoryId;
        if (!categoryId) {
            return interaction.reply({
                embeds: [errorEmbed('Tickets are not configured (`!setuptickets`).')],
                ephemeral: true
            });
        }

        const category =
            interaction.guild.channels.cache.get(categoryId) ||
            (await interaction.guild.channels.fetch(categoryId).catch(() => null));
        if (!category || category.type !== ChannelType.GuildCategory) {
            return interaction.reply({
                embeds: [errorEmbed('Configured ticket category no longer exists.')],
                ephemeral: true
            });
        }

        const targetUser = await interaction.client.users.fetch(userId).catch(() => null);
        const data = getTicketsData();
        data.panels[interaction.guild.id].count = (data.panels[interaction.guild.id].count || 0) + 1;
        const ticketNumber = data.panels[interaction.guild.id].count;
        const cleanUser = (targetUser?.username || 'user').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'user';

        const ticketChannel = await interaction.guild.channels.create({
            name: `ticket-${ticketNumber}-${cleanUser}`,
            type: ChannelType.GuildText,
            parent: category.id,
            permissionOverwrites: [
                { id: interaction.guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
                {
                    id: userId,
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
            ownerId: userId,
            ticketNumber,
            claimedBy: interaction.user.id,
            priority: 'normal',
            createdAt: Date.now()
        };
        saveTicketsData(data);

        const controls = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('ticket_claim').setLabel('Claim Ticket').setStyle(ButtonStyle.Secondary).setEmoji('🙋'),
            new ButtonBuilder().setCustomId('ticket_close').setLabel('Close Ticket').setStyle(ButtonStyle.Danger).setEmoji('🔒')
        );

        await ticketChannel.send({
            content: `<@${userId}> ${interaction.user}`,
            embeds: [
                createEmbed({
                    title: `${cfg.title} — Ticket #${ticketNumber}`,
                    description: `${interaction.user} opened a ticket to follow up on your **${cfg.title}**.`,
                    color: config.colors.primary,
                    fields: oldEmbed?.fields || []
                })
            ],
            components: [controls]
        });

        const updatedEmbed = createEmbed({
            title: `${oldEmbed?.title || cfg.title} — Ticket Created 🎫`,
            description: `${oldEmbed?.description || ''}\n\n**Ticket:** ${ticketChannel} (created by ${interaction.user})`,
            color: config.colors.info,
            fields: oldEmbed?.fields || []
        });

        await interaction.update({ embeds: [updatedEmbed], components: [] });
    }
}

async function sendTicketDropdownPanel(channel, name, description) {
    const embed = createEmbed({
        title: name || 'Create a Ticket',
        description: description || 'Select a category from the dropdown below to open a ticket.',
        color: config.colors.primary,
        footer: `${config.botName} • Ticket System`
    });

    const select = new StringSelectMenuBuilder()
        .setCustomId('ticket_select')
        .setPlaceholder('Select a ticket category...')
        .addOptions(
            TICKET_CATEGORIES.map((cat) =>
                new StringSelectMenuOptionBuilder()
                    .setLabel(cat.label)
                    .setDescription(cat.description)
                    .setValue(cat.value)
                    .setEmoji(cat.emoji)
            )
        );

    const row = new ActionRowBuilder().addComponents(select);
    return channel.send({ embeds: [embed], components: [row] });
}

async function handleCreateTicket(interaction, ticketType = null) {
    if (isTicketBlacklisted(interaction.guild.id, interaction.user.id)) {
        return interaction.reply({
            embeds: [errorEmbed('You are blacklisted from creating tickets.')],
            ephemeral: true
        });
    }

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
        priority: 'normal',
        createdAt: Date.now()
    };
    saveTicketsData(data);

    const categoryInfo = ticketType ? TICKET_CATEGORIES.find((c) => c.value === ticketType) : null;
    const ticketTitle = categoryInfo ? categoryInfo.label : panel.name;

    const welcomeEmbed = createEmbed({
        title: `${ticketTitle} — Ticket #${ticketNumber}`,
        description: `Hello ${interaction.user}, welcome to your ticket!\nPlease describe your request and a staff member will assist you shortly.`,
        color: config.colors.primary,
        fields: [
            { name: 'Opened By', value: `${interaction.user}`, inline: true },
            { name: 'Ticket ID', value: `#${ticketNumber}`, inline: true },
            ...(categoryInfo ? [{ name: 'Category', value: `${categoryInfo.emoji} ${categoryInfo.label}`, inline: true }] : [])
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

    const guildsData = readJson('guilds.json', {});
    const onDuty = guildsData[interaction.guild.id]?.onDutyStaff || [];
    const dutyPing = onDuty.length > 0 ? ` ${onDuty.map((id) => `<@${id}>`).join(' ')}` : '';

    await ticketChannel.send({
        content: `${interaction.user}${dutyPing}`,
        embeds: [welcomeEmbed],
        components: [controls]
    });

    return interaction.reply({
        embeds: [successEmbed('Ticket Created', `Your ticket has been opened at ${ticketChannel}.`)],
        ephemeral: true
    });
}

async function claimTicket(channel, member) {
    const ticket = getActiveTicket(channel.id);
    if (!ticket) {
        return { error: 'This channel is not an active ticket.' };
    }

    if (!member.permissions.has(PermissionFlagsBits.ManageChannels)) {
        return { error: 'Only staff members with Manage Channels permission can claim tickets.' };
    }

    const data = getTicketsData();
    data.active[channel.id].claimedBy = member.id;
    saveTicketsData(data);

    return { embed: successEmbed('Ticket Claimed', `This ticket has been claimed by ${member}.`) };
}

async function handleClaimTicket(interaction) {
    const result = await claimTicket(interaction.channel, interaction.member);
    if (result.error) {
        return interaction.reply({ embeds: [errorEmbed(result.error)], ephemeral: true });
    }
    return interaction.reply({ embeds: [result.embed] });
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
    getTicketsData,
    saveTicketsData,
    setTicketPanel,
    getTicketPanel,
    getActiveTicket,
    isTicketBlacklisted,
    setTicketBlacklist,
    sendTicketPanel,
    sendTicketDropdownPanel,
    TICKET_CATEGORIES,
    handleShowTicketModal,
    handleTicketModalSubmit,
    handleTicketReviewAction,
    handleCreateTicket,
    claimTicket,
    handleClaimTicket,
    closeTicketChannel
};
