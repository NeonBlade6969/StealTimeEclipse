const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { resolveMember, sendModLogToChannel } = require('../../utils/moderation');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runUnquarantine(guild, moderatorMember, targetInput) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ModerateMembers)) {
        return { error: 'You need the **Moderate Members** permission to unquarantine users.' };
    }

    const member = await resolveMember(guild, targetInput);
    if (!member) return { error: 'Could not find that member.' };

    const guilds = readJson('guilds.json', {});
    const qCfg = guilds[guild.id]?.quarantine;
    if (qCfg?.channelId) {
        const qChannel = guild.channels.cache.get(qCfg.channelId);
        if (qChannel) await qChannel.permissionOverwrites.delete(member.id).catch(() => {});
    }
    if (qCfg?.verifiedRoleId) {
        const role = guild.roles.cache.get(qCfg.verifiedRoleId);
        if (role) await member.roles.add(role).catch(() => {});
    }

    const qData = readJson('quarantine.json', {});
    if (qData[guild.id]) {
        delete qData[guild.id][member.id];
        writeJson('quarantine.json', qData);
    }

    const embed = successEmbed('User Unquarantined', `${member} has been unquarantined by ${moderatorMember}.`);
    await sendModLogToChannel(guild, embed);
    return { embed };
}

module.exports = {
    name: 'unquarantine',
    description: 'Remove a member from quarantine and restore their Verified role',
    data: new SlashCommandBuilder()
        .setName('unquarantine')
        .setDescription('Remove a member from quarantine and restore their Verified role')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption((opt) => opt.setName('user').setDescription('Member to unquarantine').setRequired(true)),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const result = await runUnquarantine(interaction.guild, interaction.member, user.id);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 5000);
    },

    async executePrefix(message, args) {
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!unquarantine <@user>`')] }, 5000);
        const result = await runUnquarantine(message.guild, message.member, args[0]);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 5000);
        return replyAuto(message, { embeds: [result.embed] }, 5000);
    }
};
