const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { parseDuration, resolveMember } = require('../../utils/moderation');
const { addTimer } = require('../../utils/timers');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runTempRole(guild, moderatorMember, targetInput, roleInput, durationInput) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
        return { error: 'You need the **Manage Roles** permission.' };
    }
    const member = await resolveMember(guild, targetInput);
    if (!member) return { error: 'Member not found.' };

    const roleId = roleInput.replace(/[<@&>]/g, '');
    const role = guild.roles.cache.get(roleId) || guild.roles.cache.find((r) => r.name.toLowerCase() === roleInput.toLowerCase());
    if (!role) return { error: 'Role not found.' };

    const parsed = parseDuration(durationInput, 365 * 24 * 60 * 60 * 1000);
    if (!parsed) return { error: 'Invalid duration. Example: `1h`, `24h`, `7d`.' };

    if (role.managed || role.position >= guild.members.me.roles.highest.position) {
        return { error: 'I cannot assign that role.' };
    }

    await member.roles.add(role);
    addTimer({
        type: 'temprole',
        guildId: guild.id,
        userId: member.id,
        roleId: role.id,
        expiresAt: Date.now() + parsed.ms
    });

    return { embed: successEmbed('Temporary Role Assigned', `Gave ${role} to ${member} for **${parsed.label}**.`) };
}

module.exports = {
    name: 'temprole',
    description: 'Assign a role to a member that expires after a duration',
    data: new SlashCommandBuilder()
        .setName('temprole')
        .setDescription('Assign a role to a member that expires after a duration')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
        .addUserOption((opt) => opt.setName('user').setDescription('Target member').setRequired(true))
        .addRoleOption((opt) => opt.setName('role').setDescription('Role to assign').setRequired(true))
        .addStringOption((opt) => opt.setName('duration').setDescription('Duration (e.g. 24h, 7d)').setRequired(true)),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const role = interaction.options.getRole('role', true);
        const duration = interaction.options.getString('duration', true);
        const result = await runTempRole(interaction.guild, interaction.member, user.id, role.id, duration);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message, args) {
        if (args.length < 3) return replyAuto(message, { embeds: [errorEmbed('Usage: `!temprole <@user> <@role> <duration>`')] }, 15000);
        const result = await runTempRole(message.guild, message.member, args[0], args[1], args[2]);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
