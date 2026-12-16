const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'edit',
    description: 'Edit a message previously sent by the bot in this channel',
    data: new SlashCommandBuilder()
        .setName('edit')
        .setDescription('Edit a message previously sent by the bot in this channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addStringOption((opt) => opt.setName('message_id').setDescription('ID of the bot message').setRequired(true))
        .addStringOption((opt) => opt.setName('new_text').setDescription('New message content').setRequired(true)),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Messages** permission.')], ephemeral: true });
        }
        const messageId = interaction.options.getString('message_id', true);
        const newText = interaction.options.getString('new_text', true);
        const msg = await interaction.channel.messages.fetch(messageId).catch(() => null);
        if (!msg || msg.author.id !== interaction.client.user.id) {
            return replyAuto(interaction, { embeds: [errorEmbed('Could not find a bot message with that ID in this channel.')], ephemeral: true });
        }
        await msg.edit({ content: newText });
        return replyAuto(interaction, { embeds: [successEmbed('Message Edited', 'Updated the bot message.')], ephemeral: true });
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Messages** permission.')] }, 5000);
        }
        if (args.length < 2) return replyAuto(message, { embeds: [errorEmbed('Usage: `!edit <message_id> <new_text>`')] }, 15000);
        const msg = await message.channel.messages.fetch(args[0]).catch(() => null);
        if (!msg || msg.author.id !== message.client.user.id) {
            return replyAuto(message, { embeds: [errorEmbed('Could not find a bot message with that ID in this channel.')] }, 15000);
        }
        await msg.edit({ content: args.slice(1).join(' ') });
        return replyAuto(message, { embeds: [successEmbed('Message Edited', 'Updated the bot message.')] }, 15000);
    }
};
