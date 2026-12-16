const { SlashCommandBuilder } = require('discord.js');
const { createEmbed, errorEmbed } = require('../../utils/embeds');

function buildRoleInfoEmbed(role) {
    const unix = Math.floor(role.createdTimestamp / 1000);
    return createEmbed({
        title: `Role Info — ${role.name}`,
        color: role.color || 0x7c3aed,
        fields: [
            { name: 'ID', value: role.id, inline: true },
            { name: 'Color', value: role.hexColor, inline: true },
            { name: 'Members', value: String(role.members.size), inline: true },
            { name: 'Mentionable', value: role.mentionable ? 'Yes' : 'No', inline: true },
            { name: 'Hoisted', value: role.hoist ? 'Yes' : 'No', inline: true },
            { name: 'Created', value: `<t:${unix}:R>`, inline: true }
        ]
    });
}

module.exports = {
    name: 'roleinfo',
    description: 'Show information about a server role',
    data: new SlashCommandBuilder()
        .setName('roleinfo')
        .setDescription('Show information about a server role')
        .addRoleOption((opt) => opt.setName('role').setDescription('Role to inspect').setRequired(true)),

    async executeSlash(interaction) {
        const role = interaction.options.getRole('role', true);
        return interaction.reply({ embeds: [buildRoleInfoEmbed(role)] });
    },

    async executePrefix(message, args) {
        if (!args[0]) return message.reply({ embeds: [errorEmbed('Usage: `!roleinfo <@role|roleName>`')] });
        const query = args.join(' ');
        const id = query.replace(/[<@&>]/g, '');
        const role = message.guild.roles.cache.get(id) || message.guild.roles.cache.find((r) => r.name.toLowerCase() === query.toLowerCase());
        if (!role) return message.reply({ embeds: [errorEmbed('Role not found.')] });
        return message.reply({ embeds: [buildRoleInfoEmbed(role)] });
    }
};
