import * as THREE from 'three';
import { createWorld, tween, wait } from './world.js';
import { FLOORS, floorTitle } from './floors.js';
import { makeGlowBand } from './glow.js';
import { buildTower } from './tower.js';
import {tr,onLanguage,switchLanguage} from './language.js';
import { createManual } from './manual.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const { renderer, scene, camera, updateLight, setTime, loadGarden } = createWorld(canvas);

const manual = createManual($('manual'), $('manual-toggle'));
let selectedFloor=null;
$('profile').onclick=manual.profile;
$('language').onclick=switchLanguage;
function roomText(){
  if(!selectedFloor)return;
  $('room-title').textContent=floorTitle(selectedFloor);
  $('room-note').textContent=tr('Could not load the '+selectedFloor.name+'. Return to the tower to try again.', '房间加载失败，请回到小塔重试。');
}
onLanguage(()=>{
  $('language').textContent=tr('中文','English');
  $('language').lang=tr('zh-CN','en');
  $('profile').textContent=tr('Yuwei Yang','杨雨薇');
  $('profile').setAttribute('aria-label',tr('About Yuwei Yang','关于杨雨薇'));
  $('profile').title=tr('About me and my research','关于我和我的研究');
  document.querySelector('#corner .name').textContent=document.title;
  $('room-back').textContent=tr('Back to tower','回到小塔');
  $('room-reset').textContent=tr('Front','回正');
  $('load-label').textContent=tr('Building the tower…','正在搭建小塔…');
  $('floor-nav').setAttribute('aria-label',tr('Floors','楼层'));
  document.querySelectorAll('#floor-nav button').forEach((btn,i)=>{
    btn.textContent=tr(['Parlor','Study','Workshop','Observatory'][i],['会客厅','书房','工作室','观星台'][i]);
  });
  roomText();
});

// ---------- sky + time of day ----------
function setSky(time) {
  document.querySelectorAll('.sky-layer').forEach((el) => el.classList.toggle('on', el.dataset.time === time));
  document.body.dataset.time = time;
  setTime(time);
}
setSky('evening');

// ---------- camera ----------
const HOME = { pos: new THREE.Vector3(2.1, 1.55, 4.9), target: new THREE.Vector3(0, 0.942, 0) };
const camTarget = HOME.target.clone();
camera.position.copy(HOME.pos); camera.lookAt(camTarget);
function flyTo(pos, target, ms) {
  const p0 = camera.position.clone(), t0 = camTarget.clone();
  return tween(ms, (k) => { camera.position.lerpVectors(p0, pos, k); camTarget.lerpVectors(t0, target, k); });
}

// ---------- tower ----------
const spin = new THREE.Group(); scene.add(spin);
const bands = FLOORS.map((f) => { const m = makeGlowBand(f); m.userData.floor = f; spin.add(m); return m; });
let tower;
spin.rotation.y = Math.atan2(HOME.pos.x, HOME.pos.z);
const fronts = {
  1: new THREE.Vector3(0,.258,.458),
  2: new THREE.Vector3(0,.838,.394),
  3: new THREE.Vector3(0,1.122,.4),
  4: new THREE.Vector3(0,1.856,0),
};

loadGarden((p) => { $('loading-pct').textContent = Math.round(p * 100) + '%'; })
  .then(buildTower).then(model => {
  tower=model;
  spin.add(model.root);
  doorHint.position.copy(fronts[1]).add(new THREE.Vector3(0, -0.02, 0.06));
  $('loading').classList.add('done');
}).catch((e) => { $('loading-pct').hidden=true;onLanguage(()=>$('load-label').textContent=tr('Could not load the tower. Please refresh.','小塔加载失败，请刷新页面。')); console.error(e); });

// Soft pulsing light at the door: "start here".
const doorHint = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,236,190,1)'); grd.addColorStop(1, 'rgba(255,220,160,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.setScalar(0.14); spin.add(s); return s;
})();

// ---------- rotation: auto spin, drag with inertia, pause on hover ----------
const AUTO = 0.105;                       // rad/s
let state = 'home', velocity = AUTO, dragging = false, lastX = 0, lastMove = 0, resumeAt = 0, hovered = null;
const pointer = new THREE.Vector2(), raycaster = new THREE.Raycaster();

canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'home') return;
  dragging = true; lastX = e.clientX; lastMove = performance.now(); velocity = 0;
  canvas.setPointerCapture(e.pointerId); canvas.classList.add('dragging');
  canvas.dataset.downX = e.clientX; canvas.dataset.downY = e.clientY;
});
function locatePointer(e) {
  const r = canvas.getBoundingClientRect();
  pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  pointer.screen = [e.clientX - r.left, e.clientY - r.top];
}

canvas.addEventListener('pointermove', (e) => {
  locatePointer(e);
  if (!dragging) return;
  const now = performance.now(), dx = e.clientX - lastX, dt = Math.max(1, now - lastMove) / 1000;
  spin.rotation.y += dx * 0.008;
  velocity = THREE.MathUtils.lerp(velocity, (dx * 0.008) / dt, 0.5);
  lastX = e.clientX; lastMove = now;
});
canvas.addEventListener('pointerup', (e) => {
  if (!dragging) return;
  dragging = false; canvas.classList.remove('dragging'); resumeAt = performance.now() + 3000;
  const moved = Math.hypot(e.clientX - canvas.dataset.downX, e.clientY - canvas.dataset.downY);
  // Hover is cleared during a press. Touch input may have no prior hover at all.
  if (moved < 6) {
    locatePointer(e);
    const hit = floorAtPointer();
    if (hit) enterFloor(hit.userData.floor.id);
  }
});
canvas.addEventListener('pointercancel', () => {
  dragging = false;
  canvas.classList.remove('dragging');
});
canvas.addEventListener('pointerleave', () => { pointer.screen = null; });
document.querySelectorAll('#floor-nav button').forEach((b) => b.addEventListener('click', () => enterFloor(Number(b.dataset.floor))));
$('room-back').addEventListener('click', () => backHome());

function floorAtPointer() {
  raycaster.setFromCamera(pointer, camera);
  return raycaster.intersectObjects(bands, false)[0]?.object ?? null;
}

function updateHover() {
  let hit = null;
  if (state === 'home' && pointer.screen && !dragging) {
    hit = floorAtPointer();
  }
  hovered = hit;
  canvas.classList.toggle('hover', !!hit);
  const label = $('hover-label');
  if (hit) {
    const f = hit.userData.floor;
    label.textContent = floorTitle(f);
    label.style.left = `${pointer.screen[0]}px`; label.style.top = `${pointer.screen[1]}px`;
    label.hidden = false;
  } else label.hidden = true;
}
// ---------- transitions (camera path + object animation; light eases during the flight) ----------
let activeBand = null, interiors, currentRoom, doorwayRoom;
const loading=new Map();
function loadRoom(id) {
  interiors??=import('./parlor.js')
    .then(({createInteriors})=>createInteriors(renderer,scene.environment,tower.root.getObjectByName('rose')))
    .catch(error=>{interiors=null;throw error;});
  if(!loading.has(id))loading.set(id,interiors.then(rooms=>rooms.prepare(id)).finally(()=>loading.delete(id)));
  return loading.get(id);
}
const fade = (on) => $('fade').classList.toggle('on', on);
const homeFraming = () => {
  const s = Math.max(0.835, 0.57 / camera.aspect);           // back off on narrow screens
  return HOME.target.clone().add(HOME.pos.clone().sub(HOME.target).multiplyScalar(s));
};

async function faceFront(ms) {
  velocity = 0;
  const r0 = spin.rotation.y, r1 = Math.round(r0 / (Math.PI * 2)) * Math.PI * 2;
  await tween(ms, (k) => { spin.rotation.y = r0 + (r1 - r0) * k; });
}

async function walkIn(preparing) {
  activeBand=null;
  const approach=new THREE.CatmullRomCurve3([
    camera.position.clone(), new THREE.Vector3(.87,.76,3.08),
    new THREE.Vector3(.13,.365,1.88),new THREE.Vector3(0,.241,1.14)
  ]);
  const aim=camTarget.clone();
  setSky('morning');
  await tween(1750,k=>{
    camera.position.copy(approach.getPoint(k));
    camTarget.lerpVectors(aim,new THREE.Vector3(0,.241,.458),THREE.MathUtils.smoothstep(k,0,.92));
  });
  // Keep the door shut if the actual furniture is still being decoded.
  const room=await preparing;
  if(!room)return null;
  room.arrange();
  doorwayRoom={room,id:1};
  const path=new THREE.CatmullRomCurve3([
    [0,.241,1.14],[0,.237,.895],[.004,.252,.705],[.014,.283,.555],
    [.019,.303,.431],[.026,.303,.366],[.035,.303,.326]
  ].map(p=>new THREE.Vector3(...p)));
  const {near,fov}=camera;
  camera.near=.005;
  const backing=tower.openings[1].material;
  await tween(3400,t=>{
    const u=THREE.MathUtils.smoothstep(t,0,1);
    camera.position.copy(path.getPoint(u));
    camTarget.set(camera.position.x,camera.position.y,0);
    camera.fov=THREE.MathUtils.lerp(fov,Math.min(45,THREE.MathUtils.radToDeg(2*Math.atan(.54/camera.aspect))),
      THREE.MathUtils.smoothstep(u,0,.48));
    camera.updateProjectionMatrix();
    tower.openFloor(1,THREE.MathUtils.smoothstep(t,.055,.5));
  },t=>t);
  doorwayRoom=null;
  tower.openFloor(1,0);
  tower.openings[1].material=backing;
  camera.near=near;camera.fov=fov;camera.updateProjectionMatrix();
  return room;
}

// Rise along the current sightline, then pass through the open skylight.
async function enterObservatory(preparing){
  velocity=0;activeBand=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const {lerp,smoothstep}=THREE.MathUtils;
  const from=camTarget.clone(),offset=camera.position.clone().sub(from);
  const yaw=Math.atan2(offset.x,offset.z),pitch=Math.asin(offset.y/offset.length());
  const radius=offset.length(),stop=Math.max(.98,.59/camera.aspect);
  const approach=(r,a)=>{
    offset.setFromSphericalCoords(1,Math.PI/2-a,yaw);
    camera.position.copy(camTarget).addScaledVector(offset,r);
  };
  if(!reduced)await tween(3350,t=>{
    camTarget.lerpVectors(from,fronts[4],smoothstep(t,0,.94));
    approach(radius*(stop/radius)**t,lerp(pitch,.83,t));
  },t=>smoothstep(t,0,1));
  const room=await preparing;
  if(!room)return null;
  room.arrange();
  if(reduced){setSky('night');return room;}
  const opening=tower.openings[4],backing=opening.material;
  const {near,fov}=camera;
  camera.near=.003;
  doorwayRoom={room,id:4,settle:0};
  await tween(6300,t=>{
    tower.openFloor(4,smoothstep(t,0,.24));
    const u=smoothstep(t,.07,.51);
    const r=stop*(1-u)/(1+2*u);
    const a=lerp(.83,1.16,smoothstep(t,0,.43));
    camTarget.copy(fronts[4]);
    approach(r,a);
    camTarget.copy(camera.position).sub(offset);
    camera.fov=lerp(fov,48,u);
    camera.updateProjectionMatrix();
    doorwayRoom.settle=smoothstep(t,.51,1);
  },t=>t);
  doorwayRoom=null;
  opening.material=backing;
  tower.openFloor(4,0);
  camera.near=near;camera.fov=fov;camera.updateProjectionMatrix();
  setSky('night');
  return room;
}

async function revealFloor(f,preparing){
  const {id}=f,front=fronts[id];
  const {lerp,smoothstep,radToDeg}=THREE.MathUtils;
  const distance=id===2 ? .64 : .72;
  const pos=front.clone().add(new THREE.Vector3(0,0,distance));
  const aim=front.clone();
  const path=new THREE.CatmullRomCurve3([
    camera.position.clone(),new THREE.Vector3(.95,front.y+.42,3),
    new THREE.Vector3(.14,front.y+.08,1.81),pos
  ]);
  const from=camTarget.clone();
  activeBand=null;
  setSky(f.time);
  const opening=tower.openings[id],backing=opening.material;
  // The study is already open. Use the live room throughout the approach.
  let room;
  if(id===2){
    room=await preparing;
    if(!room)return null;
    room.arrange();
    doorwayRoom={room,id,settle:0};
  }
  await tween(1850,k=>{
    camera.position.copy(path.getPoint(k));
    camTarget.lerpVectors(from,aim,smoothstep(k,0,.85));
  });
  if(!room){
    room=await preparing;
    if(!room)return null;
    room.arrange();
    doorwayRoom={room,id,settle:0};
  }
  const {near,fov}=camera;
  camera.near=.005;
  const entryFov=Math.min(id===3?54:48,radToDeg(2*Math.atan(1.05/camera.aspect)));
  const arrival=.69;
  await tween(3650,t=>{
    const travel=smoothstep(t,id===3 ? .16 : 0,arrival);
    if(id===3)tower.openFloor(3,smoothstep(t,.035,.35));
    camera.position.set(0,front.y,front.z+lerp(distance,id===3 ? .018 : 0,travel));
    camTarget.set(0,front.y,0);
    camera.fov=lerp(fov,entryFov,travel);
    camera.updateProjectionMatrix();
    doorwayRoom.settle=smoothstep(t,arrival,1);
  },t=>t);
  if(id===2){
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?1:4600;
    await tween(duration,t=>{doorwayRoom.settle=1+t;},t=>smoothstep(t,0,1));
  }
  doorwayRoom=null;
  opening.material=backing;
  tower.openFloor(id,0);
  camera.near=near;camera.fov=fov;camera.updateProjectionMatrix();
  return room;
}

async function enterFloor(id) {
  if (state !== 'home' || !tower) return;
  const f = FLOORS.find((x) => x.id === id);
  state = 'flying'; hovered = null; $('hover-label').hidden = true;
  const preparing = loadRoom(id).catch(error => { console.error(error); return null; });
  activeBand = bands[id - 1]; manual.show(id);
  if(id===4)currentRoom=await enterObservatory(preparing);
  else{
    await faceFront(900);
    currentRoom=id===1?await walkIn(preparing):await revealFloor(f,preparing);
  }
  document.body.classList.toggle('parlor', !!currentRoom);
  if (currentRoom) currentRoom.enter();
  selectedFloor=f;roomText();
  $('room').hidden = false; canvas.style.opacity = currentRoom ? 1 : 0;
  document.body.classList.add('in-room');
  fade(false); state = 'room';
}

async function backHome() {
  if (state !== 'room') return;
  state = 'flying'; fade(true); await wait(500);
  if (currentRoom) {
    tower.setFlower(currentRoom.flowerOpen);
    currentRoom.leave(); currentRoom = null;
    document.body.classList.remove('parlor');
  }
  $('room').hidden = true; canvas.style.opacity = 1; document.body.classList.remove('in-room');
  activeBand = null; setSky('evening'); updateLight(4); manual.show('home');
  camera.position.copy(homeFraming().add(new THREE.Vector3(0, 0.3, 0.8))); camTarget.copy(HOME.target);
  fade(false);
  await flyTo(homeFraming(), HOME.target, 1200);
  resumeAt = performance.now() + 1500; state = 'home';
}

// ---------- render loop ----------
const timer = new THREE.Timer();
renderer.setAnimationLoop((t) => {
  timer.update(t);
  const dt = Math.min(timer.getDelta(), 0.05), now = performance.now();
  if (currentRoom) { currentRoom.frame(Math.min(timer.getDelta(),.22), now/1000); return; }
  if (state === 'room') return;
  if (state === 'home') {
    updateHover();
    if (!dragging && tower) {
      if (hovered) velocity *= Math.exp(-dt * 6);                                  // stop to read the label
      else if (now > resumeAt) velocity += (AUTO - velocity) * (1 - Math.exp(-dt * 1.2));
      else velocity *= Math.exp(-dt * 1.8);                                         // drag inertia
      spin.rotation.y += velocity * dt;
    }
  }
  for (const b of bands) {
    const want = (b === hovered || b === activeBand) ? 1 : 0, u = b.material.uniforms.uIntensity;
    u.value += (want - u.value) * (1 - Math.exp(-dt * 8));
  }
  doorHint.material.opacity = state === 'home' ? 0.22 + 0.18 * Math.sin(now / 600) : 0;
  camera.lookAt(camTarget);
  updateLight(dt);
  if(doorwayRoom){
    const {room,id}=doorwayRoom;
    const exterior=id===4?camera.position.y>1.878:camera.position.z>[0,.426,.432,.454][id];
    room.renderEntry(camera,exterior?tower.openings[id]:null,now/1000,doorwayRoom.settle);
    if(!exterior)return;
  }
  renderer.render(scene, camera);
});

// ---------- resize ----------
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  if (state === 'home') camera.position.copy(homeFraming());
}
new ResizeObserver(resize).observe(canvas);
resize();
