// A turntable for checking models. Not part of the site.
import * as THREE from 'three';
import { U, initDetail, SKY_V, SKY_F, COMMON } from '../src/shaders.js';
import { parts, tex } from '../src/load.js';
import { buildAuto } from '../src/auto.js';
import { sunShadow } from '../src/shadow.js';
const c = document.querySelector('canvas'), r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.LinearSRGBColorSpace;
initDetail(); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .05, 400);
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({ uniforms: U, vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false })));
scene.children[0].frustumCulled = false;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.); }', fragmentShader: `${COMMON} varying vec3 vP; void main(){ float w = awake(vP.xz); vec4 d = texture2D(uDetail, vP.xz * .9); vec3 a = vec3(.115,.112,.115) * (.7 + .6 * d.r) * (.85 + .3 * d.g); float s = shade(vP, .001); vec3 l = SUN1 * uSun.y * s * .34 * w + mix(vec3(.2,.25,.4), vec3(.52,.6,.78), w); gl_FragColor = vec4(tone(air(a * l, vP, w)), 1.); }` })); scene.add(floor);
const p = await parts(new URL('../assets/auto.glb', import.meta.url).href), ao = await tex(new URL('../assets/auto_ao.webp', import.meta.url).href);
const auto = buildAuto(p, ao); scene.add(auto.root); const sh = sunShadow(r, scene, 6);
window.shot = (o) => { U.uWakeR.value = o.wake ?? 400; r.setPixelRatio(o.dpr || 1); r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = o.fov || 24; cam.position.set(...o.eye); cam.lookAt(...o.at); cam.updateProjectionMatrix(); auto.pose(o.steer || 0, [0, 0, 0], [0, 0, 0]); scene.updateMatrixWorld(true); sh.render(new THREE.Vector3(0, 0, 0)); r.render(scene, cam); return r.info.render; };
window.ready = 1;
