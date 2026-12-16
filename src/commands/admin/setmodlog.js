const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'setmodlog',
    description: 'Set or disable the automatic moderation log channel',
    data: new SlashCommandBuilder()
        .setName('setmodlog')
        .setDescription('Set or disable the automatic moderation log channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addChannelOption((opt) => opt.setName('channel').setDescription('Mod log channel (leave empty to disable)').addChannelTypes(ChannelType.GuildText)),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Server** permission.')], ephemeral: true });
        }
        const channel = interaction.options.getChannel('channel');
        const guilds = readJson('guilds.json', {});
        if (!guilds[interaction.guild.id]) guilds[interaction.guild.id] = {};
        guilds[interaction.guild.id].modLogChannelId = channel ? channel.id : null;
        writeJson('guilds.json', guilds);
        const msg = channel ? `Moderation logs will be sent to ${channel}.` : 'Moderation log channel disabled.';
        return replyAuto(interaction, { embeds: [successEmbed('Mod Log Updated', msg)] }, 15000);
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Server** permission.')] }, 15000);
        }
        const guilds = readJson('guilds.json', {});
        if (!guilds[message.guild.id]) guilds[message.guild.id] = {};
        if (args[0]?.toLowerCase() === 'off') {
            guilds[message.guild.id].modLogChannelId = null;
            writeJson('guilds.json', guilds);
            return replyAuto(message, { embeds: [successEmbed('Mod Log Updated', 'Moderation log channel disabled.')] }, 15000);
        }
        const channelId = args[0]?.replace(/[<#>]/g, '');
        const channel = message.guild.channels.cache.get(channelId);
        if (!channel || channel.type !== ChannelType.GuildText) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!setmodlog <#channel|off>`')] }, 15000);
        }
        guilds[message.guild.id].modLogChannelId = channel.id;
        writeJson('guilds.json', guilds);
        return replyAuto(message, { embeds: [successEmbed('Mod Log Updated', `Moderation logs will be sent to ${channel}.`)] }, 15000);
    }
};
