const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { addModLog, resolveMember, sendModLogToChannel } = require('../../utils/moderation');
const { successEmbed, errorEmbed, replyAuto } = require('../../utils/embeds');

async function runQuarantine(guild, moderatorMember, targetInput, reason) {
    if (!moderatorMember.permissions.has(PermissionFlagsBits.ModerateMembers)) {
        return { error: 'You need the **Moderate Members** permission to quarantine users.' };
    }

    const guilds = readJson('guilds.json', {});
    const qCfg = guilds[guild.id]?.quarantine;
    if (!qCfg || !qCfg.channelId) {
        return { error: 'Quarantine is not set up. Run `!quarantine setup <#channel> <@verifiedRole>` first.' };
    }

    const member = await resolveMember(guild, targetInput);
    if (!member) return { error: 'Could not find that member.' };
    if (member.id === moderatorMember.id) return { error: 'You cannot quarantine yourself.' };

    const qChannel = guild.channels.cache.get(qCfg.channelId);
    if (!qChannel) return { error: 'Configured quarantine channel no longer exists.' };

    if (qCfg.verifiedRoleId && member.roles.cache.has(qCfg.verifiedRoleId)) {
        await member.roles.remove(qCfg.verifiedRoleId).catch(() => {});
    }

    await qChannel.permissionOverwrites.edit(member.id, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true
    }).catch(() => {});

    const qData = readJson('quarantine.json', {});
    if (!qData[guild.id]) qData[guild.id] = {};
    qData[guild.id][member.id] = { quarantinedAt: Date.now(), reason: reason || 'No reason provided' };
    writeJson('quarantine.json', qData);

    const finalReason = reason || 'No reason provided';
    const record = addModLog(guild.id, {
        type: 'quarantine',
        targetId: member.id,
        targetTag: member.user.tag,
        moderatorId: moderatorMember.id,
        moderatorTag: moderatorMember.user.tag,
        moderatorUsername: moderatorMember.user.username,
        moderatorDisplayName: moderatorMember.displayName,
        reason: finalReason
    });

    await qChannel.send({
        content: `${member}`,
        embeds: [successEmbed('You Have Been Quarantined', `**Reason:** ${finalReason}\nPlease wait here until staff unquarantines you.`)]
    }).catch(() => {});

    const embed = successEmbed(
        `User Quarantined (Case #${record.caseId})`,
        `**User:** ${member}\n**Channel:** ${qChannel}\n**Reason:** ${finalReason}`
    );
    await sendModLogToChannel(guild, embed);
    return { embed };
}

module.exports = {
    name: 'quarantine',
    description: 'Quarantine a member or configure the quarantine channel',
    data: new SlashCommandBuilder()
        .setName('quarantine')
        .setDescription('Quarantine a member or configure the quarantine channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addSubcommand((sub) =>
            sub
                .setName('user')
                .setDescription('Quarantine a member')
                .addUserOption((opt) => opt.setName('user').setDescription('Member to quarantine').setRequired(true))
                .addStringOption((opt) => opt.setName('reason').setDescription('Reason for quarantine'))
        )
        .addSubcommand((sub) =>
            sub
                .setName('setup')
                .setDescription('Set up the quarantine channel and Verified role')
                .addChannelOption((opt) => opt.setName('channel').setDescription('Quarantine channel').addChannelTypes(ChannelType.GuildText).setRequired(true))
                .addRoleOption((opt) => opt.setName('verifiedrole').setDescription('Verified role to remove').setRequired(true))
        ),

    async executeSlash(interaction) {
        const sub = interaction.options.getSubcommand();
        if (sub === 'setup') {
            if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
                return replyAuto(interaction, { embeds: [errorEmbed('Only administrators can configure quarantine.')], ephemeral: true });
            }
            const channel = interaction.options.getChannel('channel', true);
            const role = interaction.options.getRole('verifiedrole', true);
            const guilds = readJson('guilds.json', {});
            if (!guilds[interaction.guild.id]) guilds[interaction.guild.id] = {};
            guilds[interaction.guild.id].quarantine = { channelId: channel.id, verifiedRoleId: role.id };
            writeJson('guilds.json', guilds);
            return replyAuto(interaction, { embeds: [successEmbed('Quarantine Configured', `Channel: ${channel}\nVerified Role: ${role}`)] }, 15000);
        }

        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason');
        const result = await runQuarantine(interaction.guild, interaction.member, user.id, reason);
        if (result.error) return replyAuto(interaction, { embeds: [errorEmbed(result.error)], ephemeral: true });
        return replyAuto(interaction, { embeds: [result.embed] }, 5000);
    },

    async executePrefix(message, args) {
        if (args[0]?.toLowerCase() === 'setup') {
            if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                return replyAuto(message, { embeds: [errorEmbed('Only administrators can configure quarantine.')] }, 5000);
            }
            const channelId = args[1]?.replace(/[<#>]/g, '');
            const roleId = args[2]?.replace(/[<@&>]/g, '');
            const channel = message.guild.channels.cache.get(channelId);
            const role = message.guild.roles.cache.get(roleId);
            if (!channel || !role) {
                return replyAuto(message, { embeds: [errorEmbed('Usage: `!quarantine setup <#channel> <@verifiedRole>`')] }, 15000);
            }
            const guilds = readJson('guilds.json', {});
            if (!guilds[message.guild.id]) guilds[message.guild.id] = {};
            guilds[message.guild.id].quarantine = { channelId: channel.id, verifiedRoleId: role.id };
            writeJson('guilds.json', guilds);
            return replyAuto(message, { embeds: [successEmbed('Quarantine Configured', `Channel: ${channel}\nVerified Role: ${role}`)] }, 15000);
        }

        if (!args[0]) return replyAuto(message, { embeds: [errorEmbed('Usage: `!quarantine <@user> [reason]`')] }, 5000);
        const result = await runQuarantine(message.guild, message.member, args[0], args.slice(1).join(' '));
        if (result.error) return replyAuto(message, { embeds: [errorEmbed(result.error)] }, 5000);
        return replyAuto(message, { embeds: [result.embed] }, 5000);
    }
};
