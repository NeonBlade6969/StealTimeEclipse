const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { rerollGiveaway } = require('../../utils/giveaways');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'reroll',
    description: 'Reroll winners for an ended giveaway',
    data: new SlashCommandBuilder()
        .setName('reroll')
        .setDescription('Reroll winners for an ended giveaway')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addStringOption((opt) => opt.setName('message_id').setDescription('Giveaway message ID').setRequired(true)),

    async executeSlash(interaction, client) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return replyAuto(interaction, { embeds: [errorEmbed('You need the **Manage Server** permission.')], ephemeral: true });
        }
        const id = interaction.options.getString('message_id', true);
        const result = await rerollGiveaway(client, id);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [successEmbed('Giveaway Rerolled', `Rerolled **${result.prize}**.`)], ephemeral: true });
    },

    async executePrefix(message, args, client) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return replyAuto(message, { embeds: [errorEmbed('You need the **Manage Server** permission.')] }, 5000);
        }
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!reroll <messageId>`')] }, 15000);
        const result = await rerollGiveaway(client, args[0]);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [successEmbed('Giveaway Rerolled', `Rerolled **${result.prize}**.`)] }, 15000);
    }
};
