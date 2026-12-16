const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'setbotchannel',
    description: 'Restrict non-moderator bot commands to a single channel',
    data: new SlashCommandBuilder()
        .setName('setbotchannel')
        .setDescription('Restrict non-moderator bot commands to a single channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addChannelOption((opt) => opt.setName('channel').setDescription('Bot commands channel (leave empty to disable)').addChannelTypes(ChannelType.GuildText)),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Server** permission.')], ephemeral: true });
        }
        const channel = interaction.options.getChannel('channel');
        const guilds = readJson('guilds.json', {});
        if (!guilds[interaction.guild.id]) guilds[interaction.guild.id] = {};
        guilds[interaction.guild.id].botChannelId = channel ? channel.id : null;
        writeJson('guilds.json', guilds);
        const msg = channel ? `Non-mod commands are now restricted to ${channel}.` : 'Bot channel restriction disabled.';
        return replyAuto(interaction, { embeds: [successEmbed('Bot Channel Updated', msg)] }, 15000);
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Server** permission.')] }, 15000);
        }
        const guilds = readJson('guilds.json', {});
        if (!guilds[message.guild.id]) guilds[message.guild.id] = {};
        if (args[0]?.toLowerCase() === 'off') {
            guilds[message.guild.id].botChannelId = null;
            writeJson('guilds.json', guilds);
            return replyAuto(message, { embeds: [successEmbed('Bot Channel Updated', 'Bot channel restriction disabled.')] }, 15000);
        }
        const channelId = args[0]?.replace(/[<#>]/g, '');
        const channel = message.guild.channels.cache.get(channelId);
        if (!channel || channel.type !== ChannelType.GuildText) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!setbotchannel <#channel|off>`')] }, 15000);
        }
        guilds[message.guild.id].botChannelId = channel.id;
        writeJson('guilds.json', guilds);
        return replyAuto(message, { embeds: [successEmbed('Bot Channel Updated', `Non-mod commands are now restricted to ${channel}.`)] }, 15000);
    }
};
