const WEATHER_LINES = ['A clear little sky.', 'Stay with me until the rain stops?', 'Snow, just for us.'];
const TALK_LINES = ['Hey, you made it home.', 'Want to go somewhere together?', 'I like the quiet with you.', 'You make ordinary days special.'];

function rect(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), width, height);
}

function drawPerson(ctx, x, y, shirt, hair, step, skirt) {
  rect(ctx, x - 7, y + 22, 18, 3, '#624953');
  rect(ctx, x, y + 12, 4, 10 + step, '#343044');
  rect(ctx, x + 6, y + 12, 4, 10 - step, '#343044');
  rect(ctx, x - 2, y + 21 + step, 6, 3, '#282333');
  rect(ctx, x + 6, y + 21 - step, 6, 3, '#282333');
  rect(ctx, x - 3, y + 2, 16, 12, shirt);
  rect(ctx, x - 6, y + 4, 4, 9, '#e7ad89');
  rect(ctx, x + 13, y + 4, 4, 9, '#e7ad89');
  if (skirt) rect(ctx, x - 4, y + 10, 18, 6, shirt);
  rect(ctx, x - 2, y - 12, 14, 15, '#e7ad89');
  rect(ctx, x - 4, y - 15, 18, 6, hair);
  rect(ctx, x - 4, y - 10, 4, 9, hair);
  if (skirt) rect(ctx, x + 11, y - 10, 4, 15, hair);
  rect(ctx, x + 2, y - 5, 2, 2, '#392d39');
  rect(ctx, x + 8, y - 5, 2, 2, '#392d39');
  rect(ctx, x + 5, y - 1, 3, 1, '#a95f64');
}

function drawCat(ctx, x, y, elapsed) {
  const pose = Math.floor(elapsed / 4) % 3;
  const tail = Math.round(Math.sin(elapsed * 1.6) * 3);
  const outline = '#4e315f';
  const fur = '#d99472';
  const cream = '#f4c39a';
  rect(ctx, x - 12, y + 8, 25, 2, '#8a587f');
  // Body and paws: Toha stays on the rug and idles between three tiny poses.
  rect(ctx, x - 8, y - 7, 16, 15, outline);
  rect(ctx, x - 6, y - 6, 12, 12, fur);
  rect(ctx, x - 8, y + 5, 6, 5, cream);
  rect(ctx, x + 2, y + 5, 6, 5, cream);
  // Head, ears, and face.
  rect(ctx, x - 10, y - 17, 20, 12, outline);
  rect(ctx, x - 8, y - 15, 16, 9, fur);
  rect(ctx, x - 8, y - 18, 5, 5, outline);
  rect(ctx, x + 3, y - 18, 5, 5, outline);
  rect(ctx, x - 6, y - 15, 3, 3, cream);
  rect(ctx, x + 3, y - 15, 3, 3, cream);
  if (pose === 2) {
    rect(ctx, x - 5, y - 10, 3, 1, outline);
    rect(ctx, x + 3, y - 10, 3, 1, outline);
    rect(ctx, x - 1, y - 7, 3, 2, '#e9a2ac');
  } else {
    rect(ctx, x - 5, y - 11, 2, 2, outline);
    rect(ctx, x + 4, y - 11, 2, 2, outline);
    rect(ctx, x - 1, y - 8, 3, 2, '#e9a2ac');
  }
  // Tail waves gently while Toha sits.
  rect(ctx, x + 8, y - 2 + tail, 5, 3, outline);
  rect(ctx, x + 12, y - 6 + tail, 3, 6, outline);
  if (pose === 1) rect(ctx, x - 3, y + 1, 7, 2, cream);
}

function drawRoom(ctx, weather, elapsed, getHour) {
  const hour = getHour();
  const night = hour < 6 || hour >= 18;
  rect(ctx, 0, 0, 320, 180, '#9c7886');
  rect(ctx, 0, 0, 320, 7, '#604b62');
  for (let x = 0; x < 320; x += 32) rect(ctx, x, 7, 1, 104, '#a98692');
  rect(ctx, 0, 108, 320, 72, '#9b6c64');
  for (let y = 112; y < 180; y += 12) {
    rect(ctx, 0, y, 320, 1, '#79534f');
    for (let x = (y % 24) * 3; x < 320; x += 48) rect(ctx, x, y, 1, 12, '#79534f');
  }
  rect(ctx, 0, 103, 320, 5, '#654c59');
  rect(ctx, 117, 13, 104, 70, '#604759');
  rect(ctx, 122, 18, 94, 60, night ? '#303952' : hour >= 16 ? '#e8a183' : '#94c5cf');
  for (let i = 0; i < 13; i++) {
    const x = 126 + (i * 37) % 85;
    const y = 21 + (i * 13) % 42;
    if (night) rect(ctx, x, y, 1, 1, '#f8e0ac');
    else if (i < 5) rect(ctx, x, y, 12, 3, '#d9e4d9');
  }
  rect(ctx, 185, 25, 10, 10, night ? '#f5e0b6' : '#ffe0a1');
  rect(ctx, 122, 65, 94, 13, '#657d79');
  for (let i = 0; i < 9; i++) rect(ctx, 122 + i * 11, 60 + (i % 3) * 3, 8, 18, '#53676e');
  if (weather === 1) for (let i = 0; i < 45; i++) rect(ctx, 123 + (i * 29 + Math.floor(elapsed * 17)) % 91, 19 + (i * 17 + Math.floor(elapsed * 65)) % 57, 1, 4, '#b8d9e9');
  if (weather === 2) for (let i = 0; i < 25; i++) rect(ctx, 123 + (i * 29) % 91, 19 + (i * 17 + Math.floor(elapsed * 9)) % 57, 2, 2, '#fff5e8');
  rect(ctx, 167, 18, 4, 60, '#604759'); rect(ctx, 122, 46, 94, 4, '#604759');
  rect(ctx, 122, 78, 94, 5, '#c49a88'); rect(ctx, 110, 12, 9, 74, '#d3a0a1'); rect(ctx, 220, 12, 9, 74, '#d3a0a1');
  rect(ctx, 25, 80, 58, 43, '#684957'); rect(ctx, 21, 77, 66, 6, '#d0a080');
  rect(ctx, 30, 89, 48, 12, '#a67a75'); rect(ctx, 30, 104, 48, 12, '#a67a75'); rect(ctx, 52, 94, 5, 2, '#e9c18b'); rect(ctx, 52, 109, 5, 2, '#e9c18b');
  rect(ctx, 34, 65, 26, 12, '#f0c5ad'); rect(ctx, 36, 67, 22, 2, '#a97882'); rect(ctx, 45, 71, 4, 4, '#c66e7f');
  rect(ctx, 245, 83, 52, 42, '#6d4e5b'); rect(ctx, 241, 79, 60, 5, '#d0a080'); rect(ctx, 250, 63, 37, 16, '#473e50'); rect(ctx, 254, 67, 13, 8, '#d9ad80'); rect(ctx, 272, 66, 10, 10, '#85778a'); rect(ctx, 275, 68, 4, 6, '#403847');
  rect(ctx, 91, 87, 12, 19, '#c59177'); for (let i = 0; i < 5; i++) rect(ctx, 88 + i * 4, 75 + (i % 2) * 5, 5, 13, '#648a73');
  rect(ctx, 101, 127, 125, 33, '#bc8d91'); rect(ctx, 106, 132, 115, 23, '#d7a6a1'); rect(ctx, 111, 136, 105, 15, '#c1959d');
  rect(ctx, 14, 30, 42, 28, '#684f62'); rect(ctx, 18, 34, 34, 20, '#d5b9a2'); rect(ctx, 25, 42, 9, 8, '#ba7c89'); rect(ctx, 36, 39, 9, 11, '#78978c');
  const x = 139 + Math.sin(elapsed * .65) * 18;
  const y = 112 + Math.sin(elapsed * .9) * 4;
  const step = Math.round(Math.sin(elapsed * 7) * 2);
  drawPerson(ctx, x, y, '#7899a3', '#423342', step, false);
  drawPerson(ctx, x + 29, y, '#d08b9c', '#674451', -step, true);
  drawCat(ctx, 232, 143, elapsed);
  return { x, y };
}

function createRoom(canvas, onBubble, getHour) {
  const ctx = canvas.getContext('2d');
  let weather = 0;
  let talking = 0;
  let bubbleUntil = 0;
  let frame;

  function say(message) { onBubble(message); bubbleUntil = performance.now() + 4500; }
  function tick(ms) {
    const people = drawRoom(ctx, weather, ms / 1000, getHour);
    if (ms < bubbleUntil) onBubble('', { visible: true, x: (people.x + 18) / 3.2, y: (people.y - 38) / 1.8 });
    else onBubble('', { visible: false });
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);

  return {
    changeWeather() { weather = (weather + 1) % 3; say(WEATHER_LINES[weather]); },
    setWeather(kind) { weather = kind; },
    talk() { say(TALK_LINES[talking++ % TALK_LINES.length]); },
    destroy() { cancelAnimationFrame(frame); }
  };
}

window.AppRoom = { createRoom };
