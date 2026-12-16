const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { parseColorInput } = require('../../utils/moderation');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

module.exports = {
    name: 'rolecreate',
    description: 'Create a new server role with an optional hex or RGB color',
    data: new SlashCommandBuilder()
        .setName('rolecreate')
        .setDescription('Create a new server role with an optional hex or RGB color')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
        .addStringOption((opt) => opt.setName('name').setDescription('Role name').setRequired(true))
        .addStringOption((opt) => opt.setName('color').setDescription('Hex (#7c3aed) or RGB (124,58,237)')),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Roles** permission.')], ephemeral: true });
        }
        const name = interaction.options.getString('name', true);
        const colorInput = interaction.options.getString('color');
        const color = colorInput ? parseColorInput(colorInput) : config.colors.primary;
        if (colorInput && color === null) {
            return replyAuto(interaction, { embeds: [errorEmbed('Invalid color. Use `#hex` or `R,G,B`.')], ephemeral: true });
        }
        const role = await interaction.guild.roles.create({ name, color });
        return replyAuto(interaction, { embeds: [successEmbed('Role Created', `Created role ${role}.`)] }, 15000);
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Roles** permission.')] }, 15000);
        }
        if (!args[0]) {
            return replyAuto(message, { embeds: [errorEmbed('Usage: `!rolecreate <name> [hex_or_rgb]`')] }, 15000);
        }
        let color = config.colors.primary;
        let name = args.join(' ');
        const last = args[args.length - 1];
        const parsedLast = parseColorInput(last);
        if (args.length > 1 && parsedLast !== null) {
            color = parsedLast;
            name = args.slice(0, -1).join(' ');
        } else if (args.length > 3) {
            const lastThree = args.slice(-3).join(' ');
            const parsedRgb = parseColorInput(lastThree);
            if (parsedRgb !== null) {
                color = parsedRgb;
                name = args.slice(0, -3).join(' ');
            }
        }
        const role = await message.guild.roles.create({ name, color });
        return replyAuto(message, { embeds: [successEmbed('Role Created', `Created role ${role}.`)] }, 15000);
    }
};
