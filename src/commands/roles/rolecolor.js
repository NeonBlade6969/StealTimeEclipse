const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { parseColorInput } = require('../../utils/moderation');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'rolecolor',
    description: 'Update the hex or RGB color of an existing role',
    data: new SlashCommandBuilder()
        .setName('rolecolor')
        .setDescription('Update the hex or RGB color of an existing role')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
        .addRoleOption((opt) => opt.setName('role').setDescription('Role to update').setRequired(true))
        .addStringOption((opt) => opt.setName('color').setDescription('Hex (#ff0000) or RGB (255,0,0)').setRequired(true)),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Roles** permission.')], ephemeral: true });
        }
        const role = interaction.options.getRole('role', true);
        const color = parseColorInput(interaction.options.getString('color', true));
        if (color === null) return replyAuto(interaction, { embeds: [errorEmbed('Invalid color. Use `#hex` or `R,G,B`.')], ephemeral: true });
        if (role.position >= interaction.guild.members.me.roles.highest.position) {
            return replyAuto(interaction, { embeds: [errorEmbed('I cannot edit that role.')], ephemeral: true });
        }
        await role.setColor(color);
        return replyAuto(interaction, { embeds: [successEmbed('Role Color Updated', `Updated color for ${role}.`)] }, 15000);
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Roles** permission.')] }, 15000);
        }
        if (args.length < 2) return replyAuto(message, { embeds: [errorEmbed('Usage: `!rolecolor <@role> <hex_or_rgb>`')] }, 15000);
        const roleId = args[0].replace(/[<@&>]/g, '');
        const role = message.guild.roles.cache.get(roleId);
        if (!role) return replyAuto(message, { embeds: [errorEmbed('Role not found.')] }, 15000);
        const color = parseColorInput(args.slice(1).join(' '));
        if (color === null) return replyAuto(message, { embeds: [errorEmbed('Invalid color. Use `#hex` or `R,G,B`.')] }, 15000);
        if (role.position >= message.guild.members.me.roles.highest.position) {
            return replyAuto(message, { embeds: [errorEmbed('I cannot edit that role.')] }, 15000);
        }
        await role.setColor(color);
        return replyAuto(message, { embeds: [successEmbed('Role Color Updated', `Updated color for ${role}.`)] }, 15000);
    }
};
