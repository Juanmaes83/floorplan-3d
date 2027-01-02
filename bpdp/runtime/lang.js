/* BP-DP · IDIOMA DE LA PÁGINA PROPIA (demostraciones de la Home). Dentro de RUBIK manda FloorPlanText de index.html; aquí,
 * que no se carga el editor, se lee la misma preferencia guardada. ES → español; EN y ZH → inglés (como la tarjeta de Entregar). */
(function () {
  'use strict';
  let lang = 'es'; try { lang = localStorage.getItem('rubik-sota-floorplan-lang') || 'es'; } catch { /* sin almacenamiento: español */ }
  const en = lang === 'en' || lang === 'zh';
  if (typeof window.FloorPlanText !== 'function') window.FloorPlanText = (es, english) => en ? english : es;
  if (!en) return;
  document.documentElement.lang = 'en';
  document.addEventListener('DOMContentLoaded', () => { for (const n of document.querySelectorAll('[data-en]')) n.textContent = n.dataset.en; });
})();
