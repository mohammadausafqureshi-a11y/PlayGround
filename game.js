import * as THREE from 'three';

const mount = document.querySelector('#world');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x88b9c0);
scene.fog = new THREE.Fog(0x9ab9af, 135, 310);
const camera = new THREE.PerspectiveCamera(51, innerWidth / innerHeight, .1, 700);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.17;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xc9e5e5, 0x394a37, 2.05));
const sun = new THREE.DirectionalLight(0xffe7c1, 3.25);
sun.position.set(-65, 105, -40); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -125; sun.shadow.camera.right = 125; sun.shadow.camera.top = 120; sun.shadow.camera.bottom = -120;
sun.shadow.bias = -.00015; scene.add(sun);

const mat = (color, roughness = .75, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const grassMat = mat(0x718b68), asphaltMat = mat(0x343a3b, .94), whiteMat = mat(0xf0eee2), curbRed = mat(0xd84c40), curbWhite = mat(0xf1eee6), barrierMat = mat(0xe6e6dc), glassMat = new THREE.MeshStandardMaterial({ color: 0x203438, roughness: .22, metalness: .25 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), grassMat);
ground.rotation.x = -Math.PI / 2; ground.position.y = -.42; ground.receiveShadow = true; scene.add(ground);

// Monaco-inspired coastal street circuit, built as a smooth closed racing line.
const pathPoints = [
  new THREE.Vector3(-53, 0, -34), new THREE.Vector3(-25, 0, -37), new THREE.Vector3(12, 0, -37), new THREE.Vector3(43, 0, -35),
  new THREE.Vector3(59, 0, -28), new THREE.Vector3(67, 0, -13), new THREE.Vector3(66, 0, 9), new THREE.Vector3(56, 0, 26),
  new THREE.Vector3(39, 0, 34), new THREE.Vector3(12, 0, 36), new THREE.Vector3(-20, 0, 36), new THREE.Vector3(-47, 0, 33),
  new THREE.Vector3(-62, 0, 24), new THREE.Vector3(-69, 0, 7), new THREE.Vector3(-67, 0, -12), new THREE.Vector3(-61, 0, -27)
];
const trackCurve = new THREE.CatmullRomCurve3(pathPoints, true, 'catmullrom', .18);
const trackLength = trackCurve.getLength();
const samples = 520, roadHalf = 7.2;
function sampleAt(t) {
  const point = trackCurve.getPointAt(((t % 1) + 1) % 1);
  const tangent = trackCurve.getTangentAt(((t % 1) + 1) % 1).normalize();
  const right = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
  return { point, tangent, right };
}
function ribbon(halfWidth, y, material, offset = 0) {
  const positions = [], indices = [];
  for (let i = 0; i <= samples; i++) {
    const { point, right } = sampleAt(i / samples);
    const center = point.clone().addScaledVector(right, offset); center.y = y;
    const a = center.clone().addScaledVector(right, -halfWidth), b = center.clone().addScaledVector(right, halfWidth);
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    if (i < samples) { const n = i * 2; indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geo.setIndex(indices); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true; scene.add(mesh); return mesh;
}
ribbon(roadHalf + .8, -.19, mat(0x777b72));
ribbon(roadHalf, -.14, asphaltMat);
ribbon(.13, -.125, whiteMat, roadHalf - .42); ribbon(.13, -.125, whiteMat, -roadHalf + .42);
// Alternating red/ivory kerbs at the racing-line edges.
for (let i = 0; i < 220; i++) {
  const t = i / 220, { point, tangent, right } = sampleAt(t);
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(.78, .13, trackLength / 220 * .48), (i % 2 ? curbRed : curbWhite));
    curb.position.copy(point).addScaledVector(right, side * (roadHalf + .32)); curb.position.y = -.035;
    curb.rotation.y = Math.atan2(tangent.x, tangent.z); curb.receiveShadow = true; scene.add(curb);
  }
}

// Scenic coastal water, promenade and distant city blocks.
const water = new THREE.Mesh(new THREE.PlaneGeometry(440, 250), new THREE.MeshStandardMaterial({ color: 0x4e98a0, roughness: .38, metalness: .12 }));
water.rotation.x = -Math.PI / 2; water.position.set(15, -.5, 157); scene.add(water);
const promenade = new THREE.Mesh(new THREE.BoxGeometry(250, .42, 19), mat(0xc6bca5)); promenade.position.set(0, -.13, 72); promenade.receiveShadow = true; scene.add(promenade);
const blockColors = [0xd5b9a1, 0xe4d6bb, 0xb5c5b5, 0xc8a79a, 0xe7d4aa, 0xaaaeb0];
for (let i = 0; i < 24; i++) {
  const x = -118 + i * 10.2, depth = 9 + (i % 4) * 3, height = 12 + ((i * 7) % 5) * 3.8;
  const building = new THREE.Mesh(new THREE.BoxGeometry(8.5, height, depth), mat(blockColors[i % blockColors.length]));
  building.position.set(x, height / 2 - .35, 88 + depth / 2); building.castShadow = true; building.receiveShadow = true; scene.add(building);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(8.7, .45, depth + .2), mat(0x7f6254)); roof.position.set(x, height - .1, 88 + depth / 2); scene.add(roof);
  for (let floor = 1; floor < Math.floor(height / 3); floor++) {
    const windows = new THREE.Mesh(new THREE.BoxGeometry(7.7, .65, .08), mat(i % 3 ? 0x67817d : 0x9ab6b1, .35, .1)); windows.position.set(x, floor * 3 - .3, 88 + .1); scene.add(windows);
  }
}
// Pit complex beside the start/finish straight.
const pit = new THREE.Mesh(new THREE.BoxGeometry(68, 8.2, 12), mat(0xe2e0d6)); pit.position.set(-10, 4.1, -49.5); pit.castShadow = true; pit.receiveShadow = true; scene.add(pit);
const pitGlass = new THREE.Mesh(new THREE.BoxGeometry(65, 2.2, .14), new THREE.MeshStandardMaterial({ color: 0x91b7b2, roughness: .2, metalness: .2 })); pitGlass.position.set(-10, 6.2, -43.42); scene.add(pitGlass);
const pitRoof = new THREE.Mesh(new THREE.BoxGeometry(72, .55, 14), mat(0x384744)); pitRoof.position.set(-10, 8.45, -49.5); scene.add(pitRoof);

// Grandstand and colorful crowd dots on the outside of the harbor section.
const standBase = new THREE.Mesh(new THREE.BoxGeometry(45, 6, 7), mat(0x535b57)); standBase.position.set(15, 2.65, 48); standBase.castShadow = true; scene.add(standBase);
for (let row = 0; row < 4; row++) {
  const tier = new THREE.Mesh(new THREE.BoxGeometry(46, .42, 2.15), mat(row % 2 ? 0xc7c8bd : 0x9ba79d));
  tier.position.set(15, 2.4 + row * .93, 44.2 + row * 1.25); tier.rotation.x = -.08; scene.add(tier);
  for (let n = 0; n < 57; n++) {
    const crowd = new THREE.Mesh(new THREE.BoxGeometry(.22, .38, .2), mat([0xe8d7ac, 0x71998c, 0xb95443, 0x466985, 0xe9e7da][(n * 3 + row * 7) % 5]));
    crowd.position.set(-7 + n * .78, 2.75 + row * .93 + ((n % 3) * .05), 44.5 + row * 1.25); scene.add(crowd);
  }
}
const standRoof = new THREE.Mesh(new THREE.BoxGeometry(49, .65, 10), mat(0x293b38)); standRoof.position.set(15, 7.25, 48); standRoof.castShadow = true; scene.add(standRoof);

// Trackside safety barriers and regularly spaced marshal boards.
for (let i = 0; i < 112; i++) {
  const t = i / 112, { point, tangent, right } = sampleAt(t);
  for (const side of [-1, 1]) {
    const barrier = new THREE.Mesh(new THREE.BoxGeometry(4.25, .82, .32), barrierMat);
    barrier.position.copy(point).addScaledVector(right, side * 9.65); barrier.position.y = .31;
    barrier.rotation.y = Math.atan2(tangent.x, tangent.z); barrier.receiveShadow = true; scene.add(barrier);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.27, .15, .35), i % 2 ? curbRed : mat(0xd5d2c6));
    stripe.position.copy(barrier.position); stripe.position.y = .48; stripe.rotation.y = barrier.rotation.y; scene.add(stripe);
  }
}
// Palm trees on the seafront and infield.
function palm(x, z, scale = 1) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.17 * scale, .28 * scale, 5 * scale, 7), mat(0x795b3d));
  trunk.position.set(x, 2.5 * scale, z); trunk.castShadow = true; scene.add(trunk);
  for (let j = 0; j < 7; j++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(.4 * scale, 3.8 * scale, 5), mat(j % 2 ? 0x416f52 : 0x598254));
    leaf.position.set(x + Math.cos(j * Math.PI * 2 / 7) * 1.3 * scale, 5 * scale, z + Math.sin(j * Math.PI * 2 / 7) * 1.3 * scale);
    leaf.rotation.z = Math.cos(j * Math.PI * 2 / 7) * .65; leaf.rotation.x = Math.sin(j * Math.PI * 2 / 7) * .65; leaf.castShadow = true; scene.add(leaf);
  }
}
for (let i = 0; i < 15; i++) palm(-92 + i * 12.3, 56 + (i % 2) * 4, .8 + (i % 3) * .12);

const teams = [
  { name: 'YOU', color: 0xd8ef5d, accent: 0x26331c },
  { name: 'V. ROSSI', color: 0x1784b6, accent: 0xece9df },
  { name: 'M. KATO', color: 0xe44236, accent: 0xf3d333 },
  { name: 'L. MOREAU', color: 0xb5b4b0, accent: 0x232629 },
  { name: 'A. SILVA', color: 0x7f47b6, accent: 0xefdd4e }
];
function makeCar(color, accent, isPlayer = false) {
  const root = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, roughness: .3, metalness: .24 });
  const trim = new THREE.MeshStandardMaterial({ color: accent, roughness: .33, metalness: .18 });
  const carbon = mat(0x171b1b, .42, .25), tire = mat(0x111313, .93), hub = mat(0x89918c, .3, .65);
  function part(geometry, material, x, y, z, parent = root) {
    const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  part(new THREE.BoxGeometry(1.48, .36, 2.5), paint, 0, .55, -.02);
  part(new THREE.BoxGeometry(1.68, .24, .83), paint, 0, .46, .86);
  part(new THREE.BoxGeometry(1.55, .28, .83), paint, 0, .47, -.81);
  // Long pointed nose, layered front and rear wings.
  part(new THREE.BoxGeometry(.82, .22, 1.3), paint, 0, .53, 1.61);
  part(new THREE.BoxGeometry(2.48, .13, .42), carbon, 0, .47, 2.16);
  part(new THREE.BoxGeometry(.18, .35, .19), paint, 0, .65, 2.14);
  part(new THREE.BoxGeometry(2.1, .16, .38), paint, 0, .66, -1.3);
  part(new THREE.BoxGeometry(1.64, .58, .47), carbon, 0, 1.02, -1.12);
  part(new THREE.BoxGeometry(.13, .62, .16), trim, -.58, .86, -.89);
  part(new THREE.BoxGeometry(.13, .62, .16), trim, .58, .86, -.89);
  // Cockpit, driver suit and helmet: a little character in every car.
  part(new THREE.BoxGeometry(.73, .22, .64), carbon, 0, .77, -.04);
  part(new THREE.CapsuleGeometry(.2, .42, 4, 8), trim, 0, 1.04, -.1);
  part(new THREE.SphereGeometry(.235, 16, 12), mat(isPlayer ? 0xf1f0df : 0xf3f0df, .28, .1), 0, 1.39, .06);
  part(new THREE.SphereGeometry(.24, 16, 8, 0, Math.PI * 2, 0, Math.PI * .48), trim, 0, 1.42, .07);
  part(new THREE.BoxGeometry(.34, .08, .07), glassMat, 0, 1.38, .27);
  // Four exposed slicks with metallic hubs.
  const wheelGroups = [];
  for (const x of [-.91, .91]) for (const z of [-.92, 1.0]) {
    const wheel = new THREE.Group(); wheel.position.set(x, .42, z); root.add(wheel); wheelGroups.push(wheel);
    const rubber = new THREE.Mesh(new THREE.CylinderGeometry(.39, .39, .27, 18), tire); rubber.rotation.z = Math.PI / 2; rubber.castShadow = true; wheel.add(rubber);
    const center = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .285, 16), hub); center.rotation.z = Math.PI / 2; wheel.add(center);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(.31, .31, .278, 20, 1, true), mat(0x292e2c)); stripe.rotation.z = Math.PI / 2; wheel.add(stripe);
  }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(.31, .035, 7, 20, Math.PI), carbon); halo.rotation.z = Math.PI; halo.position.set(0, 1.24, .03); root.add(halo);
  root.scale.setScalar(isPlayer ? 1 : .98);
  scene.add(root);
  return { root, wheelGroups, paint };
}
const player = makeCar(teams[0].color, teams[0].accent, true);
const bots = teams.slice(1).map((team, i) => ({ ...makeCar(team.color, team.accent), team, distance: -(i + 1) * 17 - 7, lateral: [-2.6, 2.4, -1.1, 3.2][i], speed: 66 + (i % 3) * 3.6, seed: i * 2.14 + .7 }));
let playerDistance = 0, lateral = 0, lateralVelocity = 0, speed = 0, raceTime = 0;
let mode = 'intro', countdownTimer = 0, toastTimer = 0, lastTime = 0;
const keys = new Set(), controlState = { left: false, right: false, throttle: false, brake: false, boost: false };
const byId = (id) => document.getElementById(id);
const introPanel = byId('intro-panel'), hud = byId('race-hud'), countdownEl = byId('countdown');
const mobileControls = byId('mobile-controls');
function distanceOnTrack(distance) { return ((distance % trackLength) + trackLength) % trackLength; }
function updateCarPose(car, distance, side, steer = 0) {
  const t = distanceOnTrack(distance) / trackLength, { point, tangent, right } = sampleAt(t);
  car.root.position.copy(point).addScaledVector(right, side); car.root.position.y = .02;
  car.root.rotation.y = Math.atan2(tangent.x, tangent.z) + steer * .08;
  car.wheelGroups.forEach((wheel, index) => {
    wheel.rotation.y = (index === 0 || index === 2) ? steer * .15 : 0;
  });
  return { point, tangent, right };
}
updateCarPose(player, playerDistance, 0);
bots.forEach((bot) => updateCarPose(bot, bot.distance, bot.lateral));

// Starting grid line and racing markers.
{
  const { point, tangent, right } = sampleAt(0);
  const line = new THREE.Mesh(new THREE.BoxGeometry(roadHalf * 2, .025, .62), whiteMat);
  line.position.copy(point); line.position.y = -.035; line.rotation.y = Math.atan2(tangent.x, tangent.z); scene.add(line);
  for (let i = 0; i < 5; i++) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.055, .075, 6, 8), mat(0x454d48));
    pole.position.copy(point).addScaledVector(right, -14 + i * 7); pole.position.y = 3; scene.add(pole);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(.55, .28, .25), mat(0x211f1c)); lamp.position.set(pole.position.x, 5.9, pole.position.z); scene.add(lamp);
    for (let light = 0; light < 3; light++) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 8), mat(0xa22320)); bulb.position.set(lamp.position.x - .16 + light * .16, 5.92, lamp.position.z + .14); scene.add(bulb);
    }
  }
}

const cameraTarget = new THREE.Vector3(), desiredCamera = new THREE.Vector3();
function setCamera(dt, cinematic = false) {
  const { point, tangent } = sampleAt(distanceOnTrack(playerDistance) / trackLength);
  if (cinematic) {
    desiredCamera.set(point.x - 22, 19, point.z + 32);
    camera.position.lerp(desiredCamera, 1 - Math.exp(-dt * .8));
    cameraTarget.copy(point).add(new THREE.Vector3(12, 0, -12));
  } else {
    const behind = tangent.clone().multiplyScalar(-11.7);
    desiredCamera.copy(player.root.position).add(behind).add(new THREE.Vector3(0, 5.2 + speed * .012, 0));
    camera.position.lerp(desiredCamera, 1 - Math.exp(-dt * 3.1));
    cameraTarget.copy(player.root.position).addScaledVector(tangent, 5.4).add(new THREE.Vector3(0, 1.2, 0));
  }
  camera.lookAt(cameraTarget);
}

function drawMap() {
  const canvas = byId('minimap'), ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height; ctx.clearRect(0, 0, w, h);
  const box = { x: 15, y: 13, w: 160, h: 102 };
  const mapPoint = (p) => ({ x: box.x + (p.x + 82) / 164 * box.w, y: box.y + (p.z + 48) / 96 * box.h });
  ctx.beginPath();
  for (let i = 0; i <= 180; i++) { const p = mapPoint(trackCurve.getPointAt(i / 180)); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
  ctx.closePath(); ctx.lineWidth = 9; ctx.strokeStyle = '#101c18'; ctx.stroke();
  ctx.lineWidth = 5; ctx.strokeStyle = '#78847a'; ctx.stroke();
  ctx.lineWidth = 1; ctx.strokeStyle = '#d5f05b'; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
  const marker = (distance, color, radius) => { const p = mapPoint(trackCurve.getPointAt(distanceOnTrack(distance) / trackLength)); ctx.beginPath(); ctx.fillStyle = color; ctx.arc(p.x, p.y, radius, 0, Math.PI * 2); ctx.fill(); };
  bots.forEach((bot) => marker(bot.distance, '#c8d1c7', 2.5)); marker(playerDistance, '#d5f05b', 4);
}

function updateLeaderboard() {
  const standings = [{ name: 'YOU', distance: playerDistance, color: teams[0].color, player: true }, ...bots.map((b) => ({ name: b.team.name, distance: b.distance, color: b.team.color }))].sort((a, b) => b.distance - a.distance);
  const position = standings.findIndex((item) => item.player) + 1;
  const suffix = position === 1 ? 'ST' : position === 2 ? 'ND' : position === 3 ? 'RD' : 'TH';
  byId('position-value').innerHTML = `${position}<span>${suffix}</span>`;
  byId('leaderboard-rows').innerHTML = standings.map((item, i) => `<div class="leader-row ${item.player ? 'player' : ''}"><span class="leader-name"><b>${i + 1}</b><i class="team-dot" style="--team:#${item.color.toString(16).padStart(6, '0')}"></i>${item.name}</span><span>${item.player ? '—' : `${Math.max(0, Math.abs(item.distance - playerDistance) / 100).toFixed(2)}s`}</span></div>`).join('');
  return { position, standings };
}
function notify(text) {
  const toast = byId('race-toast'); toast.textContent = text; toast.classList.add('show'); toastTimer = 2.1;
}
function beginRace() {
  if (mode !== 'intro' && mode !== 'finished') return;
  mode = 'countdown'; countdownTimer = 3.6; raceTime = 0; playerDistance = 0; speed = 0; lateral = 0; lateralVelocity = 0;
  bots.forEach((bot, i) => { bot.distance = -(i + 1) * 17 - 7; });
  introPanel.classList.add('dismissed'); hud.classList.remove('hidden'); mobileControls.classList.remove('hidden');
  byId('finish-panel').classList.add('hidden');
  byId('session-label').textContent = 'FORMULA 1 · RACE';
  countdownEl.classList.remove('hidden'); notify('GET READY');
}
function endRace() {
  mode = 'finished'; mobileControls.classList.add('hidden');
  const { position } = updateLeaderboard();
  const suffix = position === 1 ? 'ST' : position === 2 ? 'ND' : position === 3 ? 'RD' : 'TH';
  byId('finish-title').textContent = position === 1 ? 'RACE WINNER' : 'RACE COMPLETE';
  byId('finish-copy').textContent = position === 1 ? 'A flawless drive. The top step is yours.' : 'Every lap makes you faster. Take another shot.';
  byId('finish-position').textContent = `${position}${suffix}`;
  const mins = Math.floor(raceTime / 60), secs = raceTime % 60;
  byId('finish-time').textContent = `${String(mins).padStart(2, '0')}:${secs.toFixed(1).padStart(4, '0')}`;
  byId('finish-panel').classList.remove('hidden');
}

let audioContext = null, engineOsc = null, engineGain = null, soundOn = false;
function setSound(enabled) {
  soundOn = enabled;
  if (enabled) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx && !audioContext) {
      audioContext = new AudioCtx(); engineOsc = audioContext.createOscillator(); engineGain = audioContext.createGain();
      engineOsc.type = 'sawtooth'; engineGain.gain.value = .0001; engineOsc.connect(engineGain); engineGain.connect(audioContext.destination); engineOsc.start();
    }
    audioContext?.resume();
  }
  byId('sound-toggle').querySelector('.sound-state').textContent = enabled ? 'ON' : 'OFF';
  byId('sound-toggle').classList.toggle('sound-on', enabled);
}
byId('sound-toggle').addEventListener('click', () => setSound(!soundOn));
byId('start-button').addEventListener('click', beginRace);
byId('restart-button').addEventListener('click', beginRace);
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  keys.add(key);
  if ((key === 'enter' || key === ' ') && mode === 'intro') beginRace();
  if (key === 'r' && mode === 'finished') beginRace();
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => { keys.clear(); Object.keys(controlState).forEach((key) => controlState[key] = false); });
for (const button of document.querySelectorAll('[data-control]')) {
  const control = button.dataset.control;
  const down = (event) => { event.preventDefault(); controlState[control] = true; button.setPointerCapture?.(event.pointerId); };
  const up = (event) => { event.preventDefault(); controlState[control] = false; };
  button.addEventListener('pointerdown', down); button.addEventListener('pointerup', up);
  button.addEventListener('pointercancel', up); button.addEventListener('lostpointercapture', up);
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - (lastTime || now)) / 1000, .05); lastTime = now;
  if (mode === 'intro') {
    const idleDistance = now * .00008;
    updateCarPose(player, idleDistance, 0);
    bots.forEach((bot) => updateCarPose(bot, bot.distance, bot.lateral));
    setCamera(dt, true);
  }
  if (mode === 'countdown') {
    countdownTimer -= dt;
    const shown = Math.ceil(countdownTimer);
    countdownEl.textContent = shown > 0 ? String(shown) : 'GO!';
    if (shown <= 0) {
      mode = 'racing'; countdownTimer = .7;
      notify('LIGHTS OUT AND AWAY WE GO');
    }
  }
  if (mode === 'racing') {
    raceTime += dt;
    if (countdownTimer > 0) { countdownTimer -= dt; if (countdownTimer <= 0) countdownEl.classList.add('hidden'); }
    const throttle = keys.has('w') || keys.has('arrowup') || controlState.throttle;
    const braking = keys.has('s') || keys.has('arrowdown') || controlState.brake;
    const left = keys.has('a') || keys.has('arrowleft') || controlState.left;
    const right = keys.has('d') || keys.has('arrowright') || controlState.right;
    const boosting = keys.has(' ') || controlState.boost;
    if (throttle) speed += 28 * dt;
    else speed -= 9 * dt;
    if (braking) speed -= 43 * dt;
    if (boosting && speed > 8) speed += 13 * dt;
    speed = THREE.MathUtils.clamp(speed, 0, boosting ? 99 : 83);
    const steering = (right ? 1 : 0) - (left ? 1 : 0);
    const targetSideSpeed = steering * Math.min(6.2, 1.8 + speed * .055);
    lateralVelocity += (targetSideSpeed - lateralVelocity) * Math.min(1, dt * 4.5);
    lateral += lateralVelocity * dt;
    lateral = THREE.MathUtils.clamp(lateral, -5.5, 5.5);
    const onTrack = Math.abs(lateral) < roadHalf - .5;
    if (!onTrack) { speed = Math.max(0, speed - 15 * dt); lateralVelocity *= .8; }
    else if (Math.abs(lateral) > roadHalf - 2) speed = Math.max(0, speed - 4 * dt);
    playerDistance += speed * dt * .52;
    updateCarPose(player, playerDistance, lateral, steering * .6);
    bots.forEach((bot) => {
      bot.distance += bot.speed * (.52 + Math.sin(raceTime * .65 + bot.seed) * .018) * dt;
      bot.lateral += (Math.sin(raceTime * .42 + bot.seed) * 2.8 - bot.lateral) * dt * .22;
      updateCarPose(bot, bot.distance, bot.lateral);
      bot.wheelGroups.forEach((wheel) => wheel.rotation.x += bot.speed * dt * .12);
    });
    player.wheelGroups.forEach((wheel) => wheel.rotation.x += speed * dt * .12);
    if (playerDistance >= trackLength && Math.floor((playerDistance - speed * dt * .52) / trackLength) < Math.floor(playerDistance / trackLength)) notify(`LAP ${Math.min(3, Math.floor(playerDistance / trackLength) + 1)} COMPLETE`);
    if (playerDistance >= trackLength * 3) endRace();
    byId('lap-value').textContent = String(Math.min(3, Math.floor(playerDistance / trackLength) + 1)).padStart(2, '0');
    byId('speed-value').textContent = String(Math.round(speed * 3.6)).padStart(3, '0');
    byId('gear-value').textContent = speed < 1 ? 'N' : String(Math.min(8, Math.floor(speed / 14) + 1));
    byId('rpm-bar').style.width = `${Math.min(100, (speed % 14) / 14 * 100)}%`;
    if (soundOn && engineOsc) {
      engineOsc.frequency.setTargetAtTime(65 + speed * 6.2, audioContext.currentTime, .08);
      engineGain.gain.setTargetAtTime(.012 + speed / 7200, audioContext.currentTime, .08);
    }
    setCamera(dt);
  }
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) byId('race-toast').classList.remove('show'); }
  if (mode !== 'racing' && soundOn && engineOsc) engineGain.gain.setTargetAtTime(.0001, audioContext.currentTime, .1);
  drawMap();
  if (mode !== 'racing') updateCarPose(player, playerDistance, lateral);
  if (mode !== 'intro') updateLeaderboard();
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.setSize(innerWidth, innerHeight);
});
