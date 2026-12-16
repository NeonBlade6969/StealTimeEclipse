const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { resetDailyReward } = require('../../utils/roblox');
const { resolveMember } = require('../../utils/moderation');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

module.exports = {
    name: 'dailyrewardreset',
    description: 'Reset daily reward cooldown for a specific user or all users',
    data: new SlashCommandBuilder()
        .setName('dailyrewardreset')
        .setDescription('Reset daily reward cooldown for a specific user or all users')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addUserOption((opt) => opt.setName('user').setDescription('User to reset (leave empty to reset all)')),

    async executeSlash(interaction) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return replyAuto(interaction, { embeds: [errorEmbed('Only administrators can reset daily rewards.')], ephemeral: true });
        }
        const user = interaction.options.getUser('user');
        resetDailyReward(user ? user.id : null);
        const msg = user ? `Reset daily reward cooldown for ${user}.` : 'Reset daily reward cooldown for **all users**.';
        return replyAuto(interaction, { embeds: [successEmbed('Daily Reward Reset', msg)] }, 15000);
    },

    async executePrefix(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return replyAuto(message, { embeds: [errorEmbed('Only administrators can reset daily rewards.')] }, 5000);
        }
        if (!args[0] || args[0].toLowerCase() === 'all') {
            resetDailyReward(null);
            return replyAuto(message, { embeds: [successEmbed('Daily Reward Reset', 'Reset daily reward cooldown for **all users**.')] }, 15000);
        }
        const member = await resolveMember(message.guild, args[0]);
        if (!member) return replyAuto(message, { embeds: [errorEmbed('User not found.')] }, 15000);
        resetDailyReward(member.id);
        return replyAuto(message, { embeds: [successEmbed('Daily Reward Reset', `Reset daily reward cooldown for ${member}.`)] }, 15000);
    }
};
