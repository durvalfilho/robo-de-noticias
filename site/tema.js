// Roda antes da página aparecer, para o tema escolhido não piscar.
(() => {
  const raiz = document.documentElement, TEMAS = ['claro', 'escuro'];
  const aplicar = (tema) => { if (TEMAS.includes(tema)) raiz.dataset.tema = tema; else delete raiz.dataset.tema; };
  try { aplicar(localStorage.getItem('tema')); } catch { /* navegação privada */ }
  document.addEventListener('DOMContentLoaded', () => {
    const campo = document.getElementById('tema');
    campo.value = raiz.dataset.tema ?? '';
    campo.addEventListener('change', () => {
      aplicar(campo.value);
      try { localStorage.setItem('tema', campo.value); } catch { /* navegação privada */ }
    });
  });
})();
