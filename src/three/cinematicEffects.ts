import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

/**
 * NVIDIA FXAA 3.11 edge-smoothing shader hardened for WebGL 2 / ANGLE / HLSL:
 * - Uses textureLod(..., 0.0) so no implicit screen-space derivatives (dFdx/dFdy)
 *   are evaluated inside non-uniform branches or edge-search loops (eliminates X3595).
 * - Uses constant loop bounds + single-exit control flow with zero-initialized
 *   structs and locals so ANGLE's HLSL backend never emits uninitialized return
 *   temporaries such as f_ApplyFXAA (eliminates X4000).
 */
const SafeFXAAShader = {
  name: 'SafeFXAAShader',
  uniforms: {
    tDiffuse: { value: null },
    resolution: { value: new THREE.Vector2(1 / 1024, 1 / 512) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 resolution;
    varying vec2 vUv;

    #define EDGE_STEP_COUNT 6
    #define EDGE_GUESS 8.0
    const float edgeSteps[EDGE_STEP_COUNT] = float[EDGE_STEP_COUNT](1.0, 1.5, 2.0, 2.0, 2.0, 4.0);

    const float _ContrastThreshold = 0.0312;
    const float _RelativeThreshold = 0.063;
    const float _SubpixelBlending = 1.0;

    vec4 SampleColor(sampler2D tex2D, vec2 uv) {
      return textureLod(tex2D, uv, 0.0);
    }

    float LumaFromColor(vec3 rgb) {
      return dot(rgb, vec3(0.3, 0.59, 0.11));
    }

    float SampleLuminance(sampler2D tex2D, vec2 uv) {
      return LumaFromColor(SampleColor(tex2D, uv).rgb);
    }

    float SampleLuminanceOffset(sampler2D tex2D, vec2 texSize, vec2 uv, float uOffset, float vOffset) {
      return SampleLuminance(tex2D, uv + texSize * vec2(uOffset, vOffset));
    }

    struct LuminanceData {
      float m;
      float n;
      float e;
      float s;
      float w;
      float ne;
      float nw;
      float se;
      float sw;
      float highest;
      float lowest;
      float contrast;
    };

    LuminanceData SampleLuminanceNeighborhood(sampler2D tex2D, vec2 texSize, vec2 uv, float centerLuma) {
      LuminanceData l = LuminanceData(
        centerLuma,
        0.0, 0.0, 0.0, 0.0,
        0.0, 0.0, 0.0, 0.0,
        0.0, 0.0, 0.0
      );
      l.n  = SampleLuminanceOffset(tex2D, texSize, uv,  0.0,  1.0);
      l.e  = SampleLuminanceOffset(tex2D, texSize, uv,  1.0,  0.0);
      l.s  = SampleLuminanceOffset(tex2D, texSize, uv,  0.0, -1.0);
      l.w  = SampleLuminanceOffset(tex2D, texSize, uv, -1.0,  0.0);

      l.ne = SampleLuminanceOffset(tex2D, texSize, uv,  1.0,  1.0);
      l.nw = SampleLuminanceOffset(tex2D, texSize, uv, -1.0,  1.0);
      l.se = SampleLuminanceOffset(tex2D, texSize, uv,  1.0, -1.0);
      l.sw = SampleLuminanceOffset(tex2D, texSize, uv, -1.0, -1.0);

      l.highest = max(max(max(max(l.n, l.e), l.s), l.w), l.m);
      l.lowest  = min(min(min(min(l.n, l.e), l.s), l.w), l.m);
      l.contrast = l.highest - l.lowest;
      return l;
    }

    bool ShouldSkipPixel(LuminanceData l) {
      float threshold = max(_ContrastThreshold, _RelativeThreshold * l.highest);
      return l.contrast < threshold;
    }

    float DeterminePixelBlendFactor(LuminanceData l) {
      float f = 2.0 * (l.n + l.e + l.s + l.w);
      f += l.ne + l.nw + l.se + l.sw;
      f *= (1.0 / 12.0);
      f = abs(f - l.m);
      f = clamp(f / max(l.contrast, 1e-5), 0.0, 1.0);

      float blendFactor = smoothstep(0.0, 1.0, f);
      return blendFactor * blendFactor * _SubpixelBlending;
    }

    struct EdgeData {
      bool isHorizontal;
      float pixelStep;
      float oppositeLuminance;
      float gradient;
    };

    EdgeData DetermineEdge(vec2 texSize, LuminanceData l) {
      EdgeData e = EdgeData(false, 0.0, 0.0, 0.0);
      float horizontal =
        abs(l.n + l.s - 2.0 * l.m) * 2.0 +
        abs(l.ne + l.se - 2.0 * l.e) +
        abs(l.nw + l.sw - 2.0 * l.w);
      float vertical =
        abs(l.e + l.w - 2.0 * l.m) * 2.0 +
        abs(l.ne + l.nw - 2.0 * l.n) +
        abs(l.se + l.sw - 2.0 * l.s);
      e.isHorizontal = horizontal >= vertical;

      float pLuminance = e.isHorizontal ? l.n : l.e;
      float nLuminance = e.isHorizontal ? l.s : l.w;
      float pGradient = abs(pLuminance - l.m);
      float nGradient = abs(nLuminance - l.m);

      e.pixelStep = e.isHorizontal ? texSize.y : texSize.x;
      if (pGradient < nGradient) {
        e.pixelStep = -e.pixelStep;
        e.oppositeLuminance = nLuminance;
        e.gradient = nGradient;
      } else {
        e.oppositeLuminance = pLuminance;
        e.gradient = pGradient;
      }
      return e;
    }

    float DetermineEdgeBlendFactor(sampler2D tex2D, vec2 texSize, LuminanceData l, EdgeData e, vec2 uv) {
      vec2 uvEdge = uv;
      vec2 edgeStep = vec2(0.0);
      if (e.isHorizontal) {
        uvEdge.y += e.pixelStep * 0.5;
        edgeStep = vec2(texSize.x, 0.0);
      } else {
        uvEdge.x += e.pixelStep * 0.5;
        edgeStep = vec2(0.0, texSize.y);
      }

      float edgeLuminance = (l.m + e.oppositeLuminance) * 0.5;
      float gradientThreshold = e.gradient * 0.25;

      vec2 puv = uvEdge + edgeStep * edgeSteps[0];
      float pLuminanceDelta = SampleLuminance(tex2D, puv) - edgeLuminance;
      bool pAtEnd = abs(pLuminanceDelta) >= gradientThreshold;

      for (int i = 1; i < EDGE_STEP_COUNT; i++) {
        if (!pAtEnd) {
          puv += edgeStep * edgeSteps[i];
          pLuminanceDelta = SampleLuminance(tex2D, puv) - edgeLuminance;
          pAtEnd = abs(pLuminanceDelta) >= gradientThreshold;
        }
      }
      if (!pAtEnd) {
        puv += edgeStep * EDGE_GUESS;
      }

      vec2 nuv = uvEdge - edgeStep * edgeSteps[0];
      float nLuminanceDelta = SampleLuminance(tex2D, nuv) - edgeLuminance;
      bool nAtEnd = abs(nLuminanceDelta) >= gradientThreshold;

      for (int i = 1; i < EDGE_STEP_COUNT; i++) {
        if (!nAtEnd) {
          nuv -= edgeStep * edgeSteps[i];
          nLuminanceDelta = SampleLuminance(tex2D, nuv) - edgeLuminance;
          nAtEnd = abs(nLuminanceDelta) >= gradientThreshold;
        }
      }
      if (!nAtEnd) {
        nuv -= edgeStep * EDGE_GUESS;
      }

      float pDistance = 0.0;
      float nDistance = 0.0;
      if (e.isHorizontal) {
        pDistance = puv.x - uv.x;
        nDistance = uv.x - nuv.x;
      } else {
        pDistance = puv.y - uv.y;
        nDistance = uv.y - nuv.y;
      }

      float shortestDistance = 0.0;
      bool deltaSign = false;
      if (pDistance <= nDistance) {
        shortestDistance = pDistance;
        deltaSign = pLuminanceDelta >= 0.0;
      } else {
        shortestDistance = nDistance;
        deltaSign = nLuminanceDelta >= 0.0;
      }

      float edgeBlend = 0.0;
      if (deltaSign != (l.m - edgeLuminance >= 0.0)) {
        edgeBlend = max(0.0, 0.5 - shortestDistance / max(pDistance + nDistance, 1e-5));
      }
      return edgeBlend;
    }

    vec4 ApplyFXAA(sampler2D tex2D, vec2 texSize, vec2 uv) {
      vec4 center = SampleColor(tex2D, uv);
      vec4 result = center;

      LuminanceData luminance = SampleLuminanceNeighborhood(
        tex2D,
        texSize,
        uv,
        LumaFromColor(center.rgb)
      );

      if (!ShouldSkipPixel(luminance)) {
        float pixelBlend = DeterminePixelBlendFactor(luminance);
        EdgeData edge = DetermineEdge(texSize, luminance);
        float edgeBlend = DetermineEdgeBlendFactor(tex2D, texSize, luminance, edge, uv);
        float finalBlend = max(pixelBlend, edgeBlend);

        vec2 sampleUv = uv;
        if (edge.isHorizontal) {
          sampleUv.y += edge.pixelStep * finalBlend;
        } else {
          sampleUv.x += edge.pixelStep * finalBlend;
        }
        result = SampleColor(tex2D, sampleUv);
      }

      return result;
    }

    void main() {
      gl_FragColor = ApplyFXAA(tDiffuse, resolution.xy, vUv);
    }
  `,
};

const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSunsetFactor: { value: 0.0 },
    uNightFactor: { value: 0.0 },
    uVignette: { value: 0.14 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSunsetFactor;
    uniform float uNightFactor;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 tex = textureLod(tDiffuse, vUv, 0.0);
      vec3 col = tex.rgb;

      // Subtle architectural micro-contrast S-curve preserving whites & shadows
      vec3 sCurve = col * col * (3.0 - 2.0 * col);
      col = mix(col, sCurve, 0.14);

      // Golden-hour / twilight warmth split-tone
      vec3 warmHighlight = vec3(1.045, 1.01, 0.94);
      vec3 coolShadow = vec3(0.95, 0.98, 1.04);
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col *= mix(vec3(1.0), vec3(1.0) + (warmHighlight - 1.0) * smoothstep(0.35, 0.95, luma), uSunsetFactor * 0.75);
      col *= mix(vec3(1.0), coolShadow, uNightFactor * (1.0 - smoothstep(0.08, 0.65, luma)) * 0.45);

      // Gentle optical vignette around screen corners
      vec2 centered = vUv - 0.5;
      float dist = dot(centered, centered);
      float vig = 1.0 - smoothstep(0.18, 0.72, dist) * uVignette;
      col *= vig;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `,
};

export interface CinematicPipeline {
  render: () => void;
  setSize: (width: number, height: number, pixelRatio: number) => void;
  updateAtmosphere: (sunsetFactor: number, nightFactor: number) => void;
  dispose: () => void;
}

export function createCinematicPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  width: number,
  height: number,
  pixelRatio: number,
): CinematicPipeline {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);

  const gl = renderer.getContext();
  const supportsHalfFloat = renderer.capabilities.isWebGL2
    ? Boolean(
        gl.getExtension('EXT_color_buffer_float') ||
          gl.getExtension('EXT_color_buffer_half_float'),
      )
    : Boolean(
        gl.getExtension('OES_texture_half_float') &&
          gl.getExtension('EXT_color_buffer_half_float'),
      );

  const baseTarget = new THREE.WebGLRenderTarget(
    Math.max(1, Math.round(safeW * pixelRatio)),
    Math.max(1, Math.round(safeH * pixelRatio)),
    {
      type: supportsHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
    },
  );
  baseTarget.texture.name = 'CinematicComposer.rt1';

  const composer = new EffectComposer(renderer, baseTarget);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(safeW, safeH);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // Subtle architectural HDR bloom (only when HalfFloat render targets are supported)
  const bloomPass = supportsHalfFloat
    ? new UnrealBloomPass(new THREE.Vector2(safeW, safeH), 0.18, 0.38, 0.9)
    : null;
  if (bloomPass) {
    composer.addPass(bloomPass);
  }

  // ACESFilmicToneMapping + SRGB transfer applied cleanly in Three.js r187 OutputPass
  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const gradePass = new ShaderPass(CinematicGradeShader);
  composer.addPass(gradePass);

  const fxaaPass = new ShaderPass(SafeFXAAShader);
  fxaaPass.material.uniforms['resolution'].value.set(
    1 / Math.max(1, safeW * pixelRatio),
    1 / Math.max(1, safeH * pixelRatio),
  );
  composer.addPass(fxaaPass);

  return {
    render: () => {
      composer.render();
    },
    setSize: (w: number, h: number, pr: number) => {
      const rw = Math.max(1, w);
      const rh = Math.max(1, h);
      composer.setPixelRatio(pr);
      composer.setSize(rw, rh);
      bloomPass?.resolution.set(rw, rh);
      fxaaPass.material.uniforms['resolution'].value.set(
        1 / Math.max(1, rw * pr),
        1 / Math.max(1, rh * pr),
      );
    },
    updateAtmosphere: (sunsetFactor: number, nightFactor: number) => {
      gradePass.uniforms.uSunsetFactor.value = THREE.MathUtils.clamp(sunsetFactor, 0, 1);
      gradePass.uniforms.uNightFactor.value = THREE.MathUtils.clamp(nightFactor, 0, 1);
      if (bloomPass) {
        bloomPass.strength = THREE.MathUtils.lerp(0.16, 0.28, nightFactor);
      }
    },
    dispose: () => {
      renderPass.dispose();
      bloomPass?.dispose();
      outputPass.dispose();
      gradePass.dispose();
      fxaaPass.dispose();
      composer.dispose();
    },
  };
}

export interface VolumetricSunbeamRig {
  group: THREE.Group;
  update: (sunDir: THREE.Vector3, intensity: number, colorHex: string) => void;
  dispose: () => void;
}

export function createVolumetricSunbeams(): VolumetricSunbeamRig {
  const group = new THREE.Group();

  const beamMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#fff2cc') },
      uIntensity: { value: 0.08 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        float viewLen = length(vViewPos);
        vec3 viewDir = viewLen > 1e-5 ? (vViewPos / viewLen) : vec3(0.0, 0.0, 1.0);
        float ndotv = max(abs(dot(normalize(vNormalView), viewDir)), 1e-4);
        float fresnel = pow(ndotv, 2.2);
        float verticalFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float alpha = fresnel * verticalFade * uIntensity;
        if (alpha < 0.002) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const shafts: Array<{ pivot: THREE.Group; geo: THREE.CylinderGeometry }> = [];
  const anchors: Array<[number, number, number, number, number]> = [
    [13.5, 16.5, 19.5, 3.8, 22.0], // Portico / Balcony golden sunbeam
    [2.5, 14.5, 10.2, 2.8, 19.0],  // Front entry sunbeam
    [-4.5, 19.5, 10.0, 2.4, 18.0], // Stairwell atrium sunbeam
  ];

  for (const [ax, ay, az, rBottom, len] of anchors) {
    const pivot = new THREE.Group();
    pivot.position.set(ax, ay, az);
    const geo = new THREE.CylinderGeometry(0.55, rBottom, len, 18, 1, true);
    geo.translate(0, -len * 0.5, 0);
    const mesh = new THREE.Mesh(geo, beamMat);
    pivot.add(mesh);
    group.add(pivot);
    shafts.push({ pivot, geo });
  }

  const downVec = new THREE.Vector3(0, -1, 0);
  const targetDir = new THREE.Vector3();

  return {
    group,
    update: (sunDir: THREE.Vector3, intensity: number, colorHex: string) => {
      const clamped = THREE.MathUtils.clamp(intensity, 0, 1);
      group.visible = clamped > 0.02 && sunDir.y > 0.08;
      if (!group.visible) return;

      beamMat.uniforms.uColor.value.set(colorHex);
      beamMat.uniforms.uIntensity.value = clamped * 0.11;

      targetDir.copy(sunDir).negate().normalize();
      for (const { pivot } of shafts) {
        pivot.quaternion.setFromUnitVectors(downVec, targetDir);
      }
    },
    dispose: () => {
      beamMat.dispose();
      shafts.forEach((s) => s.geo.dispose());
    },
  };
}

let rectAreaInitDone = false;

export interface InteriorRectLightRig {
  group: THREE.Group;
  update: (gfOn: boolean, ffOn: boolean, nightFactor: number, visible: boolean) => void;
  dispose: () => void;
}

export function createInteriorRectLights(): InteriorRectLightRig {
  if (!rectAreaInitDone) {
    RectAreaLightUniformsLib.init();
    rectAreaInitDone = true;
  }

  const group = new THREE.Group();

  // Warm soft ceiling cove area light in GF Hall (reflects luxuriously on Italian marble floor)
  const gfHallLight = new THREE.RectAreaLight('#fff0d6', 2.4, 14.0, 9.0);
  gfHallLight.position.set(13.0, 11.4, 0.2);
  gfHallLight.lookAt(13.0, 3.0, 0.2);
  group.add(gfHallLight);

  // Warm soft ceiling cove area light in FF Family Lounge
  const ffLoungeLight = new THREE.RectAreaLight('#fff0d6', 2.0, 10.0, 10.0);
  ffLoungeLight.position.set(2.2, 21.1, 0.0);
  ffLoungeLight.lookAt(2.2, 12.6, 0.0);
  group.add(ffLoungeLight);

  return {
    group,
    update: (gfOn: boolean, ffOn: boolean, nightFactor: number, visible: boolean) => {
      group.visible = visible;
      if (!visible) return;
      const boost = 1.0 + nightFactor * 0.95;
      gfHallLight.intensity = gfOn ? 2.4 * boost : 0.25;
      ffLoungeLight.intensity = ffOn ? 2.0 * boost : 0.2;
    },
    dispose: () => {
      gfHallLight.dispose();
      ffLoungeLight.dispose();
    },
  };
}
