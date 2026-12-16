const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { resolveMember } = require('../../utils/moderation');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runAddNote(guild, moderatorMember, targetInput, text) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ModerateMembers)) {
        return { error: 'You need the **Moderate Members** permission to add staff notes.' };
    }
    const member = await resolveMember(guild, targetInput);
    if (!member) return { error: 'Could not find that member.' };
    if (!text) return { error: 'Please provide note text.' };

    const data = readJson('notes.json', {});
    if (!data[guild.id]) data[guild.id] = {};
    if (!data[guild.id][member.id]) data[guild.id][member.id] = [];

    data[guild.id][member.id].unshift({
        text,
        authorId: moderatorMember.id,
        authorTag: moderatorMember.user.tag,
        timestamp: Date.now()
    });
    writeJson('notes.json', data);

    return { embed: successEmbed('Staff Note Added', `Saved private note on ${member}.`) };
}

module.exports = {
    name: 'note',
    description: 'Attach a private staff-only note to a user\'s profile',
    data: new SlashCommandBuilder()
        .setName('note')
        .setDescription('Attach a private staff-only note to a user\'s profile')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption((opt) => opt.setName('user').setDescription('Target member').setRequired(true))
        .addStringOption((opt) => opt.setName('text').setDescription('Note text').setRequired(true)),

    async executeSlash(interaction) {
        const user = interaction.options.getUser('user', true);
        const text = interaction.options.getString('text', true);
        const result = await runAddNote(interaction.guild, interaction.member, user.id, text);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed], ephemeral: true });
    },

    async executePrefix(message, args) {
        if (!args[0] || !args[1]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!note <@user> <text>`')] }, 5000);
        const result = await runAddNote(message.guild, message.member, args[0], args.slice(1).join(' '));
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 5000);
        return replyAuto(message, { embeds: [result.embed] }, 5000);
    }
};
