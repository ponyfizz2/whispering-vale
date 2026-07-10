"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type Discovery = { id: string; name: string; note: string; position: [number, number] };

const DISCOVERIES: Discovery[] = [
  { id: "meadow", name: "Windflower Meadow", note: "The vale begins where the grasses lean toward a warm southern wind.", position: [15, 31] },
  { id: "elderwood", name: "The Elderwood", note: "Tall pines drink the daylight slowly; follow the bright moths through their hush.", position: [-43, 13] },
  { id: "bridge", name: "Stonewater Crossing", note: "A cedar bridge keeps watch where the river begins its patient journey.", position: [-1, 12] },
  { id: "lake", name: "Mirror Lake", note: "At twilight the lake remembers every cloud that has crossed the valley.", position: [45, -34] },
  { id: "overlook", name: "The Long View", note: "A wind-worn trail reaches this high quiet place above the blue country.", position: [38, -55] },
  { id: "ruins", name: "The Lantern Ruins", note: "Even broken pillars can hold a little of the old starlight.", position: [-54, -41] },
  { id: "grove", name: "Lumen Grove", note: "The roots below this tree hum softly after sunset. Leave with lighter footsteps.", position: [4, -64] },
];

const SIZE = 190;
const LAKE = new THREE.Vector2(45, -34);

function heightAt(x: number, z: number) {
  const hill = 1.7 * Math.sin(x * 0.11) * Math.cos(z * 0.09) + 1.15 * Math.sin((x + z) * 0.075);
  const mountain = 13 * Math.exp(-((x - 42) ** 2 + (z + 53) ** 2) / 730);
  const westRidge = 6 * Math.exp(-((x + 73) ** 2 + (z + 36) ** 2) / 620);
  const lakeBasin = 8 * Math.exp(-((x - 45) ** 2 + (z + 34) ** 2) / 410);
  const riverX = -6 + 9 * Math.sin(z * 0.038);
  const riverBasin = 2.2 * Math.exp(-((x - riverX) ** 2) / 30);
  return hill + mountain + westRidge - lakeBasin - riverBasin;
}

function makeRandom(seed = 19) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function zoneFor(x: number, z: number) {
  if (Math.hypot(x - 45, z + 34) < 25) return "Mirror Lake";
  if (x < -28 && z < -17) return "Lantern Ruins";
  if (x < -24 && z > -9) return "Elderwood";
  if (x > 20 && z < -40) return "High Trail";
  if (Math.abs(x - (-6 + 9 * Math.sin(z * .038))) < 12) return "River Vale";
  if (z > 18) return "Windflower Meadow";
  return "Whispering Vale";
}

function ribbon(points: Array<[number, number]>, width: number, color: number) {
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < points.length; i += 1) {
    const [x, z] = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const dx = next[0] - prev[0], dz = next[1] - prev[1];
    const length = Math.hypot(dx, dz) || 1;
    const nx = -dz / length * width / 2, nz = dx / length * width / 2;
    vertices.push(x + nx, heightAt(x + nx, z + nz) + .13, z + nz, x - nx, heightAt(x - nx, z - nz) + .13, z - nz);
    if (i < points.length - 1) indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }));
}

function createAudio() {
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let wind: AudioBufferSourceNode | null = null;
  let timer: number | null = null;
  const makeNoise = (seconds: number) => {
    const buffer = context!.createBuffer(1, context!.sampleRate * seconds, context!.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  };
  return {
    start() {
      if (context) { context.resume(); return; }
      context = new AudioContext(); master = context.createGain(); master.gain.value = .11; master.connect(context.destination);
      wind = context.createBufferSource(); wind.buffer = makeNoise(3); wind.loop = true;
      const filter = context.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 370;
      const windGain = context.createGain(); windGain.gain.value = .2;
      wind.connect(filter).connect(windGain).connect(master); wind.start();
      const water = context.createBufferSource(); water.buffer = makeNoise(2); water.loop = true;
      const waterFilter = context.createBiquadFilter(); waterFilter.type = "bandpass"; waterFilter.frequency.value = 880;
      const waterGain = context.createGain(); waterGain.gain.value = .06;
      water.connect(waterFilter).connect(waterGain).connect(master); water.start();
      const chord = [196, 246.94, 293.66];
      chord.forEach((frequency, index) => {
        const oscillator = context!.createOscillator(); const gain = context!.createGain();
        oscillator.type = "sine"; oscillator.frequency.value = frequency / (index === 1 ? 2 : 1);
        gain.gain.value = .022; oscillator.connect(gain).connect(master!); oscillator.start();
      });
      timer = window.setInterval(() => {
        if (!context || !master || Math.random() > .55) return;
        const bird = context.createOscillator(); const gain = context.createGain();
        bird.type = "sine"; bird.frequency.setValueAtTime(900 + Math.random() * 700, context.currentTime);
        bird.frequency.exponentialRampToValueAtTime(1350 + Math.random() * 800, context.currentTime + .12);
        gain.gain.setValueAtTime(.0001, context.currentTime); gain.gain.exponentialRampToValueAtTime(.075, context.currentTime + .025); gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + .2);
        bird.connect(gain).connect(master); bird.start(); bird.stop(context.currentTime + .22);
      }, 2700);
    },
    footstep() {
      if (!context || !master) return;
      const osc = context.createOscillator(), gain = context.createGain();
      osc.type = "triangle"; osc.frequency.value = 78; gain.gain.setValueAtTime(.025, context.currentTime); gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .07);
      osc.connect(gain).connect(master); osc.start(); osc.stop(context.currentTime + .08);
    },
    stop() { if (timer) window.clearInterval(timer); timer = null; wind?.stop(); wind = null; context?.close(); context = null; master = null; },
  };
}

export function WhisperingVale() {
  const mount = useRef<HTMLDivElement>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [audioOn, setAudioOn] = useState(false);
  const [location, setLocation] = useState("Windflower Meadow");
  const [nearby, setNearby] = useState<Discovery | null>(DISCOVERIES[0]);
  const [found, setFound] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>("Walk slowly. The vale is listening.");

  useEffect(() => {
    const container = mount.current;
    if (!container) return;
    const discovered = JSON.parse(localStorage.getItem("whispering-vale-journal") || "[]") as string[];
    setFound(discovered);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color("#6ba2b6"); scene.fog = new THREE.FogExp2("#8eb6bf", .011);
    const camera = new THREE.PerspectiveCamera(57, container.clientWidth / container.clientHeight, .1, 320);
    const clock = new THREE.Clock();
    const world = new THREE.Group(); scene.add(world);
    const hemi = new THREE.HemisphereLight("#b9d9e3", "#274b34", 2.1); scene.add(hemi);
    const sun = new THREE.DirectionalLight("#ffe0a2", 3.3); sun.position.set(-65, 92, 35); sun.castShadow = true; sun.shadow.mapSize.set(1536,1536); sun.shadow.camera.left = -100; sun.shadow.camera.right = 100; sun.shadow.camera.top = 100; sun.shadow.camera.bottom = -100; sun.shadow.bias = -.0002; scene.add(sun);

    // Terrain: vertex colour makes a painted, low-poly ground without texture assets.
    const terrainG = new THREE.PlaneGeometry(SIZE, SIZE, 112, 112); terrainG.rotateX(-Math.PI / 2);
    const pos = terrainG.getAttribute("position") as THREE.BufferAttribute; const colors: number[] = [];
    const meadow = new THREE.Color("#6d9e59"), high = new THREE.Color("#75936a"), dark = new THREE.Color("#315e43"), shore = new THREE.Color("#90a65a");
    for (let i=0;i<pos.count;i+=1) { const x=pos.getX(i),z=pos.getZ(i),h=heightAt(x,z); pos.setY(i,h); const c=meadow.clone(); if(x<-22&&z>-20)c.lerp(dark,.65); if(h>5)c.lerp(high,.7); if(Math.hypot(x-LAKE.x,z-LAKE.y)<24)c.lerp(shore,.6); c.offsetHSL(.014*Math.sin(i*7),0,.05*Math.sin(i*11)); colors.push(c.r,c.g,c.b); }
    terrainG.setAttribute("color",new THREE.Float32BufferAttribute(colors,3)); terrainG.computeVertexNormals();
    const terrain = new THREE.Mesh(terrainG,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,flatShading:true})); terrain.receiveShadow=true; world.add(terrain);

    const waterUniforms = { time: { value: 0 } };
    const waterMaterial = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:waterUniforms, vertexShader:`varying vec2 vUv; uniform float time; void main(){vUv=uv; vec3 p=position; p.y += sin(p.x*.32+time)*.12 + cos(p.z*.26+time*.8)*.10; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, fragmentShader:`varying vec2 vUv; uniform float time; void main(){float glint=pow(max(0.,sin((vUv.x+vUv.y+time*.035)*24.)),16.); gl_FragColor=vec4(vec3(.10,.46,.57)+glint*vec3(.52,.58,.37),.79);}` });
    const lake = new THREE.Mesh(new THREE.CircleGeometry(21,60),waterMaterial); lake.rotation.x=-Math.PI/2; lake.position.set(LAKE.x,.15,LAKE.y); world.add(lake);
    const riverVerts:number[]=[]; const riverIndices:number[]=[];
    for(let i=0;i<=70;i+=1){const z=-91+i*2.6, x=-6+9*Math.sin(z*.038), w=3.2+Math.sin(i*.34)*.35; for(const side of[-1,1])riverVerts.push(x+side*w,heightAt(x+side*w,z)+.24,z); if(i<70)riverIndices.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);}
    const riverG=new THREE.BufferGeometry();riverG.setAttribute("position",new THREE.Float32BufferAttribute(riverVerts,3));riverG.setIndex(riverIndices);riverG.computeVertexNormals();world.add(new THREE.Mesh(riverG,waterMaterial));
    world.add(ribbon([[22,40],[9,33],[-2,25],[-2,12],[10,2],[24,-19],[34,-42],[39,-55]],3.1,0xa78058));
    world.add(ribbon([[-2,25],[-23,25],[-41,16],[-51,-8],[-54,-39]],2.7,0x947551));
    world.add(ribbon([[24,-19],[37,-27],[45,-34]],2.4,0xb08c5e));

    const trunkG=new THREE.CylinderGeometry(.36,.54,1,6), canopyG=new THREE.ConeGeometry(2.5,5.2,7), canopy2G=new THREE.DodecahedronGeometry(2.5,0);
    const trunkM=new THREE.MeshStandardMaterial({color:0x5b3d25,roughness:1}), pineM=new THREE.MeshStandardMaterial({color:0x23583e,flatShading:true}), birchM=new THREE.MeshStandardMaterial({color:0x537c4b,flatShading:true}), rockM=new THREE.MeshStandardMaterial({color:0x607060,flatShading:true,roughness:1});
    const tree=(x:number,z:number,s:number,kind:"pine"|"birch"="pine")=>{const g=new THREE.Group(), y=heightAt(x,z);const t=new THREE.Mesh(trunkG,trunkM);t.position.y=y+s*1.55;t.scale.set(s,s*3.1,s);t.castShadow=true;g.add(t);if(kind==="pine"){for(let j=0;j<3;j+=1){const c=new THREE.Mesh(canopyG,pineM);c.position.y=y+s*(2.4+j*1.45);c.scale.set(s*(1-j*.17),s*(1-j*.17),s*(1-j*.17));c.castShadow=true;g.add(c);}}else{const c=new THREE.Mesh(canopy2G,birchM);c.position.y=y+s*5;c.scale.set(s*1.35,s*1.1,s*1.35);c.castShadow=true;g.add(c);}g.position.set(x,0,z);world.add(g);};
    const random=makeRandom();
    for(let i=0;i<108;i+=1){const x=-78+random()*56,z=-18+random()*99;if(Math.hypot(x+43,z-13)>11)tree(x,z,.65+random()*.65,"pine");}
    for(let i=0;i<30;i+=1){const x=-5+random()*88,z=8+random()*66;if(Math.hypot(x-15,z-31)>8)tree(x,z,.44+random()*.5,"birch");}
    for(let i=0;i<21;i+=1)tree(-11+random()*30,-72+random()*20,.6+random()*.7,"pine");
    const rockG=new THREE.DodecahedronGeometry(1,0); for(let i=0;i<90;i+=1){const x=-80+random()*160,z=-84+random()*164;if(Math.hypot(x-LAKE.x,z-LAKE.y)<19||x<-24&&z>2)continue;const r=new THREE.Mesh(rockG,rockM);r.position.set(x,heightAt(x,z)+.35,z);r.rotation.set(random(),random(),random());r.scale.setScalar(.28+random()*1.35);r.castShadow=true;world.add(r);}

    const grassPos:number[]=[]; const flowerPos:number[]=[]; for(let i=0;i<2300;i+=1){const x=-90+random()*180,z=-90+random()*180;if(Math.hypot(x-LAKE.x,z-LAKE.y)<19 || (x<-25&&z>-10&&random()>.11))continue;grassPos.push(x,heightAt(x,z)+.13,z);if(random()>.88)flowerPos.push(x,heightAt(x,z)+.18,z);}
    const grassG=new THREE.BufferGeometry();grassG.setAttribute("position",new THREE.Float32BufferAttribute(grassPos,3));world.add(new THREE.Points(grassG,new THREE.PointsMaterial({color:0x8fba61,size:.38,sizeAttenuation:true,transparent:true,opacity:.82})));
    const flowerG=new THREE.BufferGeometry();flowerG.setAttribute("position",new THREE.Float32BufferAttribute(flowerPos,3));world.add(new THREE.Points(flowerG,new THREE.PointsMaterial({color:0xf4bb8a,size:.7,sizeAttenuation:true,transparent:true,opacity:.88})));

    // Simple cedar bridge spans the river; planks are individual low-poly boards.
    const bridge=new THREE.Group();const bx=-6+9*Math.sin(12*.038);for(let i=0;i<8;i+=1){const plank=new THREE.Mesh(new THREE.BoxGeometry(1.7,.25,3.1),new THREE.MeshStandardMaterial({color:0x7e5334,roughness:1}));plank.position.set(bx-6.1+i*1.72,heightAt(bx,12)+1.15,12);plank.rotation.z=(i%2?-.03:.03);plank.castShadow=true;bridge.add(plank);}for(const side of[-1,1]){const rail=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,13.6,6),trunkM);rail.rotation.z=Math.PI/2;rail.position.set(bx, heightAt(bx,12)+2.25,12+side*1.32);bridge.add(rail);}world.add(bridge);
    const ruin=new THREE.Group();const stoneM=new THREE.MeshStandardMaterial({color:0x778173,flatShading:true,roughness:1});for(let i=0;i<7;i+=1){const angle=i/7*Math.PI*2;const column=new THREE.Mesh(new THREE.CylinderGeometry(.8,1,5+random()*2,7),stoneM);column.position.set(-54+Math.cos(angle)*7,heightAt(-54+Math.cos(angle)*7,-41+Math.sin(angle)*6)+(5+random()*2)/2,-41+Math.sin(angle)*6);column.rotation.z=(random()-.5)*.2;column.castShadow=true;ruin.add(column);}const altar=new THREE.Mesh(new THREE.CylinderGeometry(2.8,3.4,1.15,7),stoneM);altar.position.set(-54,heightAt(-54,-41)+.6,-41);ruin.add(altar);world.add(ruin);
    const crystalM=new THREE.MeshStandardMaterial({color:0x77ffc0,emissive:0x23735d,emissiveIntensity:2.8,flatShading:true});for(const [cx,cz] of [[-54,-41],[4,-64]] as Array<[number,number]>){for(let i=0;i<7;i+=1){const a=i/7*Math.PI*2, cr=new THREE.Mesh(new THREE.OctahedronGeometry(.5+random()*.5,0),crystalM);cr.position.set(cx+Math.cos(a)*2.8,heightAt(cx+Math.cos(a)*2.8,cz+Math.sin(a)*2.8)+.9,cz+Math.sin(a)*2.8);cr.scale.y=2.2;cr.rotation.y=random()*3;world.add(cr);}}
    const oldTree=new THREE.Group();const oldTrunk=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.8,10,7),new THREE.MeshStandardMaterial({color:0x4a3425,roughness:1}));oldTrunk.position.set(4,heightAt(4,-64)+5,-64);oldTrunk.castShadow=true;oldTree.add(oldTrunk);const crown=new THREE.Mesh(new THREE.DodecahedronGeometry(5.6,1),new THREE.MeshStandardMaterial({color:0x286348,flatShading:true}));crown.position.set(4,heightAt(4,-64)+11,-64);oldTree.add(crown);world.add(oldTree);

    const beacons: THREE.Mesh[]=[];const beaconM=new THREE.MeshStandardMaterial({color:0xffe1a3,emissive:0xe68d37,emissiveIntensity:1.4,transparent:true,opacity:.9}); DISCOVERIES.forEach((d)=>{const b=new THREE.Mesh(new THREE.OctahedronGeometry(.42,0),beaconM);b.position.set(d.position[0],heightAt(...d.position)+2.6,d.position[1]);b.castShadow=true;world.add(b);beacons.push(b);const ring=new THREE.Mesh(new THREE.TorusGeometry(.65,.045,5,20),beaconM);ring.position.copy(b.position);ring.rotation.x=Math.PI/2;world.add(ring);beacons.push(ring);});
    const cloudM=new THREE.MeshBasicMaterial({color:0xf7e6c1,transparent:true,opacity:.42,depthWrite:false});for(let i=0;i<12;i+=1){const c=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),cloudM);c.position.set(-110+random()*230,30+random()*15,-95+random()*190);c.scale.set(9+random()*9,1+random()*1.4,3+random()*4);world.add(c);}

    const deer: {group:THREE.Group,home:THREE.Vector2,phase:number}[]=[]; const deerM=new THREE.MeshStandardMaterial({color:0xc4935f,flatShading:true});for(const [x,z] of [[-11,48],[18,21],[-30,-6]] as Array<[number,number]>){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.55,1.6,3,6),deerM);body.rotation.z=Math.PI/2;body.position.y=1.45;g.add(body);const head=new THREE.Mesh(new THREE.DodecahedronGeometry(.48,0),deerM);head.position.set(1.25,2.1,0);g.add(head);for(const lx of[-.55,.55])for(const lz of[-.5,.5]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.075,.1,1.1,5),deerM);leg.position.set(lx,.55,lz);g.add(leg);}g.position.set(x,heightAt(x,z),z);world.add(g);deer.push({group:g,home:new THREE.Vector2(x,z),phase:random()*8});}
    const birds:THREE.Mesh[]=[];const birdG=new THREE.ConeGeometry(.35,1.7,3),birdM=new THREE.MeshBasicMaterial({color:0x273c42});for(let i=0;i<16;i+=1){const b=new THREE.Mesh(birdG,birdM);b.rotation.z=Math.PI/2;b.position.set(-70+random()*150,17+random()*15,-70+random()*140);world.add(b);birds.push(b);}
    const fish:THREE.Mesh[]=[];const fishG=new THREE.ConeGeometry(.22,.85,4),fishM=new THREE.MeshBasicMaterial({color:0xf3b75f});for(let i=0;i<9;i+=1){const f=new THREE.Mesh(fishG,fishM);f.rotation.z=Math.PI/2;world.add(f);fish.push(f);}
    const fireflyG=new THREE.BufferGeometry();const fireflyData:number[]=[];for(let i=0;i<180;i+=1){const a=random()*Math.PI*2,r=random()*13;const cx=i%2?-54:4,cz=i%2?-41:-64;fireflyData.push(cx+Math.cos(a)*r,heightAt(cx+Math.cos(a)*r,cz+Math.sin(a)*r)+1+random()*8,cz+Math.sin(a)*r);}fireflyG.setAttribute("position",new THREE.Float32BufferAttribute(fireflyData,3));const fireflies=new THREE.Points(fireflyG,new THREE.PointsMaterial({color:0xffefa3,size:.32,transparent:true,opacity:.84,depthWrite:false}));world.add(fireflies);

    // A thin waterfall gives the mountain route an audible-looking landmark from the meadow.
    const falls = new THREE.Group();
    const fallM = new THREE.MeshStandardMaterial({ color: 0x9eeaf0, emissive: 0x0b4554, emissiveIntensity: .35, transparent: true, opacity: .72, flatShading: true });
    for (let i = 0; i < 4; i += 1) {
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 8.5, 1, 3), fallM);
      sheet.position.set(28 + i * .72, heightAt(30, -41) + 5.1, -41 + Math.sin(i) * .2);
      sheet.rotation.y = Math.PI / 2; falls.add(sheet);
    }
    world.add(falls);

    const player=new THREE.Vector3(22,heightAt(22,40)+1.65,40);let yaw=0, pitch=.42, pointerDown=false, pointerX=0,pointerY=0, pausedInner=false, day=.22, elapsed=0,lastStep=0,lastLocation=0, audioEnabled=false;const keys=new Set<string>(); const audio=createAudio();
    const onKey=(event:KeyboardEvent,down:boolean)=>{const key=event.key.toLowerCase();if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","shift","e","q","escape"].includes(key))event.preventDefault();if(down&&(key==="e")){interact();return;}if(down&&key==="q"){setJournalOpen(v=>!v);return;}if(down&&key==="escape"){togglePause();return;}if(down)keys.add(key);else keys.delete(key);};
    const interact=()=>{const closest=DISCOVERIES.map(d=>({d,dist:Math.hypot(player.x-d.position[0],player.z-d.position[1])})).sort((a,b)=>a.dist-b.dist)[0];if(closest&&closest.dist<8){setFound(current=>{if(current.includes(closest.d.id)){setToast(`${closest.d.name} is already in your journal.`);return current;}const next=[...current,closest.d.id];localStorage.setItem("whispering-vale-journal",JSON.stringify(next));setToast(`Discovered — ${closest.d.name}`);return next;});}else setToast("Listen for the small golden lights near places of wonder.");};
    const togglePause=()=>{pausedInner=!pausedInner;setPaused(pausedInner);};
    const onDown=(e:PointerEvent)=>{pointerDown=true;pointerX=e.clientX;pointerY=e.clientY;};const onMove=(e:PointerEvent)=>{if(!pointerDown)return;yaw-=(e.clientX-pointerX)*.006;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-pointerY)*.003,.2,.82);pointerX=e.clientX;pointerY=e.clientY;}; const onUp=()=>{pointerDown=false;};
    const customInput=(e:Event)=>{const {key,down}=(e as CustomEvent<{key:string;down:boolean}>).detail; if(down)keys.add(key);else keys.delete(key);}; const customInteract=()=>interact(); const customPause=()=>togglePause();const customAudio=()=>{audioEnabled=!audioEnabled;if(audioEnabled)audio.start();else audio.stop();setAudioOn(audioEnabled);};
    const keyDown=(e:KeyboardEvent)=>onKey(e,true),keyUp=(e:KeyboardEvent)=>onKey(e,false);
    window.addEventListener("keydown",keyDown);window.addEventListener("keyup",keyUp);renderer.domElement.addEventListener("pointerdown",onDown);window.addEventListener("pointermove",onMove);window.addEventListener("pointerup",onUp);window.addEventListener("vale-input",customInput);window.addEventListener("vale-interact",customInteract);window.addEventListener("vale-pause",customPause);window.addEventListener("vale-audio",customAudio);
    const onResize=()=>{camera.aspect=container.clientWidth/container.clientHeight;camera.updateProjectionMatrix();renderer.setSize(container.clientWidth,container.clientHeight);};window.addEventListener("resize",onResize);
    const animate=()=>{const frame=requestAnimationFrame(animate);const delta=Math.min(clock.getDelta(),.05);elapsed+=delta;if(!pausedInner){day=(day+delta*.0024)%1;waterUniforms.time.value=elapsed;const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw),),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const move=new THREE.Vector3();if(keys.has("w")||keys.has("arrowup"))move.add(forward);if(keys.has("s")||keys.has("arrowdown"))move.sub(forward);if(keys.has("a")||keys.has("arrowleft"))move.sub(right);if(keys.has("d")||keys.has("arrowright"))move.add(right);if(move.lengthSq()>0){move.normalize();const speed=(keys.has("shift")?10.3:5.4)*delta;const candidate=player.clone().addScaledVector(move,speed);const r=Math.hypot(candidate.x,candidate.z);if(r<91){player.x=candidate.x;player.z=candidate.z;}if(elapsed-lastStep>(keys.has("shift")?.28:.46)){audio.footstep();lastStep=elapsed;}}player.y=THREE.MathUtils.damp(player.y,heightAt(player.x,player.z)+1.65,8,delta);const camDist=9.2;camera.position.set(player.x+Math.sin(yaw)*camDist,player.y+4.2+pitch*4,player.z+Math.cos(yaw)*camDist);camera.lookAt(player.x,player.y+1.1,player.z);const warmth=.4+.6*Math.max(0,Math.sin(day*Math.PI*2));sun.intensity=.38+3.0*warmth;hemi.intensity=.4+1.8*warmth;scene.fog!.color.setHSL(.55,.28,.15+.43*warmth);scene.background=scene.fog!.color;sun.color.setHSL(.11,.68,.48+.25*warmth);beacons.forEach((b,i)=>{b.rotation.y+=delta*(i%2?.5:1.2);b.position.y+=Math.sin(elapsed*1.9+i)*.002;});for(const d of deer){const a=elapsed*.18+d.phase;const x=d.home.x+Math.cos(a)*4,z=d.home.y+Math.sin(a*.76)*3;d.group.position.set(x,heightAt(x,z),z);d.group.rotation.y=-a+Math.PI/2;}birds.forEach((b,i)=>{const a=elapsed*.16+i;b.position.x=30*Math.sin(a*.67+i*2)+i*4;b.position.z=18*Math.cos(a*.9+i);b.position.y=17+Math.sin(a*2)*2+i*.34;b.rotation.y=-a;});fish.forEach((f,i)=>{const a=elapsed*.6+i*1.7;f.position.set(LAKE.x+Math.cos(a)*(5+i%3*3),.27,LakeZ(a,i));f.rotation.y=-a;});const fp=fireflyG.getAttribute("position") as THREE.BufferAttribute;for(let i=0;i<fp.count;i+=1)fp.setY(i,fp.getY(i)+Math.sin(elapsed*2+i)*.0015);fp.needsUpdate=true;fireflies.rotation.y+=delta*.01;if(elapsed-lastLocation>.6){lastLocation=elapsed;setLocation(zoneFor(player.x,player.z));const n=DISCOVERIES.map(d=>({d,dist:Math.hypot(player.x-d.position[0],player.z-d.position[1])})).sort((a,b)=>a.dist-b.dist)[0];setNearby(n.dist<9?n.d:null);}}renderer.render(scene,camera);return frame;};
    function LakeZ(a:number,i:number){return LAKE.y+Math.sin(a)*(5+i%3*3);}
    const frame=animate();
    return()=>{cancelAnimationFrame(frame);audio.stop();window.removeEventListener("resize",onResize);window.removeEventListener("keydown",keyDown);window.removeEventListener("keyup",keyUp);renderer.domElement.removeEventListener("pointerdown",onDown);window.removeEventListener("pointermove",onMove);window.removeEventListener("pointerup",onUp);window.removeEventListener("vale-input",customInput);window.removeEventListener("vale-interact",customInteract);window.removeEventListener("vale-pause",customPause);window.removeEventListener("vale-audio",customAudio);renderer.dispose();container.removeChild(renderer.domElement);};
  },[]);

  const input = (key:string,down:boolean) => window.dispatchEvent(new CustomEvent("vale-input",{detail:{key,down}}));
  return <main className="vale-game" aria-label="Whispering Vale exploration game"><div className="vale-canvas" ref={mount} aria-label="3D wilderness canvas" /><div className="veil"/><div className="grain"/>
    <section className="hud"><div className="brand"><small>a quiet place to wander</small><h1>Whispering Vale</h1></div><div className="location"><div className="compass">N · E · S · W</div><div className="location-name">{location}</div></div><div className="actions"><button className={`glass-button ${audioOn?"active":""}`} onClick={()=>window.dispatchEvent(new Event("vale-audio"))}>{audioOn?"Sound on":"Enable sound"}</button><button className="glass-button" onClick={()=>setJournalOpen(v=>!v)}>Journal {found.length}/7</button><button className="glass-button" onClick={()=>window.dispatchEvent(new Event("vale-pause"))}>Pause</button></div>
      {toast&&<div className="toast" onAnimationEnd={()=>window.setTimeout(()=>setToast(null),2600)}>{toast}</div>}
      {!paused&&!journalOpen&&<div className="hint">{nearby?<div className="prompt"><kbd>E</kbd><span>Discover <em>{nearby.name}</em></span></div>:<div className="prompt">Follow the trails, or take the long way.</div>}<div className="controls">WASD / Arrow keys to walk · drag to look · Shift to wander briskly · Q for journal</div></div>}
      {journalOpen&&<aside className="journal"><h2>Field Journal</h2><p>{found.length} of 7 places remembered</p>{found.length?DISCOVERIES.filter(d=>found.includes(d.id)).map(d=><article className="entry" key={d.id}><div className="entry-title">{d.name}</div><p>{d.note}</p></article>):<div className="empty">The pages are still blank. Walk toward the small lantern lights, then press E to remember what you find.</div>}</aside>}
      {paused&&<div className="pause"><div className="pause-card"><h2>The vale waits.</h2><p>Take your time. Nothing here will hurry you.</p><button className="glass-button active" onClick={()=>window.dispatchEvent(new Event("vale-pause"))}>Return to the trail</button></div></div>}
    </section>
    <div className="touch"><div className="touch-cluster">{[["↑","w","up"],["←","a","left"],["↓","s","down"],["→","d","right"]].map(([glyph,key,className])=><button key={key} className={`touch-btn ${className}`} onPointerDown={()=>input(key,true)} onPointerUp={()=>input(key,false)} onPointerLeave={()=>input(key,false)}>{glyph}</button>)}</div><button className="touch-btn interact" onClick={()=>window.dispatchEvent(new Event("vale-interact"))}>E</button></div>
  </main>;
}
