const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { readJson } = require('../../utils/storage');
const { createEmbed } = require('../../utils/embeds');
const config = require('../../config');

async function buildStaffList(guild) {
    await guild.members.fetch();
    const guilds = readJson('guilds.json', {});
    const onDuty = new Set(guilds[guild.id]?.onDutyStaff || []);

    const staff = guild.members.cache.filter(
        (m) =>
            !m.user.bot &&
            (m.permissions.has(PermissionFlagsBits.Administrator) || m.permissions.has(PermissionFlagsBits.ModerateMembers))
    );

    const dutyList = [];
    const adminList = [];
    const modList = [];

    for (const member of staff.values()) {
        const badge = onDuty.has(member.id) ? '🟢 On-Duty' : '⚪ Off-Duty';
        if (onDuty.has(member.id)) dutyList.push(`${member} (${badge})`);
        if (member.permissions.has(PermissionFlagsBits.Administrator)) {
            adminList.push(`${member} (${badge})`);
        } else {
            modList.push(`${member} (${badge})`);
        }
    }

    return createEmbed({
        title: `Staff Directory — ${guild.name}`,
        color: config.colors.primary,
        fields: [
            { name: `On-Duty Staff (${dutyList.length})`, value: dutyList.join('\n') || 'None currently on duty', inline: false },
            { name: `Administrators (${adminList.length})`, value: adminList.join('\n') || 'None', inline: true },
            { name: `Moderators (${modList.length})`, value: modList.join('\n') || 'None', inline: true }
        ]
    });
}

module.exports = {
    name: 'stafflist',
    description: 'Display all moderators and admins with their duty status',
    data: new SlashCommandBuilder()
        .setName('stafflist')
        .setDescription('Display all moderators and admins with their duty status'),

    async executeSlash(interaction) {
        return interaction.reply({ embeds: [await buildStaffList(interaction.guild)] });
    },

    async executePrefix(message) {
        return message.reply({ embeds: [await buildStaffList(message.guild)] });
    }
};
