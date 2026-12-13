'use strict';

const chapterNav = document.querySelector('nav');
const links = Array.from(chapterNav.querySelectorAll('a'));
const chapters = links.map((link) => document.querySelector(link.hash));
let active = -1;
function updateChapter() {
  const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const index = end
    ? links.length - 1
    : Math.max(
        0,
        chapters.findLastIndex(
          (section) => section.getBoundingClientRect().top <= chapterNav.offsetHeight + 30,
        ),
      );
  if (index === active) return;
  if (active >= 0) links[active].removeAttribute('aria-current');
  active = index;
  const link = links[index];
  link.setAttribute('aria-current', 'location');
  chapterNav.scrollLeft = link.offsetLeft - (chapterNav.clientWidth - link.offsetWidth) / 2;
}
window.addEventListener('scroll', updateChapter, { passive: true });
window.addEventListener('resize', updateChapter);
updateChapter();
