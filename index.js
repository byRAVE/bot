const { 
  Client, 
  GatewayIntentBits, 
  StringSelectMenuBuilder, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  Partials, 
  Events, 
  PermissionFlagsBits,
  ChannelType,
  PermissionsBitField,
  ActivityType
} = require("discord.js");

const config = require("./config.json");
const LSPDApplicationSystem = require("./lspdBasvuru.js");
const PingSystem = require("./ping.js");
const { joinVoiceChannel } = require('@discordjs/voice');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

// Slash komutların avtomatik görünməsinin qarşısını al
client.application?.commands.set([]);

// Initialize LSPD Application System
const lspdSystem = new LSPDApplicationSystem(client, config);

// Initialize Ping System for 24/7 uptime
const pingSystem = new PingSystem(client);

/* ==== READY ==== */
client.once("ready", async () => {
  console.log(`✅ Bot giriş yaptı: ${client.user.tag}`);

  // Bot AFK statusunda səs kanalına qoşul
  try {
    const voiceChannel = await client.channels.fetch("1397325444583260410").catch(() => null);
    if (voiceChannel && voiceChannel.type === ChannelType.GuildVoice) {
      // Discord.js v14 üçün düzgün qoşulma
      const connection = joinVoiceChannel({
        channelId: voiceChannel.id,
        guildId: voiceChannel.guild.id,
        adapterCreator: voiceChannel.guild.voiceAdapterCreator,
        selfDeaf: true,
        selfMute: true
      });
      
      console.log(`✅ Bot səs kanalına qoşuldu: ${voiceChannel.name}`);
      
      // Bot AFK statusunda saxla
      client.user.setPresence({
        activities: [{ 
          name: 'AFK - Caucasus Roleplay', 
          type: ActivityType.Playing 
        }],
        status: 'idle'
      });
      
      console.log("✅ Bot AFK statusunda saxlanıldı (mikrofon və səs söndürüldü)");
    } else {
      console.error("❌ Səs kanalı tapılmadı və ya səs kanalı deyil!");
    }
  } catch (error) {
    console.error("❌ Səs kanalına qoşulma xətası:", error.message);
  }

  // Slash komutlar artıq istifadə edilmir
  try {
    await client.application.commands.set([]);
    console.log("✅ Slash komutlar silindi - 'Komutlar' butonu görünməyəcək");
  } catch (error) {
    console.log("⚠️ Slash komutlar silinərkən xəta:", error.message);
  }

  // Ticket kanalı mesajını gönder
  const ticketChannel = await client.channels.fetch(config.ticketChannelId).catch(() => null);
  if (!ticketChannel) {
    console.error("Ticket kanalı bulunamadı! Lütfen config.ticketChannelId doğru mu kontrol et.");
    return;
  }

  const embed = new EmbedBuilder()
    .setAuthor({
      name: 'Caucasus Roleplay - Dəstək Sistemi',
      iconURL: 'https://cdn.discordapp.com/icons/ICON_ID/ICON_HASH.png'
    })
    .setColor('#0d0d0d')
    .setDescription(
      '⚙️ - `DƏSTƏK SİSTEMİ:` 🟢\n' +
      '🛑 - `DƏSTƏK MƏLUMAT:` <#1293297374520807558>\n\n' +
      '💬  Xahiş edirik, sualınıza uyğun başlığı seçərək dəstək tələbi yaradın və ticket qaydalarına əməl edin.\n\n' +
      '**TICKET SAATLARI:** **10:00 - 04:00**'
    )
    .setImage('https://cdn.discordapp.com/attachments/1292929190726733914/1403496349642784898/Caucasus-New2.webp')
    .setFooter({
      text: "alizadev bot's | Dəstək Sistemi",
      iconURL: 'https://cdn.discordapp.com/attachments/FOOTER_ICON_LINK.png'
    });

  const row = new ActionRowBuilder()
    .addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('ticket_select')
        .setPlaceholder('Ticket seçimlərini görmək üçün kliklayın')
        .addOptions([
          {
            label: 'Texniki Dəstək',
            description: 'Texniki problemlər üçün dəstək',
            value: 'tech_support',
            emoji: '🛠️'
          },
          {
            label: 'Ümumi Suallar',
            description: 'Ümumi suallar və məlumat',
            value: 'general_questions',
            emoji: '❓'
          }
        ])
    );

  await ticketChannel.send({ embeds: [embed], components: [row] }).catch(console.error);

  // Send LSPD application message
  await lspdSystem.sendApplicationMessage().catch(console.error);
});

/* ==== MESSAGE CREATE ==== */
client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  if (message.channel.id !== config.channelId) return;

  const content = message.content.trim();
  const nameParts = content.split(/\s+/).filter(Boolean);

  if (nameParts.length < 2 || content.length < 3 || content.length > 32) {
    await message.delete().catch(() => {});
    const warn = await message.channel.send({ content: `${message.author}, lütfen **Ad ve Soyad** şeklinde isim gönderin.` }).catch(() => null);
    if (warn) setTimeout(() => warn.delete().catch(() => {}), 5000);
    return;
  }

  await message.delete().catch(() => {});

  const embed = new EmbedBuilder()
    .setTitle("📌 Yeni IC İsim Talebi")
    .addFields(
      { name: "Gönderen", value: `${message.author.tag} (<@${message.author.id}>)`, inline: true },
      { name: "IC İsim", value: content, inline: true }
    )
    .setColor(0x3498DB)
    .setFooter({ text: "Onayla veya Reddet" })
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`onay_${message.author.id}_${encodeURIComponent(content)}`)
      .setLabel("✅ Onayla")
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`red_${message.author.id}_${encodeURIComponent(content)}`)
      .setLabel("❌ Reddet")
      .setStyle(ButtonStyle.Danger)
  );

  await message.channel.send({ embeds: [embed], components: [row] }).catch(console.error);
});

/* ==== INTERACTION CREATE ==== */
client.on(Events.InteractionCreate, async (interaction) => {
  try {
    // Slash komutlar artıq istifadə edilmir

    // Slash komutlar artıq istifadə edilmir

    // Onay / Reddet / Rol Onay butonları
    if (interaction.isButton()) {
      // LSPD Application buttons
      if (interaction.customId === 'lspd_application_start') {
        const modal = lspdSystem.createApplicationModal();
        await interaction.showModal(modal);
        return;
      }

      // LSPD Application review buttons
      if (interaction.customId.startsWith('lspd_approve_') || 
          interaction.customId.startsWith('lspd_reject_') || 
          interaction.customId.startsWith('lspd_interview_')) {
        await lspdSystem.handleApplicationReview(interaction);
        return;
      }

      // Rol Onay butonu
      if (interaction.customId.startsWith("rol_onay_")) {
        const [_, __, userId, roleId] = interaction.customId.split("_");
        const staffRoleId = config.roltelebetStaffRoleId;

        if (!interaction.member.roles.cache.has(staffRoleId)) {
          return interaction.reply({ content: "❌ Bu işlemi yapma yetkiniz yok.", ephemeral: true });
        }

        const member = await interaction.guild.members.fetch(userId).catch(() => null);
        if (!member) return interaction.reply({ content: "❌ Kullanıcı bulunamadı.", ephemeral: true });

        await member.roles.add(roleId).catch(() => null);

        // Eski butonu yeni label ile değiştir
        if (interaction.message && interaction.message.components.length > 0) {
          const newButton = new ButtonBuilder()
            .setCustomId(`rol_onay_done_${userId}_${roleId}`)
            .setLabel(`${interaction.user.username} onayladı ✅`)
            .setStyle(ButtonStyle.Success)
            .setDisabled(true);

          const newRow = new ActionRowBuilder().addComponents(newButton);

          await interaction.update({ components: [newRow] });
        } else {
          await interaction.reply({ content: `✅ <@${userId}> kullanıcısına <@&${roleId}> rolü verildi.` });
        }
      }
    }

    // Ticket kapatma menüsü
    if (interaction.isStringSelectMenu() && interaction.customId === 'ticket_options') {
      const selected = interaction.values[0];
      if (selected === 'close_ticket') {
        const channel = interaction.channel;
        const topic = channel.topic || "";
        const userIdMatch = topic.match(/\| (\d{17,19})$/);
        const userId = userIdMatch ? userIdMatch[1] : null;

        if (!userId) {
          return interaction.reply({ content: "❌ Ticket sahibini bulamadım.", ephemeral: true });
        }

        try {
          const user = await interaction.client.users.fetch(userId);
          await user.send("📪 Ticketiniz staff tarafından kapatıldı.").catch(() => {});
        } catch {}

        await interaction.reply({ content: "📪 Ticket kapatılıyor...", ephemeral: true });
        setTimeout(() => channel.delete().catch(() => {}), 2000);
      }
    }

    // LSPD Application modal submit
    if (interaction.isModalSubmit() && interaction.customId === 'lspd_application_modal') {
      await lspdSystem.handleApplicationSubmission(interaction);
      return;
    }

    // Ticket açma menüsü
    if (interaction.isStringSelectMenu() && interaction.customId === 'ticket_select') {
      const type = interaction.values[0];
      const guild = interaction.guild;
      const staffRoleId = config.staffRoleId || "1192390544819769414";

      const safeNamePart = interaction.user.username.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 20);
      const channelName = `ticket-${safeNamePart}`;

      const overwrites = [
        { id: guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
        { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory] },
        { id: staffRoleId, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory] },
        { id: client.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ManageChannels, PermissionsBitField.Flags.ReadMessageHistory] }
      ];

      const ticketChannel = await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        topic: `Ticket for ${interaction.user.tag} | ${interaction.user.id}`,
        permissionOverwrites: overwrites
      });

      const embed = new EmbedBuilder()
        .setTitle('Ticket Sistemi - Dəstək')
        .setDescription(`✅ <@${interaction.user.id}>, destek talebiniz oluşturuldu.`)
        .addFields(
          { name: '• Dəstək kateqoriyası', value: (type === 'tech_support' ? 'Oyun içi dəstək' : 'Ümumi sual'), inline: false },
          { name: '• Dəstəyilə maraqlanan', value: 'Təyin edilmədi', inline: true },
          { name: '• Vəziyyət', value: '🔴 Gözləmədə', inline: true }
        )
        .setImage('https://cdn.discordapp.com/attachments/1292929190726733914/1403496349642784898/Caucasus-New2.webp')
        .setFooter({ text: "alizadev bot's | Dəstək Sistemi" })
        .setColor(0x3498db);

      const statusRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('status_pending').setLabel('🔴 Gözləmədə').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('status_review').setLabel('🟡 Araşdırılır').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('status_resolved').setLabel('🟢 Həll edildi').setStyle(ButtonStyle.Success)
      );

      const ticketMenu = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('ticket_options')
          .setPlaceholder('Ticket seçimlərini görmək üçün tıklayın')
          .addOptions([
            {
              label: '📪 Ticketi Kapat',
              description: 'Bu ticketi kapatır',
              value: 'close_ticket'
            }
          ])
      );

      await ticketChannel.send({ content: `<@${interaction.user.id}> • <@&${staffRoleId}>`, embeds: [embed], components: [statusRow, ticketMenu] });
      await interaction.reply({ content: `✅ Ticket oluşturuldu: ${ticketChannel}`, ephemeral: true });
    }

  } catch (err) {
    console.error("interaction handler error:", err);
  }
});

// Bot səs kanalından çıxarsa yenidən qoşul
client.on('voiceStateUpdate', async (oldState, newState) => {
  // Əgər bot səs kanalından çıxdısa
  if (oldState.member.id === client.user.id && oldState.channelId && !newState.channelId) {
    console.log("⚠️ Bot səs kanalından çıxdı, yenidən qoşulmağa çalışır...");
    
    try {
      const voiceChannel = await client.channels.fetch("1397325444583260410").catch(() => null);
      if (voiceChannel && voiceChannel.type === ChannelType.GuildVoice) {
        // Discord.js v14 üçün düzgün qoşulma
        const connection = joinVoiceChannel({
          channelId: voiceChannel.id,
          guildId: voiceChannel.guild.id,
          adapterCreator: voiceChannel.guild.voiceAdapterCreator,
          selfDeaf: true,
          selfMute: true
        });
        
        console.log(`✅ Bot yenidən səs kanalına qoşuldu: ${voiceChannel.name}`);
      }
    } catch (error) {
      console.error("❌ Səs kanalına yenidən qoşulma xətası:", error.message);
    }
  }
});

client.login(config.token);
