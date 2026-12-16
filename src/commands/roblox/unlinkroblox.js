const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { unlinkRobloxAccount } = require('../../utils/roblox');
const { resolveMember } = require('../../utils/moderation');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'unlinkroblox',
    description: 'Unlink a user\'s Roblox account from their Discord account (Admin only)',
    data: new SlashCommandBuilder()
        .setName('unlinkroblox')
        .setDescription('Unlink a user\'s Roblox account from their Discord account (Admin only)')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addUserOption((opt) => opt.setName('user').setDescription('Discord user to unlink').setRequired(true)),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return replyAuto(interaction, { embeds: [errorEmbed('Only administrators can unlink Roblox accounts.')], ephemeral: true });
        }
        const user = interaction.options.getUser('user', true);
        const ok = unlinkRobloxAccount(user.id);
        if (!ok) return replyAuto(interaction, { embeds: [errorEmbed(`${user} does not have a linked Roblox account.`)], ephemeral: true });
        return replyAuto(interaction, { embeds: [successEmbed('Account Unlinked', `Unlinked Roblox account from ${user}.`)] }, 15000);
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return replyAuto(message, { embeds: [errorEmbed('Only administrators can unlink Roblox accounts.')] }, 5000);
        }
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!unlinkroblox <@user>`')] }, 15000);
        const member = await resolveMember(message.guild, args[0]);
        if (!member) return replyAuto(message, { embeds: [errorEmbed('User not found.')] }, 15000);
        const ok = unlinkRobloxAccount(member.id);
        if (!ok) return replyAuto(message, { embeds: [errorEmbed(`${member} does not have a linked Roblox account.`)] }, 15000);
        return replyAuto(message, { embeds: [successEmbed('Account Unlinked', `Unlinked Roblox account from ${member}.`)] }, 15000);
    }
};
