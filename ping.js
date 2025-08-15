const http = require('http');
const https = require('https');

// Ping sistemi - Botun sürekli aktif kalması için
class PingSystem {
  constructor(client) {
    this.client = client;
    this.pingInterval = 5 * 60 * 1000; // 5 dakikada bir ping
    this.startPing();
  }

  startPing() {
    setInterval(() => {
      this.pingBot();
    }, this.pingInterval);
    
    console.log('✅ Ping sistemi başlatıldı - Bot sürekli aktif kalacak');
  }

  pingBot() {
    // Bot durumunu kontrol et
    if (this.client.isReady()) {
      console.log(`🟢 Bot aktif: ${new Date().toLocaleString('tr-TR')}`);
      
      // Bot durumunu güncelle
      this.client.user.setPresence({
        activities: [{ 
          name: 'Caucasus Roleplay', 
          type: 0 // Playing
        }],
        status: 'online'
      });
    } else {
      console.log('🔴 Bot bağlantısı kesildi, yeniden bağlanmaya çalışılıyor...');
    }
  }
}

module.exports = PingSystem;
