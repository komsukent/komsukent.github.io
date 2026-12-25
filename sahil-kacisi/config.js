// Sahil Kaçışı — ziyaretçi sayacı ayarı
// Firebase konsolu > Proje ayarları > Genel > "Web uygulamaların" > SDK yapılandırması
// oradaki firebaseConfig nesnesini aşağıya yapıştır (measurementId satırı da olmalı).
// Boş (null) kalırsa oyun normal çalışır, sadece sayım yapılmaz.
window.FIREBASE_CONFIG = null;

// REKLAM PANOLARI
// Sahildeki büyük panolarda görünecek reklam resimleri. Resimleri "reklam" klasörüne koy,
// yollarını aşağıya yaz (en iyi boyut: 1200 x 600, yatay). Boş bırakırsan hazır örnek panolar görünür.
// Örnek:  window.REKLAMLAR = ['reklam/reklam1.jpg', 'reklam/reklam2.png'];
window.REKLAMLAR = [];
