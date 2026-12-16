const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'autorole',
    description: 'Set or disable automatic role assignment for new members',
    data: new SlashCommandBuilder()
        .setName('autorole')
        .setDescription('Set or disable automatic role assignment for new members')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addRoleOption((opt) => opt.setName('role').setDescription('Role to assign (leave empty to disable)')),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Server** permission.')], ephemeral: true });
        }
        const role = interaction.options.getRole('role');
        const guilds = readJson('guilds.json', {});
        if (!guilds[interaction.guild.id]) guilds[interaction.guild.id] = {};
        guilds[interaction.guild.id].autoroleId = role ? role.id : null;
        writeJson('guilds.json', guilds);
        const msg = role ? `New members will automatically receive ${role}.` : 'Autorole disabled.';
        return replyAuto(interaction, { embeds: [successEmbed('Autorole Updated', msg)] }, 15000);
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Server** permission.')] }, 15000);
        }
        const guilds = readJson('guilds.json', {});
        if (!guilds[message.guild.id]) guilds[message.guild.id] = {};
        if (args[0]?.toLowerCase() === 'off') {
            guilds[message.guild.id].autoroleId = null;
            writeJson('guilds.json', guilds);
            return replyAuto(message, { embeds: [successEmbed('Autorole Updated', 'Autorole disabled.')] }, 15000);
        }
        const roleId = args[0]?.replace(/[<@&>]/g, '');
        const role = message.guild.roles.cache.get(roleId);
        if (!role) return replyAuto(message, { embeds: [errorEmbed('Usage: `!autorole <@role|off>`')] }, 15000);
        guilds[message.guild.id].autoroleId = role.id;
        writeJson('guilds.json', guilds);
        return replyAuto(message, { embeds: [successEmbed('Autorole Updated', `New members will automatically receive ${role}.`)] }, 15000);
    }
};
