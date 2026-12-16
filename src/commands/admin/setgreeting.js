const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

const GUILDS_FILE = 'guilds.json';

function updateGreeting(guildId, greetingConfig) {
    const data = readJson(GUILDS_FILE, {});
    if (!data[guildId]) data[guildId] = {};
    data[guildId].greeting = greetingConfig;
    writeJson(GUILDS_FILE, data);
}

module.exports = {
    name: 'setgreeting',
    aliases: ['greeting'],
    description: 'Configure or disable the server welcome greeting message',
    data: new SlashCommandBuilder()
        .setName('setgreeting')
        .setDescription('Configure or disable the server welcome greeting message')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addChannelOption((opt) =>
            opt
                .setName('channel')
                .setDescription('Channel to send greeting messages in')
                .addChannelTypes(ChannelType.GuildText)
        )
        .addStringOption((opt) =>
            opt
                .setName('message')
                .setDescription('Greeting message (supports {user}, {username}, {server}, {memberCount})')
        )
        .addBooleanOption((opt) =>
            opt.setName('enabled').setDescription('Set to false to disable greetings')
        ),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return interaction.reply({ embeds: [errorEmbed('You need the **Manage Server** permission to configure greetings.')], ephemeral: true });
        }

        const enabled = interaction.options.getBoolean('enabled');
        if (enabled === false) {
            updateGreeting(interaction.guild.id, { enabled: false, channelId: null, message: null });
            return interaction.reply({ embeds: [successEmbed('Greeting Disabled', 'Welcome greetings have been turned off.')] });
        }

        const channel = interaction.options.getChannel('channel');
        const msg = interaction.options.getString('message');
        if (!channel || !msg) {
            return interaction.reply({
                embeds: [errorEmbed('Please provide both `channel` and `message`, or set `enabled: false` to disable.')],
                ephemeral: true
            });
        }

        updateGreeting(interaction.guild.id, {
            enabled: true,
            channelId: channel.id,
            message: msg
        });

        return interaction.reply({
            embeds: [
                successEmbed(
                    'Greeting Configured',
                    `**Channel:** ${channel}\n**Message:** ${msg}\n\nPlaceholders: \`{user}\`, \`{username}\`, \`{server}\`, \`{memberCount}\``
                )
            ]
        });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return message.reply({ embeds: [errorEmbed('You need the **Manage Server** permission to configure greetings.')] });
        }

        if (args[0]?.toLowerCase() === 'off' || args[0]?.toLowerCase() === 'disable') {
            updateGreeting(message.guild.id, { enabled: false, channelId: null, message: null });
            return message.reply({ embeds: [successEmbed('Greeting Disabled', 'Welcome greetings have been turned off.')] });
        }

        const channelId = args[0]?.replace(/[<#>]/g, '');
        const channel = message.guild.channels.cache.get(channelId);
        const msg = args.slice(1).join(' ');

        if (!channel || channel.type !== ChannelType.GuildText || !msg) {
            return message.reply({
                embeds: [errorEmbed('Usage: `!setgreeting <#channel> <message>` or `!setgreeting off`')]
            });
        }

        updateGreeting(message.guild.id, {
            enabled: true,
            channelId: channel.id,
            message: msg
        });

        return message.reply({
            embeds: [
                successEmbed(
                    'Greeting Configured',
                    `**Channel:** ${channel}\n**Message:** ${msg}\n\nPlaceholders: \`{user}\`, \`{username}\`, \`{server}\`, \`{memberCount}\``
                )
            ]
        });
    }
};
