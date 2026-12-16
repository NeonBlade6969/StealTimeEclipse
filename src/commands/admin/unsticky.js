const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function removeSticky(channel, member) {
    if (!member.permissions.has(PermissionFlagsBits.ManageMessages)) {
        return { error: 'You need the **Manage Messages** permission.' };
    }
    const guilds = readJson('guilds.json', {});
    const sticky = guilds[channel.guild.id]?.sticky?.[channel.id];
    if (!sticky) return { error: 'There is no active sticky message in this channel.' };

    if (sticky.messageId) {
        const oldMsg = await channel.messages.fetch(sticky.messageId).catch(() => null);
        if (oldMsg) await oldMsg.delete().catch(() => {});
    }
    delete guilds[channel.guild.id].sticky[channel.id];
    writeJson('guilds.json', guilds);
    return { embed: successEmbed('Sticky Removed', `Removed the sticky message from ${channel}.`) };
}

module.exports = {
    name: 'unsticky',
    description: 'Remove the active sticky message from the current channel',
    data: new SlashCommandBuilder()
        .setName('unsticky')
        .setDescription('Remove the active sticky message from the current channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

    async executeSlash(interaction) {
        const result = await removeSticky(interaction.channel, interaction.member);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message) {
        const result = await removeSticky(message.channel, message.member);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
