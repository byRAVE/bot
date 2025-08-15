# Caucasus Roleplay Discord Bot

Discord sunucusu için LSPD başvuru sistemi ve ticket sistemi içeren bot.

## 🚀 7/24 Hosting Seçenekleri

### 1. Railway (Önerilen)
**Adımlar:**
1. https://railway.app'e gidin
2. GitHub ile giriş yapın
3. "New Project" → "Deploy from GitHub repo"
4. Bu repoyu seçin
5. Environment Variables ekleyin:
   - `TOKEN` = Discord bot token'ınız
   - Diğer config değerlerinizi de ekleyin

### 2. Render
**Adımlar:**
1. https://render.com'a gidin
2. GitHub ile giriş yapın
3. "New Web Service" seçin
4. Bu repoyu bağlayın
5. Environment variables ekleyin

### 3. Yerel Çalıştırma
```bash
npm install
npm start
```

## 📋 Özellikler

- 🚔 LSPD Başvuru Sistemi
- 🎫 Ticket Sistemi
- ⏰ 7/24 Aktif Kalma Sistemi
- 📊 Otomatik Log Sistemi

## 🔧 Konfigürasyon

`config.json` dosyasını düzenleyin:
```json
{
  "token": "BOT_TOKEN_BURAYA",
  "channelId": "KANAL_ID",
  "ticketChannelId": "TICKET_KANAL_ID",
  "lspdApplicationChannelId": "LSPD_KANAL_ID",
  "staffRoleId": "STAFF_ROL_ID"
}
```

## 📝 Gereksinimler

- Node.js 18.x
- Discord.js 14.x
- @discordjs/voice

## 🛠️ Kurulum

1. Repoyu klonlayın
2. `npm install` çalıştırın
3. `config.json` dosyasını düzenleyin
4. Railway/Render'a deploy edin

## 🔄 Otomatik Yeniden Başlatma

Bot otomatik olarak:
- 5 dakikada bir ping gönderir
- Bağlantı kesilirse yeniden bağlanır
- Hata durumunda otomatik restart yapar

## 📞 Destek

Herhangi bir sorun için ticket sistemi üzerinden destek alabilirsiniz.
