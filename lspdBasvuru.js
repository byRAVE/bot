const { 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  ModalBuilder, 
  TextInputBuilder, 
  TextInputStyle 
} = require("discord.js");
const fs = require('fs');
const path = require('path');

class LSPDApplicationSystem {
  constructor(client, config) {
    this.client = client;
    this.config = config;
    this.activeApplications = new Map(); // Aktiv müraciətləri saxla
    this.logChannelId = "1405660760406753370"; // Log kanal ID
    this.reviewerIds = [
      "680116577533952054", // Əsas yoxlayıcı
      "428907245074382848", // Əlavə yoxlayıcı 1
      "457476732425994241", // Əlavə yoxlayıcı 2
      "1014653413625188402" // Əlavə yoxlayıcı 3
    ];
    this.applicationsFile = path.join(__dirname, 'lspd_applications.json');
    this.loadApplications(); // Mövcud başvuruları yüklə
  }

  // İlkin LSPD müraciət mesajını göndər
  async sendApplicationMessage() {
    const channel = await this.client.channels.fetch(this.config.lspdApplicationChannelId).catch(() => null);
    if (!channel) {
      console.error("LSPD müraciət kanalı tapılmadı!");
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle("🚔 LSPD Müraciət Sistemi")
      .setDescription(
        "**Los Santos Police Department**'ə qoşulmaq üçün aşağıdakı düyməyə klikləyərək müraciət formasını doldurun.\n\n" +
        "**Tələblər:**\n" +
        "• 18 yaşından böyük olmaq\n" +
        "• Təmiz keçmiş\n" +
        "• Aktiv oyunçu olmaq\n" +
        "• Komanda işinə uyğun olmaq\n\n" +
        "**Müraciət prosesi:**\n" +
        "1. Formu tam doldurun\n" +
        "2. Müraciətiniz yoxlanacaq\n" +
        "3. Nəticə sizə bildiriləcək"
      )
      .setColor(0x0066cc)
      .setThumbnail("https://cdn.discordapp.com/attachments/1292929190726733914/1403496349642784898/Caucasus-New2.webp")
      .setFooter({ 
        text: "Caucasus Roleplay - LSPD Müraciət Sistemi",
        iconURL: this.client.user.displayAvatarURL()
      })
      .setTimestamp();

    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('lspd_application_start')
          .setLabel('📝 LSPD Müraciəti Et')
          .setStyle(ButtonStyle.Primary)
          .setEmoji('🚔')
      );

    await channel.send({ embeds: [embed], components: [row] });
  }

  // Müraciət modalını yarat
  createApplicationModal() {
    const modal = new ModalBuilder()
      .setCustomId('lspd_application_modal')
      .setTitle('🚔 LSPD Müraciət Formu');

    const nameInput = new TextInputBuilder()
      .setCustomId('applicant_name')
      .setLabel('Ad Soyad')
      .setStyle(TextInputStyle.Short)
      .setPlaceholder('Nümunə: John Smith')
      .setRequired(true)
      .setMaxLength(50);

    const ageInput = new TextInputBuilder()
      .setCustomId('applicant_age')
      .setLabel('Yaş')
      .setStyle(TextInputStyle.Short)
      .setPlaceholder('Nümunə: 25')
      .setRequired(true)
      .setMaxLength(2);

    const experienceInput = new TextInputBuilder()
      .setCustomId('applicant_experience')
      .setLabel('FiveM Təcrübəsi')
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder('FiveM oyun təcrübənizi və əvvəl hansı serverlərdə oynadığınızı yazın...')
      .setRequired(true)
      .setMaxLength(1000);

    const motivationInput = new TextInputBuilder()
      .setCustomId('applicant_motivation')
      .setLabel('LSPD\'yə Qoşulma Motivasiyası')
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder('LSPD\'yə nə üçün qoşulmaq istədiyinizi və nə töhfə verə biləcəyinizi yazın...')
      .setRequired(true)
      .setMaxLength(1000);

    const availabilityInput = new TextInputBuilder()
      .setCustomId('applicant_availability')
      .setLabel('Mövcudluq Vəziyyəti')
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder('Hansı saatlarda aktiv ola biləcəyinizi və həftədə neçə saat oynaya biləcəyinizi yazın...')
      .setRequired(true)
      .setMaxLength(500);

    const firstActionRow = new ActionRowBuilder().addComponents(nameInput);
    const secondActionRow = new ActionRowBuilder().addComponents(ageInput);
    const thirdActionRow = new ActionRowBuilder().addComponents(experienceInput);
    const fourthActionRow = new ActionRowBuilder().addComponents(motivationInput);
    const fifthActionRow = new ActionRowBuilder().addComponents(availabilityInput);

    modal.addComponents(firstActionRow, secondActionRow, thirdActionRow, fourthActionRow, fifthActionRow);
    return modal;
  }

  // Müraciət təqdimatını idarə et
  async handleApplicationSubmission(interaction) {
    // Əvvəlcə bu istifadəçinin artıq aktiv başvurusu olub-olmadığını yoxla
    const existingApplication = this.activeApplications.get(interaction.user.id);
    if (existingApplication) {
      return interaction.reply({ 
        content: `❌ Sizin artıq aktiv bir LSPD başvurunuz var!\n\n**Status:** ${this.getStatusText(existingApplication.status)}\n**Tarix:** <t:${Math.floor(existingApplication.timestamp / 1000)}:F>\n\nƏgər başvurunuzu yeniləmək istəyirsinizsə, mövcud başvurunuzu ləğv edin və yenidən müraciət edin.`, 
        ephemeral: true 
      });
    }

    const name = interaction.fields.getTextInputValue('applicant_name');
    const age = interaction.fields.getTextInputValue('applicant_age');
    const experience = interaction.fields.getTextInputValue('applicant_experience');
    const motivation = interaction.fields.getTextInputValue('applicant_motivation');
    const availability = interaction.fields.getTextInputValue('applicant_availability');

    // Yaş yoxlanışı
    const ageNum = parseInt(age);
    if (isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
      return interaction.reply({ 
        content: '❌ Yaş 18-100 arasında olmalıdır!', 
        ephemeral: true 
      });
    }

    // Müraciət məlumatlarını saxla
    const applicationData = {
      userId: interaction.user.id,
      user: interaction.user,
      name: name,
      age: age,
      experience: experience,
      motivation: motivation,
      availability: availability,
      status: 'pending', // pending, approved, rejected, interview
      reviewer: null,
      timestamp: Date.now(),
      reviewTimestamp: null
    };

    // Müraciəti aktiv müraciətlər siyahısına əlavə et
    this.activeApplications.set(interaction.user.id, applicationData);
    
    // JSON fayla yaz
    this.saveApplications();
    
    console.log(`✅ Yeni LSPD başvurusu əlavə edildi: ${interaction.user.tag} (${interaction.user.id})`);
    console.log(`📊 Aktiv başvuru sayı: ${this.activeApplications.size}`);

    // Müraciət embed yaradın
    const applicationEmbed = new EmbedBuilder()
      .setTitle('🚔 Yeni LSPD Müraciəti')
      .setDescription(`**Müraciət Sahibi:** ${interaction.user}`)
      .addFields(
        { name: '👤 Ad Soyad', value: name, inline: true },
        { name: '🎂 Yaş', value: age, inline: true },
        { name: '📅 Müraciət Tarixi', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true },
        { name: '🎮 FiveM Təcrübəsi', value: experience, inline: false },
        { name: '💭 Motivasiya', value: motivation, inline: false },
        { name: '⏰ Mövcudluq', value: availability, inline: false }
      )
      .setColor(0x0066cc)
      .setThumbnail(interaction.user.displayAvatarURL())
      .setFooter({ 
        text: `Müraciət ID: ${interaction.user.id}`,
        iconURL: this.client.user.displayAvatarURL()
      })
      .setTimestamp();

    // Send to all reviewers
    try {
      let sentCount = 0;
      
      for (const reviewerId of this.reviewerIds) {
        try {
          const reviewer = await this.client.users.fetch(reviewerId);
          
          const reviewRow = new ActionRowBuilder()
            .addComponents(
              new ButtonBuilder()
                .setCustomId(`lspd_approve_${interaction.user.id}`)
                .setLabel('✅ Təsdiqlə')
                .setStyle(ButtonStyle.Success),
              new ButtonBuilder()
                .setCustomId(`lspd_reject_${interaction.user.id}`)
                .setLabel('❌ Rədd et')
                .setStyle(ButtonStyle.Danger),
              new ButtonBuilder()
                .setCustomId(`lspd_interview_${interaction.user.id}`)
                .setLabel('📞 Müsahibə')
                .setStyle(ButtonStyle.Primary)
            );

          // Başvuru statusunu yoxla və düymələri deaktiv et
          const statusCheck = this.checkApplicationStatus(interaction.user.id);
          if (statusCheck.exists && statusCheck.status !== 'pending') {
            // Düymələri deaktiv et
            reviewRow.components.forEach(button => {
              button.setDisabled(true);
              if (statusCheck.status === 'approved') {
                button.setLabel('✅ Təsdiqlənib');
                button.setStyle(ButtonStyle.Success);
              } else if (statusCheck.status === 'rejected') {
                button.setLabel('❌ Rədd edilib');
                button.setStyle(ButtonStyle.Danger);
              } else if (statusCheck.status === 'interview') {
                button.setLabel('📞 Müsahibə');
                button.setStyle(ButtonStyle.Primary);
              }
            });
          }

          await reviewer.send({ 
            embeds: [applicationEmbed], 
            components: [reviewRow] 
          });
          
          sentCount++;
          console.log(`✅ Başvuru ${reviewer.tag} (${reviewerId}) yoxlayıcısına göndərildi`);
          
          // Qısa gecikmə əlavə et (rate limit-dən qaçmaq üçün)
          await new Promise(resolve => setTimeout(resolve, 100));
          
        } catch (error) {
          console.error(`❌ ${reviewerId} ID-li yoxlayıcıya göndərmə xətası:`, error.message);
        }
      }
      
      if (sentCount === 0) {
        throw new Error('Heç bir yoxlayıcıya başvuru göndərilə bilmədi');
      }
      
      console.log(`✅ Başvuru ${sentCount}/${this.reviewerIds.length} yoxlayıcıya uğurla göndərildi`);
      
      // Başvuru uğurla göndərildiyini təsdiqlə
      console.log(`📋 Başvuru məlumatları: ${interaction.user.tag} | Status: pending | Timestamp: ${new Date().toISOString()}`);

      // Müraciətçiyə təsdiq
      const confirmEmbed = new EmbedBuilder()
        .setTitle('✅ Müraciətiniz Qəbul Edildi!')
        .setDescription(
          'LSPD müraciətiniz uğurla qəbul edilmişdir və yoxlanılır.\n\n' +
          '**Növbəti addımlar:**\n' +
          '• Müraciətiniz səlahiyyətli şəxslər tərəfindən yoxlanılacaq\n' +
          '• Nəticə sizə Discord vasitəsilə bildiriləcək\n' +
          '• Təsdiqlənərsə müsahibə prosesinə keçəcəksiniz\n\n' +
          'Zəhmət olmasa səbirli olun və Discord bildirişlərinizi açıq saxlayın.'
        )
        .setColor(0x00ff00)
        .setFooter({ 
          text: 'Caucasus Roleplay - LSPD',
          iconURL: this.client.user.displayAvatarURL()
        })
        .setTimestamp();

      await interaction.reply({ 
        embeds: [confirmEmbed], 
        ephemeral: true 
      });

    } catch (error) {
      console.error('Müraciəti yoxlayıcıya göndərmə xətası:', error);
      await interaction.reply({ 
        content: '❌ Müraciət göndərilərkən xəta baş verdi. Zəhmət olmasa daha sonra yenidən cəhd edin.', 
        ephemeral: true 
      });
    }
  }

  // JSON fayldan başvuruları yüklə
  loadApplications() {
    try {
      if (fs.existsSync(this.applicationsFile)) {
        const data = fs.readFileSync(this.applicationsFile, 'utf8');
        const applications = JSON.parse(data);
        
        // Hər başvuru üçün Map yarat
        applications.forEach(app => {
          this.activeApplications.set(app.userId, app);
        });
        
        console.log(`✅ ${applications.length} başvuru JSON fayldan yükləndi`);
      }
    } catch (error) {
      console.error('JSON fayl yükləmə xətası:', error);
    }
  }

  // Başvuruları JSON fayla yaz
  saveApplications() {
    try {
      const applications = Array.from(this.activeApplications.values());
      fs.writeFileSync(this.applicationsFile, JSON.stringify(applications, null, 2));
      console.log(`✅ ${applications.length} başvuru JSON fayla yazıldı`);
    } catch (error) {
      console.error('JSON fayla yazma xətası:', error);
    }
  }

  // Status mətnini al
  getStatusText(status) {
    switch (status) {
      case 'pending':
        return '⏳ Gözləyir';
      case 'approved':
        return '✅ Təsdiqlənib';
      case 'rejected':
        return '❌ Rədd edilib';
      case 'interview':
        return '📞 Müsahibə mərhələsində';
      default:
        return '❓ Naməlum';
    }
  }

  // Başvuru statusunu yoxla
  checkApplicationStatus(userId) {
    const application = this.activeApplications.get(userId);
    if (application) {
      return {
        exists: true,
        status: application.status,
        reviewer: application.reviewer,
        timestamp: application.timestamp
      };
    }
    return { exists: false };
  }

  // Log kanalına embed göndər
  async sendLogEmbed(applicationData, action, reviewer) {
    try {
      const logChannel = await this.client.channels.fetch(this.logChannelId).catch(() => null);
      if (!logChannel) {
        console.error("Log kanalı tapılmadı!");
        return;
      }

      let logEmbed;
      let actionText;
      let color;

      switch (action) {
        case 'approve':
          actionText = '✅ Təsdiqləndi';
          color = 0x00ff00;
          break;
        case 'reject':
          actionText = '❌ Rədd edildi';
          color = 0xff0000;
          break;
        case 'interview':
          actionText = '📞 Müsahibə Mərhələsi';
          color = 0x0099ff;
          break;
        default:
          actionText = '❓ Naməlum';
          color = 0x808080;
      }

      // Yoxlayıcının hansı rolda olduğunu müəyyən et
      let reviewerRole = '👮 Yoxlayıcı';
      if (reviewer.id === "680116577533952054") {
        reviewerRole = '👑 Əsas Yoxlayıcı';
      } else if (reviewer.id === "428907245074382848") {
        reviewerRole = '👮 Yoxlayıcı #1';
      } else if (reviewer.id === "457476732425994241") {
        reviewerRole = '👮 Yoxlayıcı #2';
      } else if (reviewer.id === "1014653413625188402") {
        reviewerRole = '👮 Yoxlayıcı #3';
      }

      logEmbed = new EmbedBuilder()
        .setTitle(`🚔 LSPD Müraciət ${actionText}`)
        .setDescription(`**Müraciət nəticəsi:** ${actionText}`)
        .addFields(
          { name: '👤 Müraciətçi', value: `${applicationData.user} (${applicationData.user.tag})`, inline: true },
          { name: '🎯 Əməliyyat', value: actionText, inline: true },
          { name: reviewerRole, value: `${reviewer} (${reviewer.tag})`, inline: true },
          { name: '📅 Tarix', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true },
          { name: '📛 Ad Soyad', value: applicationData.name, inline: true },
          { name: '🎂 Yaş', value: applicationData.age, inline: true },
          { name: '🎮 FiveM Təcrübəsi', value: applicationData.experience.substring(0, 100) + (applicationData.experience.length > 100 ? '...' : ''), inline: false },
          { name: '💭 Motivasiya', value: applicationData.motivation.substring(0, 100) + (applicationData.motivation.length > 100 ? '...' : ''), inline: false },
          { name: '⏰ Mövcudluq', value: applicationData.availability.substring(0, 100) + (applicationData.availability.length > 100 ? '...' : ''), inline: false }
        )
        .setColor(color)
        .setThumbnail(applicationData.user.displayAvatarURL())
        .setFooter({ 
          text: `Müraciət ID: ${applicationData.user.id} | Caucasus Roleplay - LSPD`,
          iconURL: this.client.user.displayAvatarURL()
        })
        .setTimestamp();

      await logChannel.send({ embeds: [logEmbed] });
    } catch (error) {
      console.error('Log kanalına embed göndərmə xətası:', error);
    }
  }

  // Müraciət yoxlama əməliyyatlarını idarə et
  async handleApplicationReview(interaction) {
    const [action, userId] = interaction.customId.split('_').slice(1);
    const user = await this.client.users.fetch(userId).catch(() => null);
    
    if (!user) {
      return interaction.reply({ 
        content: '❌ İstifadəçi tapılmadı.', 
        ephemeral: true 
      });
    }

    // Başvuru statusunu yoxla
    const statusCheck = this.checkApplicationStatus(userId);
    if (!statusCheck.exists) {
      return interaction.reply({ 
        content: '❌ Bu başvuru tapılmadı və ya artıq yoxlanılıb.', 
        ephemeral: true 
      });
    }

    // Əgər başvuru artıq yoxlanılıbsa
    if (statusCheck.status !== 'pending') {
      let statusText = '';
      let reviewerName = 'naməlum';
      
      switch (statusCheck.status) {
        case 'approved':
          statusText = '✅ təsdiqlənib';
          break;
        case 'rejected':
          statusText = '❌ rədd edilib';
          break;
        case 'interview':
          statusText = '📞 müsahibə mərhələsində';
          break;
      }

      // Reviewer adını tap
      try {
        const reviewer = await this.client.users.fetch(statusCheck.reviewer);
        reviewerName = reviewer.username;
      } catch (error) {
        console.error('Reviewer adı tapılmadı:', error);
      }

      return interaction.reply({ 
        content: `⚠️ Bu başvuru artıq ${statusText}!\n\n**Yoxlayan:** ${reviewerName}\n**Tarix:** <t:${Math.floor(statusCheck.reviewTimestamp / 1000)}:F>`, 
        ephemeral: true 
      });
    }

    let resultEmbed;
    let userMessage;

    switch (action) {
      case 'approve':
        resultEmbed = new EmbedBuilder()
          .setTitle('✅ LSPD Müraciəti Təsdiqləndi!')
          .setDescription(
            `**Müraciət Sahibi:** ${user}\n` +
            `**Vəziyyət:** Təsdiqləndi ✅\n` +
            `**Təsdiqləyən:** ${interaction.user}\n\n` +
            '**Növbəti addımlar:**\n' +
            '• Müsahibə prosesinə keçəcəksiniz\n' +
            '• Sizə Discord vasitəsilə məlumat veriləcək\n' +
            '• Təlim prosesinə başlayacaqsınız'
          )
          .setColor(0x00ff00)
          .setTimestamp();

        userMessage = '🎉 **LSPD müraciətiniz təsdiqləndi!**\n\nMüsahibə prosesinə keçəcəksiniz. Sizə yaxında məlumat veriləcək.';
        break;

      case 'reject':
        resultEmbed = new EmbedBuilder()
          .setTitle('❌ LSPD Müraciəti Rədd Edildi')
          .setDescription(
            `**Müraciət Sahibi:** ${user}\n` +
            `**Vəziyyət:** Rədd edildi ❌\n` +
            `**Rədd edən:** ${interaction.user}\n\n` +
            '**Qeyd:** Müraciətiniz hal-hazırda uyğun tapılmamışdır. Daha sonra yenidən müraciət edə bilərsiniz.'
          )
          .setColor(0xff0000)
          .setTimestamp();

        userMessage = '❌ **LSPD müraciətiniz rədd edildi.**\n\nDaha sonra yenidən müraciət edə bilərsiniz.';
        break;

      case 'interview':
        resultEmbed = new EmbedBuilder()
          .setTitle('📞 LSPD Müraciəti - Müsahibə Mərhələsi')
          .setDescription(
            `**Müraciət Sahibi:** ${user}\n` +
            `**Vəziyyət:** Müsahibə Mərhələsi 📞\n` +
            `**Əməliyyatı Edən:** ${interaction.user}\n\n` +
            '**Növbəti addımlar:**\n' +
            '• Müsahibə üçün sizə Discord vasitəsilə məlumat veriləcək\n' +
            '• Müsahibə tarixi və vaxtı müəyyən ediləcək\n' +
            '• Müsahibə nəticəsinə görə qərar veriləcək'
          )
          .setColor(0x0099ff)
          .setTimestamp();

        userMessage = '📞 **LSPD müraciətiniz müsahibə mərhələsinə keçdi!**\n\nSizə yaxında müsahibə üçün məlumat veriləcək.';
        break;
    }

    // Orijinal mesajı yenilə
    const newRow = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`lspd_${action}_done_${userId}`)
          .setLabel(`${action === 'approve' ? '✅ Təsdiqləndi' : action === 'reject' ? '❌ Rədd edildi' : '📞 Müsahibə'} - ${interaction.user.username}`)
          .setStyle(action === 'approve' ? ButtonStyle.Success : action === 'reject' ? ButtonStyle.Danger : ButtonStyle.Primary)
          .setDisabled(true)
      );

    await interaction.update({ components: [newRow] });

    // Başvuru statusunu yenilə
    const applicationData = this.activeApplications.get(userId);
    if (applicationData) {
      // Status və reviewer məlumatlarını yenilə
      applicationData.status = action;
      applicationData.reviewer = interaction.user.id;
      applicationData.reviewTimestamp = Date.now();
      
      // JSON fayla yaz
      this.saveApplications();
      
      // Log kanalına embed göndər
      await this.sendLogEmbed(applicationData, action, interaction.user);
      
      // Müraciəti aktiv siyahıdan sil (tamamlanmış başvurular)
      if (action === 'approved' || action === 'rejected') {
        this.activeApplications.delete(userId);
        this.saveApplications();
        console.log(`🗑️ Başvuru silindi: ${userId} (${action})`);
        console.log(`📊 Qalan aktiv başvuru sayı: ${this.activeApplications.size}`);
      } else {
        console.log(`📝 Başvuru statusu yeniləndi: ${userId} -> ${action}`);
        console.log(`📊 Aktiv başvuru sayı: ${this.activeApplications.size}`);
      }
    }

    // Nəticəni yoxlayıcıya göndər
    await interaction.followUp({ 
      embeds: [resultEmbed], 
      ephemeral: true 
    });

    // Müraciətçiyə mesaj göndər
    try {
      await user.send(userMessage);
    } catch (error) {
      console.error('Müraciətçiyə mesaj göndərmə xətası:', error);
      await interaction.followUp({ 
        content: '⚠️ İstifadəçiyə mesaj göndərilə bilmədi (DM bağlı ola bilər).', 
        ephemeral: true 
      });
    }
  }
}

module.exports = LSPDApplicationSystem;
