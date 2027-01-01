// components/background/desk/finish.ts
// Finishing passes: a glow around bright areas, a smooth blur for reading pages,
// vignette and grain. The glow and the blur share one chain of shrinking copies.
// That chain starts at half size, so where all of the picture is blurred, the scene is
// drawn at half size too: a quarter of the work for the same picture.

import * as THREE from "three";
import { finishFragment, growFragment, passVertex, shrinkFragment } from "./shaders";

const LEVELS = 5;

export interface Finish {
  /** Gets the shaders ready without holding up the page. */
  compile(): Promise<unknown>;
  resize(width: number, height: number): void;
  /** `clear` is where, from left to right, the blur ends (2 is nowhere). */
  render(scene: THREE.Scene, camera: THREE.Camera, blur: number, clear: number, seed: number): void;
  dispose(): void;
}

export function createFinish(renderer: THREE.WebGLRenderer): Finish {
  const options = { depthBuffer: false, type: THREE.UnsignedByteType, generateMipmaps: false };
  const full = new THREE.WebGLRenderTarget(4, 4, { ...options, depthBuffer: true });
  const half = new THREE.WebGLRenderTarget(4, 4, { ...options, depthBuffer: true });
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const down = Array.from({ length: LEVELS }, () => new THREE.WebGLRenderTarget(4, 4, options));
  const up = Array.from({ length: LEVELS - 1 }, () => new THREE.WebGLRenderTarget(4, 4, options));

  const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
    new THREE.ShaderMaterial({ vertexShader: passVertex, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const shrink = pass(shrinkFragment, { uMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 1 } });
  const grow = pass(growFragment, { uSmall: { value: null }, uMap: { value: null }, uTexel: { value: new THREE.Vector2() } });
  const finish = pass(finishFragment, { uMap: { value: null }, uSoft: { value: null }, uBlur: { value: 0 }, uClear: { value: 2 }, uSeed: { value: 0 } });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shrink);
  quad.frustumCulled = false;
  const stage = new THREE.Scene();
  stage.add(quad);
  const eye = new THREE.Camera();

  function run(material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(stage, eye);
  }

  return {
    async compile() {
      for (const material of [shrink, grow, finish]) {
        quad.material = material;
        await renderer.compileAsync(stage, eye);
      }
    },
    resize(width, height) {
      full.setSize(width, height);
      half.setSize(Math.max(2, Math.ceil(width / 2)), Math.max(2, Math.ceil(height / 2)));
      let w = width;
      let h = height;
      down.forEach((target, i) => {
        w = Math.max(2, Math.ceil(w / 2));
        h = Math.max(2, Math.ceil(h / 2));
        target.setSize(w, h);
        up[i]?.setSize(w, h);
      });
    },
    render(scene, camera, blur, clear, seed) {
      const first = blur > 0.997 && clear > 1.05 ? half : full;
      renderer.setRenderTarget(first);
      renderer.render(scene, camera);
      // Nobody needs the depth after this. Saying so saves chips that draw in tiles from storing it.
      gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
      let source = first;
      down.forEach((target, i) => {
        shrink.uniforms.uMap.value = source.texture;
        // The first step reaches equally far at either size
        const from = i === 0 ? full : source;
        shrink.uniforms.uTexel.value.set(1 / from.width, 1 / from.height);
        shrink.uniforms.uFirst.value = i === 0 ? 1 : 0;
        run(shrink, target);
        source = target;
      });
      for (let i = LEVELS - 2; i >= 0; i--) {
        grow.uniforms.uSmall.value = source.texture;
        grow.uniforms.uMap.value = down[i].texture;
        grow.uniforms.uTexel.value.set(1 / source.width, 1 / source.height);
        run(grow, up[i]);
        source = up[i];
      }
      finish.uniforms.uMap.value = first.texture;
      finish.uniforms.uSoft.value = source.texture;
      finish.uniforms.uBlur.value = blur;
      finish.uniforms.uClear.value = clear;
      finish.uniforms.uSeed.value = seed;
      run(finish, null);
    },
    dispose() {
      [full, half, ...down, ...up].forEach((target) => target.dispose());
      [shrink, grow, finish].forEach((material) => material.dispose());
      quad.geometry.dispose();
    },
  };
}
