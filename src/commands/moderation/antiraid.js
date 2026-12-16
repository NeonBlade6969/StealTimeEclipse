const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'antiraid',
    description: 'Toggle anti-raid mode with a verification channel',
    data: new SlashCommandBuilder()
        .setName('antiraid')
        .setDescription('Toggle anti-raid mode with a verification channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addStringOption((opt) =>
            opt.setName('state').setDescription('Turn anti-raid on or off').setRequired(true).addChoices(
                { name: 'on', value: 'on' },
                { name: 'off', value: 'off' }
            )
        )
        .addChannelOption((opt) => opt.setName('channel').setDescription('Channel where new joins wait for staff verification').addChannelTypes(ChannelType.GuildText))
        .addRoleOption((opt) => opt.setName('verifiedrole').setDescription('Verified role to remove/grant')),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return replyAuto(interaction, { embeds: [errorEmbed('Only administrators can toggle anti-raid.')], ephemeral: true });
        }

        const state = interaction.options.getString('state', true);
        const guilds = readJson('guilds.json', {});
        if (!guilds[interaction.guild.id]) guilds[interaction.guild.id] = {};

        if (state === 'off') {
            guilds[interaction.guild.id].antiraid = { ...(guilds[interaction.guild.id].antiraid || {}), enabled: false };
            writeJson('guilds.json', guilds);
            return replyAuto(interaction, { embeds: [successEmbed('Anti-Raid Disabled', 'Anti-raid mode is now **OFF**.')] }, 15000);
        }

        const channel = interaction.options.getChannel('channel');
        const role = interaction.options.getRole('verifiedrole');
        if (!channel) {
            return replyAuto(interaction, { embeds: [errorEmbed('Please specify a verification channel when enabling anti-raid.')], ephemeral: true });
        }

        guilds[interaction.guild.id].antiraid = {
            enabled: true,
            channelId: channel.id,
            verifiedRoleId: role?.id || guilds[interaction.guild.id].verify?.roleId || null
        };
        writeJson('guilds.json', guilds);

        return replyAuto(interaction, {
            embeds: [successEmbed('Anti-Raid Enabled', `New members will be routed to ${channel} until verified with \`!verifyuser\`.`)]
        }, 15000);
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return replyAuto(message, { embeds: [errorEmbed('Only administrators can toggle anti-raid.')] }, 5000);
        }

        const state = args[0]?.toLowerCase();
        const guilds = readJson('guilds.json', {});
        if (!guilds[message.guild.id]) guilds[message.guild.id] = {};

        if (state === 'off') {
            guilds[message.guild.id].antiraid = { ...(guilds[message.guild.id].antiraid || {}), enabled: false };
            writeJson('guilds.json', guilds);
            return replyAuto(message, { embeds: [successEmbed('Anti-Raid Disabled', 'Anti-raid mode is now **OFF**.')] }, 15000);
        }

        if (state !== 'on') {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!antiraid on <#channel> [@verifiedRole]` or `!antiraid off`')] }, 15000);
        }

        const channelId = args[1]?.replace(/[<#>]/g, '');
        const channel = message.guild.channels.cache.get(channelId);
        if (!channel) {
            return replyAuto(message, { embeds: [errorEmbed('Please provide a valid channel: `!antiraid on <#channel> [@verifiedRole]`')] }, 15000);
        }

        const roleId = args[2]?.replace(/[<@&>]/g, '') || guilds[message.guild.id].verify?.roleId || null;
        guilds[message.guild.id].antiraid = {
            enabled: true,
            channelId: channel.id,
            verifiedRoleId: roleId
        };
        writeJson('guilds.json', guilds);

        return replyAuto(message, {
            embeds: [successEmbed('Anti-Raid Enabled', `New members will be routed to ${channel} until verified with \`!verifyuser\`.`)]
        }, 15000);
    }
};
