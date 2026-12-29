// One small shadow map that follows the auto. Only moving things are drawn into it.
import * as THREE from 'three';
import { U } from './shaders.js';

export function sunShadow(renderer, scene, half = 14, size = 1024) {
  const rt = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) });
  rt.depthTexture.compareFunction = THREE.LessEqualCompare; rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.LinearFilter;
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, 14, 66); cam.layers.set(1);
  const old = [], clear = new THREE.Color();
  return {
    render(at) {
      const texel = half * 2 / size, s = U.uSun.value;
      cam.position.set(Math.round(at.x / texel / 8) * texel * 8, Math.round(at.y), Math.round(at.z / texel / 8) * texel * 8).addScaledVector(s, 40); cam.up.set(0, 1, 0);
      cam.lookAt(cam.position.x - s.x, cam.position.y - s.y, cam.position.z - s.z); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      old.length = 0;
      scene.traverseVisible((o) => { if (o.isMesh && o.userData.depth) { old.push(o, o.material); o.material = o.userData.depth; if (o.userData.near !== undefined) { const h = o.isInstancedMesh ? o : o.geometry, k = o.isInstancedMesh ? 'count' : 'instanceCount'; o.userData.all = h[k]; h[k] = o.userData.near; } } });
      U.uShadow.value = null; renderer.getClearColor(clear); const a = renderer.getClearAlpha(); renderer.setClearColor(0xffffff, 1);
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.setClearColor(clear, a);
      for (let i = 0; i < old.length; i += 2) { const o = old[i]; o.material = old[i + 1]; if (o.userData.near !== undefined) (o.isInstancedMesh ? o : o.geometry)[o.isInstancedMesh ? 'count' : 'instanceCount'] = o.userData.all; }
      U.uShadow.value = rt.depthTexture; U.uShadowOn.value = 1; U.uShadowM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    },
  };
}
