const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { resolveMember } = require('../../utils/moderation');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runNick(guild, moderatorMember, targetInput, nickname) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ManageNicknames)) {
        return { error: 'You need the **Manage Nicknames** permission to change nicknames.' };
    }
    const member = await resolveMember(guild, targetInput);
    if (!member) return { error: 'Could not find that member.' };
    if (!member.manageable) return { error: 'I cannot change this user\'s nickname due to role hierarchy.' };

    await member.setNickname(nickname || null);
    const msg = nickname ? `Changed ${member}'s nickname to **${nickname}**.` : `Reset ${member}'s nickname.`;
    return { embed: successEmbed('Nickname Updated', msg) };
}

module.exports = {
    name: 'nick',
    description: 'Change or reset a member\'s nickname',
    data: new SlashCommandBuilder()
        .setName('nick')
        .setDescription('Change or reset a member\'s nickname')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames)
        .addUserOption((opt) => opt.setName('user').setDescription('Target member').setRequired(true))
        .addStringOption((opt) => opt.setName('nickname').setDescription('New nickname (leave blank to reset)')),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const nickname = interaction.options.getString('nickname');
        const result = await runNick(interaction.guild, interaction.member, user.id, nickname);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 15000);
    },

    async executePrefix(message, args) {
        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!nick <@user> [nickname]`')] }, 15000);
        const nickname = args.slice(1).join(' ').trim();
        const result = await runNick(message.guild, message.member, args[0], nickname);
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 15000);
        return replyAuto(message, { embeds: [result.embed] }, 15000);
    }
};
