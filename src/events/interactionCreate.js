const { Events } = require('discord.js');
const { readJson, writeJson } = require('../utils/storage');
const { createEmbed, errorEmbed, successEmbed } = require('../utils/embeds');
const {
    handleCreateTicket,
    handleClaimTicket,
    closeTicketChannel,
    handleShowTicketModal,
    handleTicketModalSubmit,
    handleTicketReviewAction
} = require('../utils/tickets');
const { handleGiveawayEnter } = require('../utils/giveaways');
const config = require('../config');

async function handleSuggestionVote(interaction, voteType) {
    const data = readJson('suggestions.json', {});
    const suggestion = data[interaction.message.id];
    if (!suggestion) {
        return interaction.reply({ embeds: [errorEmbed('Suggestion data not found.')], ephemeral: true });
    }

    const userId = interaction.user.id;
    suggestion.upvotes = suggestion.upvotes.filter((id) => id !== userId);
    suggestion.downvotes = suggestion.downvotes.filter((id) => id !== userId);

    if (voteType === 'up') suggestion.upvotes.push(userId);
    if (voteType === 'down') suggestion.downvotes.push(userId);

    const guilds = readJson('guilds.json', {});
    const sb = guilds[interaction.guild.id]?.starboard;
    if (sb && sb.channelId && !suggestion.starred && suggestion.upvotes.length >= sb.threshold) {
        const sbChannel = interaction.guild.channels.cache.get(sb.channelId);
        if (sbChannel) {
            suggestion.starred = true;
            await sbChannel.send({
                embeds: [
                    createEmbed({
                        title: `⭐ Popular Suggestion (${suggestion.upvotes.length} upvotes)`,
                        description: suggestion.content,
                        color: 0xfacc15,
                        fields: [
                            { name: 'Author', value: `<@${suggestion.authorId}>`, inline: true },
                            { name: 'Original', value: `[Jump to Suggestion](${interaction.message.url})`, inline: true }
                        ]
                    })
                ]
            }).catch(() => {});
        }
    }

    writeJson('suggestions.json', data);

    const embed = createEmbed({
        title: '💡 New Suggestion',
        description: suggestion.content,
        color: config.colors.primary,
        fields: [
            { name: 'Suggested By', value: `<@${suggestion.authorId}>`, inline: true },
            { name: 'Upvotes', value: String(suggestion.upvotes.length), inline: true },
            { name: 'Downvotes', value: String(suggestion.downvotes.length), inline: true }
        ]
    });

    await interaction.update({ embeds: [embed] });
}

const AUTHORISED_GUILD_ID = '1580511449178968106';
const DEFAULT_VERIFIED_ROLE_ID = '1582844623234011186';

async function handleVerifyButton(interaction) {
    const guilds = readJson('guilds.json', {});
    const guildCfg = guilds[interaction.guild.id] || {};

    const qData = readJson('quarantine.json', {});
    const qRoleId = guildCfg.quarantine?.roleId;
    if (qData[interaction.guild.id]?.[interaction.user.id] || (qRoleId && interaction.member.roles.cache.has(qRoleId))) {
        return interaction.reply({ embeds: [errorEmbed('You cannot verify while you are quarantined.')], ephemeral: true });
    }

    if (guildCfg.antiraid?.enabled) {
        return interaction.reply({ embeds: [errorEmbed('Verification is currently locked due to active Anti-Raid protection.')], ephemeral: true });
    }

    const roleId = guildCfg.verify?.roleId || DEFAULT_VERIFIED_ROLE_ID;
    const role = interaction.guild.roles.cache.get(roleId);
    if (!role) {
        return interaction.reply({ embeds: [errorEmbed('Verified role no longer exists.')], ephemeral: true });
    }

    if (interaction.member.roles.cache.has(role.id)) {
        return interaction.reply({ embeds: [successEmbed('Already Verified', 'You are already verified!')], ephemeral: true });
    }

    await interaction.member.roles.add(role).catch(() => {});
    return interaction.reply({ embeds: [successEmbed('Verified', `You have been verified and given the ${role} role!`)], ephemeral: true });
}

async function handlePollVote(interaction) {
    const index = parseInt(interaction.customId.split(':')[1], 10);
    const polls = readJson('polls.json', {});
    const poll = polls[interaction.message.id];
    if (!poll) {
        return interaction.reply({ embeds: [errorEmbed('Poll data not found.')], ephemeral: true });
    }

    for (const opt of poll.options) {
        opt.votes = opt.votes.filter((id) => id !== interaction.user.id);
    }
    if (poll.options[index]) {
        poll.options[index].votes.push(interaction.user.id);
    }
    writeJson('polls.json', polls);

    const total = poll.options.reduce((sum, o) => sum + o.votes.length, 0);
    const lines = poll.options.map((o, i) => {
        const pct = total > 0 ? Math.round((o.votes.length / total) * 100) : 0;
        return `**${i + 1}.** ${o.label} — **${o.votes.length}** vote(s) (${pct}%)`;
    });

    const embed = createEmbed({
        title: `📊 ${poll.question}`,
        description: lines.join('\n'),
        color: config.colors.info,
        footer: `Total Votes: ${total}`
    });

    await interaction.update({ embeds: [embed] });
}

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction, client) {
        if (interaction.isChatInputCommand()) {
            if (!interaction.guild || interaction.guild.id !== AUTHORISED_GUILD_ID) {
                return interaction.reply({
                    content: "This server isn't authorised to use this bot, ask <@752225209481691268> to authorise your server",
                    ephemeral: true
                }).catch(() => {});
            }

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
                        await interaction.followUp({ embeds: [errorEmbed('This channel is not an active ticket.')], ephemeral: true });
                    }
                } else if (interaction.customId === 'giveaway_enter') {
                    await handleGiveawayEnter(interaction);
                } else if (interaction.customId === 'suggest_up') {
                    await handleSuggestionVote(interaction, 'up');
                } else if (interaction.customId === 'suggest_down') {
                    await handleSuggestionVote(interaction, 'down');
                } else if (interaction.customId === 'verify_button') {
                    await handleVerifyButton(interaction);
                } else if (interaction.customId.startsWith('poll_vote:')) {
                    await handlePollVote(interaction);
                } else if (interaction.customId.startsWith('ticket_review:')) {
                    await handleTicketReviewAction(interaction);
                }
            } catch (error) {
                console.error(`Error in button ${interaction.customId}:`, error);
            }
            return;
        }

        if (interaction.isStringSelectMenu()) {
            try {
                if (interaction.customId === 'ticket_select') {
                    await handleShowTicketModal(interaction, interaction.values[0]);
                }
            } catch (error) {
                console.error(`Error in select menu ${interaction.customId}:`, error);
            }
            return;
        }

        if (interaction.isModalSubmit()) {
            try {
                if (interaction.customId.startsWith('ticket_modal:')) {
                    await handleTicketModalSubmit(interaction);
                }
            } catch (error) {
                console.error(`Error in modal ${interaction.customId}:`, error);
            }
        }
    }
};
