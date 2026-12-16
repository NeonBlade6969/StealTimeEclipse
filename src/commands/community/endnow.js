const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { endGiveaway } = require('../../utils/giveaways');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'endnow',
    description: 'End an active giveaway immediately',
    data: new SlashCommandBuilder()
        .setName('endnow')
        .setDescription('End an active giveaway immediately')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addStringOption((opt) => opt.setName('message_id').setDescription('Giveaway message ID').setRequired(true)),

    async executeSlash(interaction, client) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Server** permission.')], ephemeral: true });
        }
        const id = interaction.options.getString('message_id', true);
        const gw = await endGiveaway(client, id);
        if (!gw) return replyAuto(interaction, { embeds: [errorEmbed('Active giveaway not found.')], ephemeral: true });
        return replyAuto(interaction, { embeds: [successEmbed('Giveaway Ended', `Ended **${gw.prize}**.`)], ephemeral: true });
    },

    async executePrefix(message, args, client) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Server** permission.')] }, 5000);
        }
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!endnow <messageId>`')] }, 15000);
        const gw = await endGiveaway(client, args[0]);
        if (!gw) return replyAuto(message, { embeds: [errorEmbed('Active giveaway not found.')] }, 15000);
        return replyAuto(message, { embeds: [successEmbed('Giveaway Ended', `Ended **${gw.prize}**.`)] }, 15000);
    }
};
