const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { createEmbed, successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
    name: 'announce',
    aliases: ['annoounce'],
    description: 'Send an official announcement to a channel',
    data: new SlashCommandBuilder()
        .setName('announce')
        .setDescription('Send an official announcement to a channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addChannelOption((opt) => opt.setName('channel').setDescription('Target channel').addChannelTypes(ChannelType.GuildText).setRequired(true))
        .addStringOption((opt) => opt.setName('message').setDescription('Announcement text').setRequired(true))
        .addStringOption((opt) => opt.setName('title').setDescription('Announcement title')),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Messages** permission.')], ephemeral: true });
        }
        const channel = interaction.options.getChannel('channel', true);
        const text = interaction.options.getString('message', true);
        const title = interaction.options.getString('title') || '📢 Announcement';
        await channel.send({ embeds: [createEmbed({ title, description: text, color: config.colors.primary })] });
        return replyAuto(interaction, { embeds: [successEmbed('Announcement Sent', `Posted announcement in ${channel}.`)], ephemeral: true });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Messages** permission.')] }, 5000);
        }
        const channelId = args[0]?.replace(/[<#>]/g, '');
        const channel = message.guild.channels.cache.get(channelId);
        const text = args.slice(1).join(' ');
        if (!channel || channel.type !== ChannelType.GuildText || !text) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!announce <#channel> <message>`')] }, 15000);
        }
        await channel.send({ embeds: [createEmbed({ title: '📢 Announcement', description: text, color: config.colors.primary })] });
        await message.delete().catch(() => {});
    }
};
