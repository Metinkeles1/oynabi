export function HowToPlay() {
  return (
    <>
      <h2>Nasıl oynanır?</h2>
      <ol>
        <li>Bir tüpe dokun, en üstteki bilye seçilsin.</li>
        <li>Bilyeyi bırakmak istediğin tüpe dokun.</li>
        <li>Bilye yalnızca boş tüpe veya aynı renkteki bilyenin üstüne konur.</li>
        <li>Üst üste duran aynı renkli bilyeler, yer varsa birlikte gider.</li>
        <li>Bir tüpe en fazla dört bilye sığar.</li>
        <li>Her tüpte tek renk kalınca günün bölümü biter.</li>
      </ol>
    </>
  );
}

export function Details() {
  return (
    <div className="grid gap-x-10 lg:grid-cols-[19rem_minmax(0,1fr)]">
      <div>
        <h2>İpuçları</h2>
        <ul>
          <li>Boş tüpleri hemen doldurma. Sıkıştığında seni kurtaran onlardır.</li>
          <li>Önce altta kalan rengi açmaya çalış. Üstteki kolay hamleler genelde bekleyebilir.</li>
          <li>Boş tüpe koyacağın rengin öteki bilyelerine ulaşabildiğinden emin ol.</li>
          <li>Hamle kalmadıysa baştan başlamadan önce birkaç hamle geri al.</li>
        </ul>
      </div>
      <div>

        <h2>Sık sorulanlar</h2>
        <h3>Yeni bölüm ne zaman gelir?</h3>
        <p>Her gece Türkiye saatiyle 00:00’da. Aynı gün herkes aynı bölümü oynar.</p>
        <h3>Her bölüm çözülebilir mi?</h3>
        <p>Evet. Çözümü bulunmayan bir dağılım hiçbir zaman günün bölümü olmaz.</p>
        <h3>Hangi gün daha zor?</h3>
        <p>
          Hafta beş renkle başlar. Çarşamba altı, cuma yedi renge çıkar. En zor bölüm sekiz renkle
          pazar günüdür.
        </p>
        <h3>Seri nasıl işler?</h3>
        <p>
          Günün bölümünü bitirdiğinde serin bir gün artar. Bir günü atlarsan seri yeniden başlar.
        </p>
        <h3>Renkleri ayırt edemiyorum, oynayabilir miyim?</h3>
        <p>Evet. Her rengin üstünde ayrı bir sembol var; yalnızca sembollere bakarak oynayabilirsin.</p>
        <h3>Üye olmam gerekiyor mu?</h3>
        <p>
          Hayır. Serin ve yarım kalan bölümün yalnızca bu tarayıcıda saklanır. Tarayıcı verilerini
          silersen onlar da silinir.
        </p>
      </div>
    </div>
  );
}
