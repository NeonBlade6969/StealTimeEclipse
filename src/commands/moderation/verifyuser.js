const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { readJson } = require('../../utils/storage');
const { resolveMember, sendModLogToChannel } = require('../../utils/moderation');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runVerifyUser(guild, moderatorMember, targetInput, reason) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ModerateMembers)) {
        return { error: 'You need the **Moderate Members** permission to verify users.' };
    }
    const member = await resolveMember(guild, targetInput);
    if (!member) return { error: 'Could not find that member.' };

    const guilds = readJson('guilds.json', {});
    const roleId = guilds[guild.id]?.antiraid?.verifiedRoleId || guilds[guild.id]?.verify?.roleId;
    if (!roleId) return { error: 'No Verified role is configured yet.' };

    const role = guild.roles.cache.get(roleId);
    if (!role) return { error: 'Configured Verified role no longer exists.' };

    await member.roles.add(role);
    const embed = successEmbed(
        'User Verified',
        `${member} has been verified by ${moderatorMember}.\n**Reason:** ${reason || 'Staff verification'}`
    );
    await sendModLogToChannel(guild, embed);
    return { embed };
}

module.exports = {
    name: 'verifyuser',
    description: 'Verify a user during anti-raid mode and grant them the Verified role',
    data: new SlashCommandBuilder()
        .setName('verifyuser')
        .setDescription('Verify a user during anti-raid mode and grant them the Verified role')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption((opt) => opt.setName('user').setDescription('Member to verify').setRequired(true))
        .addStringOption((opt) => opt.setName('reason').setDescription('Verification reason')),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason');
        const result = await runVerifyUser(interaction.guild, interaction.member, user.id, reason);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 5000);
    },

    async executePrefix(message, args) {
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!verifyuser <@user> [reason]`')] }, 5000);
        const result = await runVerifyUser(message.guild, message.member, args[0], args.slice(1).join(' '));
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 5000);
        return replyAuto(message, { embeds: [result.embed] }, 5000);
    }
};
