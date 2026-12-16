const { SlashCommandBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { createEmbed, successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

const VERIFY_CHANNEL_ID = '1582874527057322044';
const VERIFIED_ROLE_ID = '1582844623234011186';

async function postVerifyPanel(guild, member) {
    if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        return { error: 'Only administrators can set up the verification panel.' };
    }

    const channel = guild.channels.cache.get(VERIFY_CHANNEL_ID) || await guild.channels.fetch(VERIFY_CHANNEL_ID).catch(() => null);
    if (!channel) {
        return { error: `Verification channel (<#${VERIFY_CHANNEL_ID}>) could not be found.` };
    }

    const role = guild.roles.cache.get(VERIFIED_ROLE_ID) || await guild.roles.fetch(VERIFIED_ROLE_ID).catch(() => null);
    if (!role) {
        return { error: `Verified role (<@&${VERIFIED_ROLE_ID}>) could not be found.` };
    }

    const guilds = readJson('guilds.json', {});
    if (!guilds[guild.id]) guilds[guild.id] = {};
    guilds[guild.id].verify = { channelId: channel.id, roleId: role.id };
    writeJson('guilds.json', guilds);

    const embed = createEmbed({
        title: `Verify in ${guild.name}`,
        description: 'Click the **Verify** button below to gain access to the server!',
        color: config.colors.success
    });
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('verify_button')
            .setLabel('Verify')
            .setStyle(ButtonStyle.Success)
            .setEmoji('✅')
    );

    await channel.send({ embeds: [embed], components: [row] });
    return { embed: successEmbed('Verification Panel Sent', `Posted verification panel in ${channel} for role ${role}.`) };
}

module.exports = {
    name: 'verifypanel',
    description: 'Post the verification panel in the verify channel',
    data: new SlashCommandBuilder()
        .setName('verifypanel')
        .setDescription('Post the verification panel in the verify channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async executeSlash(interaction) {
        const result = await postVerifyPanel(interaction.guild, interaction.member);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed], ephemeral: true });
    },

    async executePrefix(message) {
        const result = await postVerifyPanel(message.guild, message.member);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
