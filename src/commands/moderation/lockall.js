const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runLockAll(guild, member, unlock = false) {
    if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        return { error: 'You need the **Administrator** permission to lock all channels.' };
    }
    const textChannels = guild.channels.cache.filter((c) => c.type === ChannelType.GuildText);
    let count = 0;
    for (const ch of textChannels.values()) {
        await ch.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: unlock ? null : false }).catch(() => {});
        count += 1;
    }
    return {
        embed: successEmbed(
            unlock ? 'Server Unlocked' : 'Server Locked',
            `${unlock ? '🔓 Unlocked' : '🔒 Locked'} **${count}** text channel(s).`
        )
    };
}

module.exports = {
    name: 'lockall',
    description: 'Lock or unlock all text channels in the server',
    data: new SlashCommandBuilder()
        .setName('lockall')
        .setDescription('Lock or unlock all text channels in the server')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addBooleanOption((opt) => opt.setName('unlock').setDescription('Set true to unlock all channels instead')),

    async executeSlash(interaction) {
        const unlock = interaction.options.getBoolean('unlock') || false;
        await interaction.deferReply();
        const result = await runLockAll(interaction.guild, interaction.member, unlock);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message, args) {
        const unlock = args[0]?.toLowerCase() === 'unlock' || args[0]?.toLowerCase() === 'off';
        const result = await runLockAll(message.guild, message.member, unlock);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
