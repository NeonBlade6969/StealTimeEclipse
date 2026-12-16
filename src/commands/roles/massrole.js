const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runMassRole(guild, moderatorMember, action, targetRoleId, giveRoleId) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
        return { error: 'You need the **Manage Roles** permission.' };
    }
    const targetRole = guild.roles.cache.get(targetRoleId.replace(/[<@&>]/g, ''));
    const giveRole = guild.roles.cache.get(giveRoleId.replace(/[<@&>]/g, ''));
    if (!targetRole || !giveRole) return { error: 'One or both roles could not be found.' };
    if (giveRole.managed || giveRole.position >= guild.members.me.roles.highest.position) {
        return { error: 'I cannot manage the target role to give/remove.' };
    }

    await guild.members.fetch();
    const members = targetRole.members;
    let count = 0;

    for (const member of members.values()) {
        if (action === 'add' && !member.roles.cache.has(giveRole.id)) {
            await member.roles.add(giveRole).catch(() => {});
            count += 1;
        } else if (action === 'remove' && member.roles.cache.has(giveRole.id)) {
            await member.roles.remove(giveRole).catch(() => {});
            count += 1;
        }
    }

    const verb = action === 'add' ? 'Added' : 'Removed';
    return { embed: successEmbed('Mass Role Complete', `${verb} ${giveRole} for **${count}** member(s) with ${targetRole}.`) };
}

module.exports = {
    name: 'massrole',
    description: 'Add or remove a role for everyone holding another role',
    data: new SlashCommandBuilder()
        .setName('massrole')
        .setDescription('Add or remove a role for everyone holding another role')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
        .addStringOption((opt) =>
            opt.setName('action').setDescription('Add or remove').setRequired(true).addChoices(
                { name: 'add', value: 'add' },
                { name: 'remove', value: 'remove' }
            )
        )
        .addRoleOption((opt) => opt.setName('target_role').setDescription('Members with this role').setRequired(true))
        .addRoleOption((opt) => opt.setName('role_to_give').setDescription('Role to add or remove').setRequired(true)),

    async executeSlash(interaction) {
        await interaction.deferReply();
        const action = interaction.options.getString('action', true);
        const targetRole = interaction.options.getRole('target_role', true);
        const giveRole = interaction.options.getRole('role_to_give', true);
        const result = await runMassRole(interaction.guild, interaction.member, action, targetRole.id, giveRole.id);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message, args) {
        const action = args[0]?.toLowerCase();
        if ((action !== 'add' && action !== 'remove') || args.length < 3) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!massrole <add|remove> <@target_role> <@role_to_give>`')] }, 15000);
        }
        const result = await runMassRole(message.guild, message.member, action, args[1], args[2]);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
