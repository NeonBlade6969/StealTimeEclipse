const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

module.exports = {
    name: 'say',
    description: 'Send a message as the bot',
    data: new SlashCommandBuilder()
        .setName('say')
        .setDescription('Send a message as the bot')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addStringOption((opt) => opt.setName('message').setDescription('Message to send').setRequired(true))
        .addChannelOption((opt) =>
            opt.setName('channel').setDescription('Target channel').addChannelTypes(ChannelType.GuildText)
        ),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return interaction.reply({ embeds: [errorEmbed('You need the **Manage Messages** permission to use this command.')], ephemeral: true });
        }

        const text = interaction.options.getString('message', true);
        const channel = interaction.options.getChannel('channel') || interaction.channel;

        await channel.send({ content: text });
        return interaction.reply({
            embeds: [successEmbed('Message Sent', `Sent message to ${channel}.`)],
            ephemeral: true
        });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return message.reply({ embeds: [errorEmbed('You need the **Manage Messages** permission to use this command.')] });
        }

        if (!args.length) {
            return message.reply({ embeds: [errorEmbed('Usage: `!say [#channel] <message>`')] });
        }

        let targetChannel = message.channel;
        let textArgs = args;

        const maybeChannelId = args[0].replace(/[<#>]/g, '');
        if (/^\d{17,20}$/.test(maybeChannelId) && message.guild.channels.cache.has(maybeChannelId)) {
            targetChannel = message.guild.channels.cache.get(maybeChannelId);
            textArgs = args.slice(1);
        }

        const text = textArgs.join(' ').trim();
        if (!text) {
            return message.reply({ embeds: [errorEmbed('Please provide a message to send.')] });
        }

        await targetChannel.send({ content: text });
        await message.delete().catch(() => {});
    }
};
