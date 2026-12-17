const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { createEmbed, successEmbed, errorEmbed } = require('../../utils/embeds');
const config = require('../../config');

function parseColor(input) {
    if (!input) return config.colors.primary;
    const clean = input.replace(/^#/, '');
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return config.colors.primary;
    return parseInt(clean, 16);
}

async function resolveEmojis(text, guild) {
    if (!text || !guild) return text;
    if (guild.emojis.cache.size === 0) {
        await guild.emojis.fetch().catch(() => {});
    }
    return text.replace(/(?<!<a?):([a-zA-Z0-9_]+):(?!\d+>)/g, (match, name) => {
        const emoji = guild.emojis.cache.find((e) => e.name.toLowerCase() === name.toLowerCase());
        return emoji ? emoji.toString() : match;
    });
}

module.exports = {
    name: 'embed',
    description: 'Send a custom embed message',
    data: new SlashCommandBuilder()
        .setName('embed')
        .setDescription('Send a custom embed message')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addStringOption((opt) => opt.setName('title').setDescription('Embed title').setRequired(true))
        .addStringOption((opt) => opt.setName('description').setDescription('Embed description').setRequired(true))
        .addStringOption((opt) => opt.setName('color').setDescription('Hex color (e.g. #7c3aed)'))
        .addStringOption((opt) => opt.setName('footer').setDescription('Custom footer text'))
        .addChannelOption((opt) =>
            opt.setName('channel').setDescription('Target channel').addChannelTypes(ChannelType.GuildText)
        ),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return interaction.reply({ embeds: [errorEmbed('You need the **Manage Messages** permission to use this command.')], ephemeral: true });
        }

        const title = await resolveEmojis(interaction.options.getString('title', true), interaction.guild);
        const description = await resolveEmojis(interaction.options.getString('description', true), interaction.guild);
        const color = parseColor(interaction.options.getString('color'));
        const footer = interaction.options.getString('footer');
        const channel = interaction.options.getChannel('channel') || interaction.channel;

        const embed = createEmbed({ title, description, color, footer });
        await channel.send({ embeds: [embed] });

        return interaction.reply({
            embeds: [successEmbed('Embed Sent', `Posted embed in ${channel}.`)],
            ephemeral: true
        });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return message.reply({ embeds: [errorEmbed('You need the **Manage Messages** permission to use this command.')] });
        }

        let targetChannel = message.channel;
        let rawContent = message.content.replace(/^\S+\s*/, '');

        if (args[0]) {
            const maybeChannelId = args[0].replace(/[<#>]/g, '');
            if (/^\d{17,20}$/.test(maybeChannelId) && message.guild.channels.cache.has(maybeChannelId)) {
                targetChannel = message.guild.channels.cache.get(maybeChannelId);
                rawContent = rawContent.replace(/^<#\d{17,20}>\s*/, '');
            }
        }

        const parts = rawContent.split('|').map((p) => p.trim());
        const title = await resolveEmojis(parts[0], message.guild);
        const description = await resolveEmojis(parts[1], message.guild);
        const color = parseColor(parts[2]);

        if (!title || !description) {
            return message.reply({
                embeds: [errorEmbed('Usage: `!embed [#channel] <title> | <description> | [hexColor]`')]
            });
        }

        const embed = createEmbed({ title, description, color });
        await targetChannel.send({ embeds: [embed] });
        await message.delete().catch(() => {});
    }
};
