const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runUnlock(channel, member) {
    if (!member.permissions.has(PermissionFlagsBits.ManageChannels)) {
        return { error: 'You need the **Manage Channels** permission to unlock channels.' };
    }
    await channel.permissionOverwrites.edit(channel.guild.roles.everyone, { SendMessages: null });
    return { embed: successEmbed('Channel Unlocked', `🔓 ${channel} has been unlocked.`) };
}

module.exports = {
    name: 'unlock',
    description: 'Unlock a previously locked channel',
    data: new SlashCommandBuilder()
        .setName('unlock')
        .setDescription('Unlock a previously locked channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
        .addChannelOption((opt) => opt.setName('channel').setDescription('Channel to unlock').addChannelTypes(ChannelType.GuildText)),

    async executeSlash(interaction) {
        const channel = interaction.options.getChannel('channel') || interaction.channel;
        const result = await runUnlock(channel, interaction.member);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message, args) {
        let target = message.channel;
        const maybeId = args[0]?.replace(/[<#>]/g, '');
        if (maybeId && message.guild.channels.cache.has(maybeId)) {
            target = message.guild.channels.cache.get(maybeId);
        }
        const result = await runUnlock(target, message.member);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
