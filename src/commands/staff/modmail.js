const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { addModLog, resolveMember, sendModLogToChannel } = require('../../utils/moderation');
const { createEmbed, successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');
const config = require('../../config');

async function sendModMail(guild, moderatorMember, targetInput, text) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ModerateMembers)) {
        return { error: 'You need the **Moderate Members** permission to send modmail.' };
    }
    const member = await resolveMember(guild, targetInput);
    if (!member) return { error: 'Could not find that member.' };

    await member.send({
        embeds: [
            createEmbed({
                title: `Official Message from ${guild.name} Staff`,
                description: text,
                color: config.colors.primary
            })
        ]
    });

    const record = addModLog(guild.id, {
        type: 'modmail',
        targetId: member.id,
        targetTag: member.user.tag,
        moderatorId: moderatorMember.id,
        moderatorTag: moderatorMember.user.tag,
        moderatorUsername: moderatorMember.user.username,
        moderatorDisplayName: moderatorMember.displayName,
        reason: text
    });

    await sendModLogToChannel(
        guild,
        createEmbed({
            title: `ModMail Sent (Case #${record.caseId})`,
            description: `**To:** ${member}\n**By:** ${moderatorMember}\n**Message:** ${text}`,
            color: config.colors.info
        })
    );

    return { embed: successEmbed('ModMail Sent', `Delivered official staff DM to ${member}.`) };
}

module.exports = {
    name: 'modmail',
    description: 'Send an anonymous official staff DM to a member (logged)',
    data: new SlashCommandBuilder()
        .setName('modmail')
        .setDescription('Send an anonymous official staff DM to a member (logged)')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption((opt) => opt.setName('user').setDescription('Target member').setRequired(true))
        .addStringOption((opt) => opt.setName('message').setDescription('Message to send').setRequired(true)),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const text = interaction.options.getString('message', true);
        try {
            const result = await sendModMail(interaction.guild, interaction.member, user.id, text);
            if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
            return replyAuto(interaction, { embeds: [result.embed], ephemeral: true });
        } catch {
            return replyAuto(interaction, { embeds: [errorEmbed('Could not DM that user (their DMs may be closed).')], ephemeral: true });
        }
    },

    async executePrefix(message, args) {
        if (args.length < 2) return replyAuto(message, { embeds: [errorEmbed('Usage: `!modmail <@user> <message>`')] }, 5000);
        try {
            const result = await sendModMail(message.guild, message.member, args[0], args.slice(1).join(' '));
            if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 5000);
            return replyAuto(message, { embeds: [result.embed] }, 5000);
        } catch {
            return replyAuto(message, { embeds: [errorEmbed('Could not DM that user (their DMs may be closed).')] }, 5000);
        }
    }
};
