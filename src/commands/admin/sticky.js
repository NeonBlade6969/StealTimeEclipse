const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { createEmbed, successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

async function setSticky(channel, member, content) {
    if (!member.permissions.has(PermissionFlagsBits.ManageMessages)) {
        return { error: 'You need the **Manage Messages** permission to set sticky messages.' };
    }
    const guilds = readJson('guilds.json', {});
    if (!guilds[channel.guild.id]) guilds[channel.guild.id] = {};
    if (!guilds[channel.guild.id].sticky) guilds[channel.guild.id].sticky = {};

    const old = guilds[channel.guild.id].sticky[channel.id];
    if (old?.messageId) {
        const oldMsg = await channel.messages.fetch(old.messageId).catch(() => null);
        if (oldMsg) await oldMsg.delete().catch(() => {});
    }

    const sent = await channel.send({
        embeds: [createEmbed({ title: 'Sticky Message', description: content, color: config.colors.warning })]
    });
    guilds[channel.guild.id].sticky[channel.id] = { content, messageId: sent.id };
    writeJson('guilds.json', guilds);
    return { embed: successEmbed('Sticky Message Set', `Sticky message pinned to ${channel}.`) };
}

module.exports = {
    name: 'sticky',
    description: 'Pin a sticky message to the bottom of the current channel',
    data: new SlashCommandBuilder()
        .setName('sticky')
        .setDescription('Pin a sticky message to the bottom of the current channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addStringOption((opt) => opt.setName('message').setDescription('Sticky message text').setRequired(true)),

    async executeSlash(interaction) {
        const text = interaction.options.getString('message', true);
        const result = await setSticky(interaction.channel, interaction.member, text);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed], ephemeral: true });
    },

    async executePrefix(message, args) {
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!sticky <message>`')] }, 15000);
        await message.delete().catch(() => {});
        const result = await setSticky(message.channel, message.member, args.join(' '));
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
    }
};
