const toggle = document.querySelector('.menu-toggle');
const header = document.querySelector('.topbar');
toggle?.addEventListener('click', () => {
  const opened = header.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(opened));
});
document.querySelectorAll('.main-nav a, .utility-nav a').forEach(link => {
  link.addEventListener('click', () => {
    header.classList.remove('open');
    toggle?.setAttribute('aria-expanded', 'false');
  });
});
