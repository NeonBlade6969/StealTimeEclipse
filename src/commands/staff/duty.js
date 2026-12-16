const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

function toggleDuty(guildId, member) {
    if (!member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
        return { error: 'Only staff members can toggle duty status.' };
    }
    const guilds = readJson('guilds.json', {});
    if (!guilds[guildId]) guilds[guildId] = {};
    if (!Array.isArray(guilds[guildId].onDutyStaff)) guilds[guildId].onDutyStaff = [];

    const list = guilds[guildId].onDutyStaff;
    const isOnDuty = list.includes(member.id);
    if (isOnDuty) {
        guilds[guildId].onDutyStaff = list.filter((id) => id !== member.id);
    } else {
        guilds[guildId].onDutyStaff.push(member.id);
    }
    writeJson('guilds.json', guilds);

    return {
        embed: successEmbed(
            'Duty Status Updated',
            `${member} is now **${isOnDuty ? 'OFF-DUTY' : 'ON-DUTY'}**.`
        )
    };
}

module.exports = {
    name: 'duty',
    description: 'Toggle your active staff duty status for ticket and report pings',
    data: new SlashCommandBuilder()
        .setName('duty')
        .setDescription('Toggle your active staff duty status for ticket and report pings')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

    async executeSlash(interaction) {
        const result = toggleDuty(interaction.guild.id, interaction.member);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message) {
        const result = toggleDuty(message.guild.id, message.member);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
