import * as THREE from 'three';

// A soft additive shell around one floor. It doubles as the hover hit target:
// at intensity 0 it draws nothing but is still raycastable.
export function makeGlowBand({ y0, y1, r }) {
  const h = y1 - y0;
  const geo = new THREE.CylinderGeometry(r, r, h, 48, 1, true);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uIntensity: { value: 0 }, uColor: { value: new THREE.Color('#ffd79a') } },
    vertexShader: /* glsl */`
      varying vec3 vN; varying vec3 vView; varying float vY;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vView = normalize(-mv.xyz); vY = uv.y;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uIntensity; uniform vec3 uColor;
      varying vec3 vN; varying vec3 vView; varying float vY;
      void main() {
        float rim = pow(1.0 - abs(dot(vN, vView)), 1.6);
        float edge = smoothstep(0.0, 0.18, vY) * smoothstep(1.0, 0.82, vY);
        float a = uIntensity * (0.08 + 0.32 * rim) * edge;
        gl_FragColor = vec4(uColor * a, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y0 + h / 2;
  mesh.renderOrder = 2;
  return mesh;
}
