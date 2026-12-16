const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { sendSwordDropEmbed } = require('../../utils/roblox');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'testsword',
    description: 'Send a test sword discovery embed to the configured sword drop channel',
    data: new SlashCommandBuilder()
        .setName('testsword')
        .setDescription('Send a test sword discovery embed to the configured sword drop channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async executeSlash(interaction, client) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return replyAuto(interaction, { embeds: [errorEmbed('Only administrators can run this command.')], ephemeral: true });
        }
        const res = await sendSwordDropEmbed(client, {
            robloxUsername: interaction.user.username,
            robloxDisplayName: interaction.member.displayName,
            swordName: 'Eclipse Blade',
            chance: 120000000,
            caseName: 'Eclipse Case',
            timeAmount: '4,250'
        });
        if (!res.ok) return replyAuto(interaction, { embeds: [errorEmbed(res.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [successEmbed('Test Sent', 'Posted test sword drop embed.')], ephemeral: true });
    },

    async executePrefix(message, args, client) {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return replyAuto(message, { embeds: [errorEmbed('Only administrators can run this command.')] }, 5000);
        }
        const res = await sendSwordDropEmbed(client, {
            robloxUsername: message.author.username,
            robloxDisplayName: message.member.displayName,
            swordName: 'Eclipse Blade',
            chance: 120000000,
            caseName: 'Eclipse Case',
            timeAmount: '4,250'
        });
        if (!res.ok) return replyAuto(message, { embeds: [errorEmbed(res.error)] }, 15000);
        return replyAuto(message, { embeds: [successEmbed('Test Sent', 'Posted test sword drop embed.')] }, 15000);
    }
};
