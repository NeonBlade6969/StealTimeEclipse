const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runLock(channel, member, reason) {
    if (!member.permissions.has(PermissionFlagsBits.ManageChannels)) {
        return { error: 'You need the **Manage Channels** permission to lock channels.' };
    }
    await channel.permissionOverwrites.edit(channel.guild.roles.everyone, { SendMessages: false });
    const reasonText = reason ? `\n**Reason:** ${reason}` : '';
    return { embed: successEmbed('Channel Locked', `🔒 ${channel} has been locked.${reasonText}`) };
}

module.exports = {
    name: 'lock',
    description: 'Lock a channel so members cannot send messages',
    data: new SlashCommandBuilder()
        .setName('lock')
        .setDescription('Lock a channel so members cannot send messages')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
        .addChannelOption((opt) => opt.setName('channel').setDescription('Channel to lock').addChannelTypes(ChannelType.GuildText))
        .addStringOption((opt) => opt.setName('reason').setDescription('Reason for locking')),

    async executeSlash(interaction) {
        const channel = interaction.options.getChannel('channel') || interaction.channel;
        const reason = interaction.options.getString('reason');
        const result = await runLock(channel, interaction.member, reason);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message, args) {
        let target = message.channel;
        let reasonArgs = args;
        const maybeId = args[0]?.replace(/[<#>]/g, '');
        if (maybeId && message.guild.channels.cache.has(maybeId)) {
            target = message.guild.channels.cache.get(maybeId);
            reasonArgs = args.slice(1);
        }
        const result = await runLock(target, message.member, reasonArgs.join(' '));
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
