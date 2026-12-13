import * as THREE from 'three';

function contactShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const shade = ctx.createRadialGradient(128,128,0,128,128,128);
  shade.addColorStop(0, '#160d02ff');
  shade.addColorStop(.69, '#160d02ed');
  shade.addColorStop(.76, '#160d0280');
  shade.addColorStop(1, '#160d0200');
  ctx.fillStyle = shade;
  ctx.fillRect(0,0,256,256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 2.42),
    new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(canvas), transparent:true, depthWrite:false}));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -.003;
  return shadow;
}


export function addWoodDisc(parent, radius, height) {
  // Grain runs around the circumference with no seam at the back.
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 128;
  const ctx = c.getContext('2d');
  const light = ctx.createLinearGradient(0,0,0,128);
  for (const [at,col] of [[0,'#ffc88c'],[.12,'#c78149'],[.66,'#9b552d'],[1,'#61311a']]) light.addColorStop(at,col);
  ctx.fillStyle=light;
  ctx.fillRect(0,0,2048,128);
  for(let j=-55;j<185;j++) {
    ctx.strokeStyle=j%3 ? '#541c0844' : '#ffcf8844';
    ctx.beginPath();
    for(let i=0;i<=2048;i+=4) {
      const a=i*Math.PI/1024;
      ctx.lineTo(i,j+22*Math.sin(4*a+j*.018)+9*Math.sin(11*a+j*.023)+2*Math.sin(27*a+j));
    }
    ctx.stroke();
  }
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  const profile=[[radius-.025,0],[radius-.004,0],[radius,.004],[radius,height-.004],
    [radius-.002,height-.001],[radius-.006,height],[radius-.028,height],[radius-.028,0]];
  const rim = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),160),
    new THREE.MeshStandardMaterial({map,roughness:.54}));
  const uv=rim.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setY(i,profile[i%profile.length][1]/height);
  parent.add(rim);
  const shadow=contactShadow();
  shadow.scale.setScalar(radius/.86);
  parent.add(shadow);
}
