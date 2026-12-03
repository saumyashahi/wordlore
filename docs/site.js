// The film plays muted on its own; this button lets visitors hear it.
(() => {
  const film = document.getElementById('film');
  const button = document.getElementById('sound');
  button.addEventListener('click', () => {
    film.muted = !film.muted;
    if (!film.muted) { film.currentTime = 0; film.play(); }
    button.textContent = film.muted ? '♪ sound on' : '♪ sound off';
  });
})();
