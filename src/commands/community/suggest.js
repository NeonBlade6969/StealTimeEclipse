const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { createEmbed, successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

async function postSuggestion(guild, author, content) {
    const guilds = readJson('guilds.json', {});
    const channelId = guilds[guild.id]?.suggestChannelId;
    if (!channelId) return { error: 'Suggestions channel is not set up. An admin must run `!suggest setup <#channel>`.' };

    const channel = guild.channels.cache.get(channelId);
    if (!channel) return { error: 'Configured suggestions channel no longer exists.' };

    const embed = createEmbed({
        title: '💡 New Suggestion',
        description: content,
        color: config.colors.primary,
        fields: [
            { name: 'Suggested By', value: `${author}`, inline: true },
            { name: 'Upvotes', value: '0', inline: true },
            { name: 'Downvotes', value: '0', inline: true }
        ]
    });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('suggest_up').setLabel('Upvote').setStyle(ButtonStyle.Success).setEmoji('👍'),
        new ButtonBuilder().setCustomId('suggest_down').setLabel('Downvote').setStyle(ButtonStyle.Danger).setEmoji('👎')
    );

    const msg = await channel.send({ embeds: [embed], components: [row] });
    const data = readJson('suggestions.json', {});
    data[msg.id] = {
        guildId: guild.id,
        channelId: channel.id,
        authorId: author.id,
        content,
        upvotes: [],
        downvotes: [],
        starred: false
    };
    writeJson('suggestions.json', data);
    return { channel };
}

module.exports = {
    name: 'suggest',
    description: 'Submit a suggestion or configure the suggestions channel',
    data: new SlashCommandBuilder()
        .setName('suggest')
        .setDescription('Submit a suggestion or configure the suggestions channel')
        .addSubcommand((sub) =>
            sub
                .setName('send')
                .setDescription('Submit a new suggestion')
                .addStringOption((opt) => opt.setName('idea').setDescription('Your suggestion').setRequired(true))
        )
        .addSubcommand((sub) =>
            sub
                .setName('setup')
                .setDescription('Set the suggestions channel (Admin only)')
                .addChannelOption((opt) => opt.setName('channel').setDescription('Suggestions channel').addChannelTypes(ChannelType.GuildText).setRequired(true))
        ),

    async executeSlash(interaction) {
        const sub = interaction.options.getSubcommand();
        if (sub === 'setup') {
            if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
                return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Server** permission.')], ephemeral: true });
            }
            const channel = interaction.options.getChannel('channel', true);
            const guilds = readJson('guilds.json', {});
            if (!guilds[interaction.guild.id]) guilds[interaction.guild.id] = {};
            guilds[interaction.guild.id].suggestChannelId = channel.id;
            writeJson('guilds.json', guilds);
            return replyAuto(interaction, { embeds: [successEmbed('Suggestions Configured', `Suggestions channel set to ${channel}.`)] }, 15000);
        }

        const idea = interaction.options.getString('idea', true);
        const result = await postSuggestion(interaction.guild, interaction.user, idea);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [successEmbed('Suggestion Submitted', `Your suggestion has been posted in ${result.channel}.`)], ephemeral: true });
    },

    async executePrefix(message, args) {
        if (args[0]?.toLowerCase() === 'setup') {
            if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
                return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Server** permission.')] }, 5000);
            }
            const channel = message.guild.channels.cache.get(args[1]?.replace(/[<#>]/g, ''));
            if (!channel || channel.type !== ChannelType.GuildText) {
                return replyAuto(message, { embeds: [errorEmbed('Usage: `!suggest setup <#channel>`')] }, 15000);
            }
            const guilds = readJson('guilds.json', {});
            if (!guilds[message.guild.id]) guilds[message.guild.id] = {};
            guilds[message.guild.id].suggestChannelId = channel.id;
            writeJson('guilds.json', guilds);
            return replyAuto(message, { embeds: [successEmbed('Suggestions Configured', `Suggestions channel set to ${channel}.`)] }, 15000);
        }

        const idea = args.join(' ').trim();
        if (!idea) {
            await message.delete().catch(() => {});
            return;
        }
        const result = await postSuggestion(message.guild, message.author, idea);
        await message.delete().catch(() => {});
        if (result.error) {
            return replyAuto(message.channel, { embeds: [errorEmbed(result.error)] }, 5000).catch(() => {});
        }
    }
};
