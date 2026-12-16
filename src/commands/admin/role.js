const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { resolveMember } = require('../../utils/moderation');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

async function resolveRole(guild, input) {
    if (!input) return null;
    const id = input.replace(/[<@&>]/g, '');
    if (/^\d{17,20}$/.test(id)) {
        return guild.roles.cache.get(id) || null;
    }
    const lower = input.toLowerCase();
    return guild.roles.cache.find((r) => r.name.toLowerCase() === lower) || null;
}

const ROLE_GIVER_PERMISSIONS = {
    '1582848202623951069': '1582844618192720003',
    '1582848390813847642': '1582844605047509123',
};

function canGiveSpecificRole(moderatorMember, roleId) {
    for (const [giverRoleId, targetRoleId] of Object.entries(ROLE_GIVER_PERMISSIONS)) {
        if (targetRoleId === roleId && moderatorMember.roles.cache.has(giverRoleId)) {
            return true;
        }
    }
    return false;
}

async function applyRoleChange(guild, moderatorMember, action, memberInput, roleInput) {
    const member = await resolveMember(guild, memberInput);
    if (!member) {
        return { error: 'Could not find that member.' };
    }

    const role = await resolveRole(guild, roleInput);
    if (!role) {
        return { error: 'Could not find that role.' };
    }

    const mode = action === 'toggle'
        ? (member.roles.cache.has(role.id) ? 'remove' : 'add')
        : action;

    const hasSpecificGrant = mode === 'add' && canGiveSpecificRole(moderatorMember, role.id);
    if (!hasSpecificGrant && !moderatorMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
        return { error: 'You need the **Manage Roles** permission to manage roles.' };
    }

    const botMember = guild.members.me;
    if (role.position >= botMember.roles.highest.position || role.managed) {
        return { error: 'I cannot assign or remove that role due to role hierarchy or managed integration.' };
    }

    if (
        !hasSpecificGrant &&
        moderatorMember.id !== guild.ownerId &&
        role.position >= moderatorMember.roles.highest.position
    ) {
        return { error: 'You cannot manage a role equal to or higher than your highest role.' };
    }

    if (mode === 'add') {
        if (member.roles.cache.has(role.id)) {
            return { error: `${member} already has the ${role} role.` };
        }
        await member.roles.add(role);
        return { embed: successEmbed('Role Added', `Added ${role} to ${member}.`) };
    }

    if (!member.roles.cache.has(role.id)) {
        return { error: `${member} does not have the ${role} role.` };
    }
    await member.roles.remove(role);
    return { embed: successEmbed('Role Removed', `Removed ${role} from ${member}.`) };
}

module.exports = {
    name: 'role',
    description: 'Add or remove a role from a member',
    data: new SlashCommandBuilder()
        .setName('role')
        .setDescription('Add or remove a role from a member')
        .addSubcommand((sub) =>
            sub
                .setName('add')
                .setDescription('Add a role to a member')
                .addUserOption((opt) => opt.setName('user').setDescription('Target member').setRequired(true))
                .addRoleOption((opt) => opt.setName('role').setDescription('Role to add').setRequired(true))
        )
        .addSubcommand((sub) =>
            sub
                .setName('remove')
                .setDescription('Remove a role from a member')
                .addUserOption((opt) => opt.setName('user').setDescription('Target member').setRequired(true))
                .addRoleOption((opt) => opt.setName('role').setDescription('Role to remove').setRequired(true))
        ),

    async executeSlash(interaction) {
        const action = interaction.options.getSubcommand();
        const user = interaction.options.getUser('user', true);
        const role = interaction.options.getRole('role', true);
        const result = await applyRoleChange(interaction.guild, interaction.member, action, user.id, role.id);
        if (result.error) {
            return interaction.reply({ embeds: [errorEmbed(result.error)], ephemeral: true });
        }
        return interaction.reply({ embeds: [result.embed] });
    },

    async executePrefix(message, args) {
        if (args.length < 2) {
            return message.reply({ embeds: [errorEmbed('Usage: `!role <add|remove> <@user> <@role|roleName>` or `!role <@user> <@role|roleName>`')] });
        }

        const first = args[0].toLowerCase();
        let action = 'toggle';
        let memberInput = args[0];
        let roleInput = args.slice(1).join(' ');

        if (first === 'add' || first === 'remove') {
            if (args.length < 3) {
                return message.reply({ embeds: [errorEmbed('Usage: `!role <add|remove> <@user> <@role|roleName>`')] });
            }
            action = first;
            memberInput = args[1];
            roleInput = args.slice(2).join(' ');
        }

        const result = await applyRoleChange(message.guild, message.member, action, memberInput, roleInput);
        if (result.error) {
            return message.reply({ embeds: [errorEmbed(result.error)] });
        }
        return message.reply({ embeds: [result.embed] });
    }
};
