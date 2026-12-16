const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runRoleAll(guild, moderatorMember, roleInput) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
        return { error: 'You need the **Manage Roles** permission.' };
    }

    const roleId = String(roleInput || '').replace(/[<@&>]/g, '');
    const role = guild.roles.cache.get(roleId) || guild.roles.cache.find((r) => r.name.toLowerCase() === String(roleInput || '').toLowerCase());
    if (!role) return { error: 'Could not find that role.' };
    if (role.managed || role.position >= guild.members.me.roles.highest.position) {
        return { error: 'I cannot manage that role due to role hierarchy or managed integration.' };
    }

    await guild.members.fetch();
    let count = 0;
    for (const member of guild.members.cache.values()) {
        if (!member.roles.cache.has(role.id)) {
            await member.roles.add(role).catch(() => {});
            count += 1;
        }
    }

    return { embed: successEmbed('Role All Complete', `Added ${role} to **${count}** member(s).`) };
}

module.exports = {
    name: 'roleall',
    description: 'Give a role to everybody in the server',
    data: new SlashCommandBuilder()
        .setName('roleall')
        .setDescription('Give a role to everybody in the server')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
        .addRoleOption((opt) => opt.setName('role').setDescription('Role to give everyone').setRequired(true)),

    async executeSlash(interaction) {
        await interaction.deferReply();
        const role = interaction.options.getRole('role', true);
        const result = await runRoleAll(interaction.guild, interaction.member, role.id);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message, args) {
        if (!args[0]) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!roleall <@role>`')] }, 15000);
        }
        const result = await runRoleAll(message.guild, message.member, args[0]);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
