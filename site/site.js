'use strict';

const $ = selector => document.querySelector(selector);
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const menu = $('#menu');
const nav = $('#nav');
const links = [...nav.querySelectorAll('a')];
const sections = links.map(link => $(link.hash));
const art = $('.universe');
const stage = $('.showcase');
const demo = $('#demo');
const screen = $('.screen');
const chapters = [...document.querySelectorAll('[data-clip]')];
const clips = [...document.querySelectorAll('.captures video')];
const viewer = $('#viewer');
const reel = $('#viewer video');
const still = $('#viewer img');
const credits = $('#credits');
const playButton = $('#playback');
let current = 0;
let playing = motion.matches;
let inView = false;

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

// Only the current recording plays, and only while the stage is visible.
function syncPlayback() {
  clips.forEach((clip, i) => {
    if (i === current && playing && inView && !document.hidden && !viewer.open && !credits.open) {
      clip.play().catch(error => {
        if (error.name === 'NotAllowedError') {
          playing = false;
          syncPlayback();
        }
      });
    } else {
      clip.pause();
    }
  });
  playButton.setAttribute('aria-label', playing ? 'Pause recording' : 'Play recording');
  playButton.querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
}

function selectClip(index) {
  current = index;
  chapters.forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === index));
    clips[i].classList.toggle('current', i === index);
  });
  if (playing && clips[index].currentTime > 0) clips[index].currentTime = 0;
  syncPlayback();
}

selectClip(0);
new IntersectionObserver(([entry]) => {
  inView = entry.intersectionRatio >= .15;
  syncPlayback();
}, { threshold: .15 }).observe(screen);
document.addEventListener('visibilitychange', syncPlayback);
playButton.addEventListener('click', () => {
  playing = !playing;
  syncPlayback();
});

// The sticky part of the stage is exactly the distance available for the three chapters.
function timeline() {
  const start = demo.offsetTop - $('header').offsetHeight;
  const length = demo.clientHeight - stage.offsetHeight;
  return { start, length, progress: (scrollY - start) / length };
}

chapters.forEach((button, i) => button.addEventListener('click', () => {
  if (getComputedStyle(stage).position === 'sticky') {
    const { start, length } = timeline();
    scrollTo({ top: start + length * (i + .5) / clips.length, behavior: 'instant' });
  }
  selectClip(i);
}));

function updateScene() {
  const active = sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .36);
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  if (!motion.matches) return;
  if (scrollY <= innerHeight) {
    art.style.setProperty('--drift', `${scrollY * .12}px`);
    art.style.setProperty('--tilt', `${scrollY * -.017}deg`);
  }
  if (getComputedStyle(stage).position === 'sticky') {
    const { progress } = timeline();
    const index = Math.max(0, Math.min(clips.length - 1, Math.floor(progress * clips.length)));
    if (index !== current) selectClip(index);
    const entrance = Math.max(0, Math.min(1, -progress * 1.65));
    screen.style.transform = `perspective(1000px) rotateX(${entrance * 18}deg) rotateY(${-entrance * 9}deg) scale(${1 - entrance * .12})`;
  } else {
    screen.style.transform = '';
  }
}

let queued = false;
function scheduleScene() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    updateScene();
    queued = false;
  });
}
window.addEventListener('scroll', scheduleScene, { passive: true });
window.addEventListener('resize', scheduleScene);
updateScene();
motion.addEventListener('change', () => {
  playing = motion.matches;
  screen.style.transform = '';
  art.removeAttribute('style');
  syncPlayback();
  updateScene();
});
$('#overview').addEventListener('pointermove', event => {
  if (!motion.matches || event.pointerType !== 'mouse') return;
  art.style.setProperty('--mx', `${(event.clientX / innerWidth - .5) * 22}px`);
  art.style.setProperty('--my', `${(event.clientY / innerHeight - .5) * 18}px`);
});

// The reel is opt-in, including its soundtrack. The other videos are silent.
const cut = $('#cut');
const download = $('.downloads a');

function showMedia(isReel) {
  cut.hidden = !isReel;
  reel.hidden = !isReel;
  still.hidden = isReel;
  download.nextElementSibling.hidden = !isReel;
  viewer.showModal();
  syncPlayback();
}

function playCut(portrait, time = 0) {
  viewer.classList.toggle('portrait-cut', portrait);
  cut.textContent = portrait ? 'View widescreen cut' : 'View portrait cut';
  const source = portrait ? 'media/portrait' : 'media/reel';
  reel.poster = source + '.webp';
  reel.src = source + '.mp4';
  reel.currentTime = time;
  download.href = reel.src;
  download.download = portrait ? 'GUID-Visual-Overlay-portrait.mp4' : 'GUID-Visual-Overlay.mp4';
  download.textContent = 'Download reel';
  reel.play().catch(() => { /* Native controls remain available. */ });
}
cut.addEventListener('click', () => {
  playCut(!viewer.classList.contains('portrait-cut'), reel.currentTime);
});
$('#watch').addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  showMedia(true);
  playCut(matchMedia('(orientation: portrait)').matches);
});
$('#zoom').addEventListener('click', () => {
  still.src = clips[current].poster;
  still.alt = clips[current].getAttribute('aria-label');
  viewer.classList.remove('portrait-cut');
  download.href = still.src;
  download.download = chapters[current].dataset.clip + '.webp';
  download.textContent = 'Download screenshot';
  showMedia(false);
});
$('#attribution').addEventListener('click', () => {
  credits.showModal();
  syncPlayback();
});
viewer.addEventListener('close', () => {
  reel.pause();
  if (reel.currentTime) reel.currentTime = 0;
});
for (const dialog of [viewer, credits]) {
  dialog.addEventListener('close', syncPlayback);
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
}

// The sprite contains three GUIDs, each occupying three rows of six styles.
const styles = [
  'bottts', 'adventurer', 'avataaars', 'bigEars', 'bigSmile', 'croodles',
  'dylan', 'lorelei', 'micah', 'notionists', 'openPeeps', 'personas',
  'adventurerNeutral', 'avataaarsNeutral', 'bigEarsNeutral', 'croodlesNeutral', 'loreleiNeutral', 'notionistsNeutral',
];
const pastel = ['#d1c4ff', '#ffe1a7', '#b3e8ff', '#ffb6cd', '#c3f4df', '#ffccad', '#f4d3ff'];
const samples = ['10', '19', '27'];
const portrait = $('.portrait span');
let sample = 0;
function animateFace() {
  if (motion.matches) portrait.animate(
    [{ transform: 'scale(.85) rotate(-6deg)' }, { transform: 'scale(1.04)' }, { transform: 'none' }],
    { duration: 330, easing: 'ease-out' },
  );
}
styles.forEach((key, i) => {
  const button = document.createElement('button');
  const name = key[0].toUpperCase() + key.slice(1).replace(/[A-Z]/g, ' $&');
  button.setAttribute('aria-label', name);
  button.title = name;
  button.style.setProperty('--x', `${i % 6 * 20}%`);
  button.style.setProperty('--y', `${Math.floor(i / 6) * 12.5}%`);
  button.style.setProperty('--pastel', pastel[i % pastel.length]);
  button.addEventListener('click', () => {
    $('.faces [aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    portrait.style.cssText = button.style.cssText;
    $('.preview h3').textContent = name;
    $('#setting b').textContent = `"${key}"`;
    animateFace();
  });
  button.setAttribute('aria-pressed', 'false');
  $('.faces').append(button);
});
$('.faces button').click();
$('#sample').addEventListener('click', () => {
  sample = (sample + 1) % samples.length;
  $('.studio').style.setProperty('--sample', `${sample * 37.5}%`);
  $('#sample code').textContent = `550e8400-e29b-41d4-a716-4466554400${samples[sample]}`;
  animateFace();
});

let feedback;
for (const button of document.querySelectorAll('.snippet')) {
  button.addEventListener('click', async () => {
    const code = button.querySelector('code');
    try {
      await navigator.clipboard.writeText(code.textContent);
      $('.toast').textContent = button.id === 'install' ? 'Copied. Paste into VS Code Quick Open.' : 'Setting copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      $('.toast').textContent = 'Text selected. Use your copy shortcut.';
    }
    clearTimeout(feedback);
    feedback = setTimeout(() => { $('.toast').textContent = ''; }, 3000);
  });
}
