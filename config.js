// ============================================================
//  CONFIGURACIÓN: cambia SOLO este archivo con tus datos.
// ============================================================
window.GAM_CONFIG = {
  // --- WEB (Google AdSense) ---------------------------------
  // Tu ID de editor (el mismo que en micvgratis.github.io/ads.txt)
  adsenseClient: "ca-pub-2453913628416113",
  // IDs de los bloques de anuncios que crees en AdSense > Anuncios > Por bloque de anuncios.
  // Si los dejas vacíos y tienes activados los "Anuncios automáticos", Google los coloca solo.
  adsenseSlots: { ad1: "", ad2: "" },

  // --- APP (Google AdMob) -----------------------------------
  // En la app NO se puede usar AdSense; se usa AdMob.
  // Estos son los IDs de PRUEBA oficiales de Google. Cámbialos por los tuyos
  // antes de publicar y pon testing:false.
  admob: {
    enabled: true,
    testing: true,
    bannerAndroid: "ca-app-pub-3940256099942544/6300978111",
    bannerIOS: "ca-app-pub-3940256099942544/2934735716"
  }
};
