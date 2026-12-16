const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { readJson, writeJson } = require('../../utils/storage');
const { createEmbed, errorEmbed } = require('../../utils/embeds');
const config = require('../../config');

async function postPoll(channel, question, optionsList) {
    const cleanOptions = optionsList.slice(0, 5);
    const lines = cleanOptions.map((opt, i) => `**${i + 1}.** ${opt} — **0** vote(s) (0%)`);
    const embed = createEmbed({
        title: `📊 ${question}`,
        description: lines.join('\n'),
        color: config.colors.info,
        footer: 'Total Votes: 0'
    });

    const row = new ActionRowBuilder();
    cleanOptions.forEach((opt, i) => {
        row.addComponents(
            new ButtonBuilder()
                .setCustomId(`poll_vote:${i}`)
                .setLabel(`${i + 1}. ${opt.slice(0, 60)}`)
                .setStyle(ButtonStyle.Secondary)
        );
    });

    const msg = await channel.send({ embeds: [embed], components: [row] });
    const polls = readJson('polls.json', {});
    polls[msg.id] = {
        question,
        options: cleanOptions.map((label) => ({ label, votes: [] }))
    };
    writeJson('polls.json', polls);
    return msg;
}

module.exports = {
    name: 'poll',
    description: 'Create an interactive button poll',
    data: new SlashCommandBuilder()
        .setName('poll')
        .setDescription('Create an interactive button poll')
        .addStringOption((opt) => opt.setName('question').setDescription('Poll question').setRequired(true))
        .addStringOption((opt) => opt.setName('options').setDescription('Options separated by | (up to 5)').setRequired(true)),

    async executeSlash(interaction) {
        const question = interaction.options.getString('question', true);
        const options = interaction.options.getString('options', true).split('|').map((s) => s.trim()).filter(Boolean);
        if (options.length < 2) return interaction.reply({ embeds: [errorEmbed('Provide at least 2 options separated by `|`.')], ephemeral: true });
        await postPoll(interaction.channel, question, options);
        return interaction.reply({ content: 'Poll created!', ephemeral: true });
    },

    async executePrefix(message, args) {
        const parts = args.join(' ').split('|').map((s) => s.trim()).filter(Boolean);
        if (parts.length < 3) {
            return message.reply({ embeds: [errorEmbed('Usage: `!poll <question> | <option1> | <option2> ...`')] });
        }
        await postPoll(message.channel, parts[0], parts.slice(1));
        await message.delete().catch(() => {});
    }
};
