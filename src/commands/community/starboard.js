const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'starboard',
    description: 'Configure the starboard channel and upvote threshold for suggestions',
    data: new SlashCommandBuilder()
        .setName('starboard')
        .setDescription('Configure the starboard channel and upvote threshold for suggestions')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addChannelOption((opt) => opt.setName('channel').setDescription('Starboard channel').addChannelTypes(ChannelType.GuildText).setRequired(true))
        .addIntegerOption((opt) => opt.setName('upvotes').setDescription('Required upvotes').setRequired(true).setMinValue(1)),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Server** permission.')], ephemeral: true });
        }
        const channel = interaction.options.getChannel('channel', true);
        const threshold = interaction.options.getInteger('upvotes', true);
        const guilds = readJson('guilds.json', {});
        if (!guilds[interaction.guild.id]) guilds[interaction.guild.id] = {};
        guilds[interaction.guild.id].starboard = { channelId: channel.id, threshold };
        writeJson('guilds.json', guilds);
        return replyAuto(interaction, { embeds: [successEmbed('Starboard Configured', `Suggestions with **${threshold}+** upvotes will be sent to ${channel}.`)] }, 15000);
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Server** permission.')] }, 5000);
        }
        const channel = message.guild.channels.cache.get(args[0]?.replace(/[<#>]/g, ''));
        const threshold = parseInt(args[1], 10);
        if (!channel || channel.type !== ChannelType.GuildText || isNaN(threshold) || threshold < 1) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!starboard <#channel> <upvoteAmount>`')] }, 15000);
        }
        const guilds = readJson('guilds.json', {});
        if (!guilds[message.guild.id]) guilds[message.guild.id] = {};
        guilds[message.guild.id].starboard = { channelId: channel.id, threshold };
        writeJson('guilds.json', guilds);
        return replyAuto(message, { embeds: [successEmbed('Starboard Configured', `Suggestions with **${threshold}+** upvotes will be sent to ${channel}.`)] }, 15000);
    }
};
