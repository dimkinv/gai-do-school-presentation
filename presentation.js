const sky = document.querySelector('.stars');
const count = Math.max(75, Math.min(350, Math.round(innerWidth * innerHeight / 4200)));
const stars = document.createDocumentFragment();

for (let i = 0; i < count; i++) {
  const star = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  star.setAttribute('cx', Math.random() * 100 + '%');
  star.setAttribute('cy', Math.random() * 100 + '%');
  star.setAttribute('r', 0.65 + Math.random() ** 2 * 1.1);
  star.setAttribute('opacity', 0.24 + Math.random() * 0.38);
  if (i % 5 === 0) {
    star.classList.add('twinkle');
    star.style.animationDuration = (5 + Math.random() * 5) + 's';
    star.style.animationDelay = (-Math.random() * 10) + 's';
  }
  stars.append(star);
}
sky.append(stars);

const opening = document.querySelector('#opening');
const challenge = opening.querySelector('template');
if (new URLSearchParams(location.search).get('opening') !== 'a') {
  opening.classList.add('challenge');
  opening.replaceChildren(opening.querySelector('canvas'), opening.querySelector('h2'), challenge.content);
} else {
  challenge.remove();
}

const deck = new Reveal({
  plugins: [RevealNotes],
  hash: true,
  fragmentInURL: true,
  showNotes: new URLSearchParams(location.search).has('rehearse'),
  width: 1280,
  height: 720,
  margin: 0,
  rtl: true,
  center: false,
  controls: false,
  progress: false,
  scrollActivationWidth: null,
  transition: 'none'
});
// Load on first entry and keep the same session if we revisit the demo.
const demo = document.querySelector('#demo');
const frame = demo.querySelector('iframe');
function showDemo() {
  demo.inert = deck.getCurrentSlide() !== demo;
  if (!demo.inert && frame && !frame.hasAttribute('src') && window === window.top) {
    frame.src = demo.querySelector('a').href;
  }
}
deck.on('ready', showDemo);
deck.on('slidechanged', showDemo);
demo.querySelector('.demo-back').addEventListener('click', () => deck.prev());
demo.querySelector('.demo-next').addEventListener('click', () => deck.next());
deck.initialize();

document.querySelector('.reveal').addEventListener('click', event => {
  if (event.defaultPrevented || deck.isOverview() || deck.isPaused()) return;
  if (event.target.closest('#demo, a, button, input, select, textarea, [contenteditable], .speaker-notes')) return;
  deck.next();
});
