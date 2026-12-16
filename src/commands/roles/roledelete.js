const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'roledelete',
    description: 'Delete an existing server role',
    data: new SlashCommandBuilder()
        .setName('roledelete')
        .setDescription('Delete an existing server role')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
        .addRoleOption((opt) => opt.setName('role').setDescription('Role to delete').setRequired(true)),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Roles** permission.')], ephemeral: true });
        }
        const role = interaction.options.getRole('role', true);
        if (role.managed || role.position >= interaction.guild.members.me.roles.highest.position) {
            return replyAuto(interaction, { embeds: [errorEmbed('I cannot delete that role.')], ephemeral: true });
        }
        const roleName = role.name;
        await role.delete();
        return replyAuto(interaction, { embeds: [successEmbed('Role Deleted', `Deleted role **${roleName}**.`)] }, 15000);
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Roles** permission.')] }, 15000);
        }
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!roledelete <@role|roleName>`')] }, 15000);
        const query = args.join(' ');
        const id = query.replace(/[<@&>]/g, '');
        const role = message.guild.roles.cache.get(id) || message.guild.roles.cache.find((r) => r.name.toLowerCase() === query.toLowerCase());
        if (!role) return replyAuto(message, { embeds: [errorEmbed('Role not found.')] }, 15000);
        if (role.managed || role.position >= message.guild.members.me.roles.highest.position) {
            return replyAuto(message, { embeds: [errorEmbed('I cannot delete that role.')] }, 15000);
        }
        const roleName = role.name;
        await role.delete();
        return replyAuto(message, { embeds: [successEmbed('Role Deleted', `Deleted role **${roleName}**.`)] }, 15000);
    }
};
