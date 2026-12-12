import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { supportsWebGL } from '../../lib/webgl';

export type CosmicBody = 'sun' | 'earth' | 'moon';

type SkyOrreryProps = {
  onSelectBody: (body: CosmicBody) => void;
  activeBody?: CosmicBody | null;
};

const bodyLabels: Record<CosmicBody, { label: string; hint: string }> = {
  sun: { label: '太阳', hint: '探索恒星' },
  earth: { label: '地球', hint: '进入家园' },
  moon: { label: '月球', hint: '探索卫星' },
};

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createStarLayer(count: number, radiusMin: number, radiusMax: number, size: number, seed: number) {
  const random = seededRandom(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const warm = new THREE.Color('#fff4d6');
  const cool = new THREE.Color('#9dd9d7');
  const color = new THREE.Color();

  for (let index = 0; index < count; index += 1) {
    const radius = radiusMin + random() * (radiusMax - radiusMin);
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    positions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[index * 3 + 1] = radius * Math.cos(phi);
    positions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    color.copy(warm).lerp(cool, random() * 0.35);
    colors[index * 3] = color.r;
    colors[index * 3 + 1] = color.g;
    colors[index * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    sizeAttenuation: true,
  });
  return new THREE.Points(geometry, material);
}

function createMilkyWay(count: number) {
  const random = seededRandom(8128);
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 44 + random() * 24;
    const spread = (random() - 0.5) * 16;
    positions[index * 3] = Math.cos(angle) * radius;
    positions[index * 3 + 1] = spread;
    positions[index * 3 + 2] = Math.sin(angle) * radius;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: '#d5e4dc',
    size: 0.12,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.rotation.z = 0.58;
  points.rotation.x = 0.34;
  return points;
}

function createOrbit(radius: number, color: string, opacity: number) {
  const points: THREE.Vector3[] = [];
  for (let index = 0; index <= 160; index += 1) {
    const angle = (index / 160) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  return new THREE.LineLoop(geometry, material);
}

function createGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) return new THREE.CanvasTexture(canvas);
  const gradient = context.createRadialGradient(128, 128, 5, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(255, 246, 198, 1)');
  gradient.addColorStop(0.18, 'rgba(255, 194, 85, .95)');
  gradient.addColorStop(0.48, 'rgba(241, 133, 36, .28)');
  gradient.addColorStop(1, 'rgba(241, 133, 36, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function FallbackScene({ onSelectBody }: Pick<SkyOrreryProps, 'onSelectBody'>) {
  return (
    <div className="cosmos-fallback" role="region" aria-label="太阳—地球—月球场景">
      <div className="cosmos-fallback__stars" aria-hidden="true" />
      <div className="cosmos-fallback__sun" aria-hidden="true" />
      <div className="cosmos-fallback__earth" aria-hidden="true" />
      <div className="cosmos-fallback__moon" aria-hidden="true" />
      {(['sun', 'earth', 'moon'] as CosmicBody[]).map((body) => (
        <button
          key={body}
          type="button"
          className={`cosmos-fallback__body cosmos-fallback__body--${body}`}
          aria-label={`${bodyLabels[body].hint}：${bodyLabels[body].label}`}
          onClick={() => onSelectBody(body)}
        >
          <strong>{bodyLabels[body].label}</strong>
          <span>{bodyLabels[body].hint}</span>
        </button>
      ))}
      <p className="cosmos-fallback__note">当前设备使用静态星空预览。</p>
    </div>
  );
}

export function SkyOrrery({ onSelectBody, activeBody }: SkyOrreryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef(new Map<CosmicBody, HTMLButtonElement>());
  const pausedRef = useRef(false);
  const resetCameraRef = useRef<(() => void) | null>(null);
  const [paused, setPaused] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [webglAvailable] = useState(() => supportsWebGL());
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (!webglAvailable || !containerRef.current) return;
    const container = containerRef.current;
    let animationFrame = 0;
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (error) {
      console.error('Orrery WebGL initialization failed; using static fallback.', error);
      setFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = 'cosmos-canvas';
    container.append(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x071a20, 0.0045);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 180);
    const homeCamera = new THREE.Vector3(0, 6.6, 17);
    camera.position.copy(homeCamera);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 30;
    controls.rotateSpeed = 0.42;
    controls.zoomSpeed = 0.55;
    controls.target.set(2.3, 0.8, 0);

    resetCameraRef.current = () => {
      camera.position.copy(homeCamera);
      controls.target.set(2.3, 0.8, 0);
      controls.update();
    };

    const starField = createStarLayer(2200, 38, 88, 0.11, 73);
    const farStars = createStarLayer(900, 90, 130, 0.18, 941);
    const milkyWay = createMilkyWay(1300);
    scene.add(starField, farStars, milkyWay);

    const textureLoader = new THREE.TextureLoader();
    const sunTexture = textureLoader.load('/textures/sun-1k.jpg');
    sunTexture.colorSpace = THREE.SRGBColorSpace;
    sunTexture.wrapS = THREE.RepeatWrapping;
    sunTexture.wrapT = THREE.ClampToEdgeWrapping;
    sunTexture.repeat.set(1.4, 1);
    const sunMaterial = new THREE.MeshBasicMaterial({
      map: sunTexture,
      color: '#ffc55c',
    });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1.9, 64, 64), sunMaterial);
    sun.userData.body = 'sun';
    scene.add(sun);
    const sunlight = new THREE.PointLight('#ffd688', 3.4, 72, 1.15);
    scene.add(sunlight);
    scene.add(new THREE.AmbientLight('#7ca4a1', 0.55));

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture(),
        color: '#ffd984',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glow.scale.set(8.6, 8.6, 1);
    scene.add(glow);

    const prominences: Array<{ mesh: THREE.Mesh; material: THREE.MeshBasicMaterial; phase: number }> = [];
    const prominenceGroup = new THREE.Group();
    const prominenceRandom = seededRandom(4119);
    for (let index = 0; index < 7; index += 1) {
      const angle = (index / 7) * Math.PI * 2 + prominenceRandom() * 0.22;
      const span = 0.42 + prominenceRandom() * 0.28;
      const height = 2.25 + prominenceRandom() * 0.75;
      const points = [
        new THREE.Vector3(Math.cos(angle) * 1.91, Math.sin(angle) * 1.91, 0),
        new THREE.Vector3(Math.cos(angle + span * 0.35) * height, Math.sin(angle + span * 0.35) * height, 0.18),
        new THREE.Vector3(Math.cos(angle + span * 0.7) * (height + 0.4), Math.sin(angle + span * 0.7) * (height + 0.4), -0.1),
        new THREE.Vector3(Math.cos(angle + span) * 1.91, Math.sin(angle + span) * 1.91, 0),
      ];
      const curve = new THREE.CatmullRomCurve3(points);
      const geometry = new THREE.TubeGeometry(curve, 34, 0.028 + prominenceRandom() * 0.02, 6, false);
      const material = new THREE.MeshBasicMaterial({
        color: index % 2 === 0 ? '#FFB43E' : '#FF7A24',
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geometry, material);
      const orient = new THREE.Group();
      orient.rotation.set(prominenceRandom() * 1.8 - 0.9, prominenceRandom() * 1.8 - 0.9, prominenceRandom() * 1.8 - 0.9);
      orient.add(mesh);
      prominenceGroup.add(orient);
      prominences.push({ mesh, material, phase: prominenceRandom() * Math.PI * 2 });
    }
    scene.add(prominenceGroup);

    const flareCount = 64;
    const flarePositions = new Float32Array(flareCount * 3);
    const flareVelocities: THREE.Vector3[] = [];
    const flareGeometry = new THREE.BufferGeometry();
    flareGeometry.setAttribute('position', new THREE.BufferAttribute(flarePositions, 3));
    const flareMaterial = new THREE.PointsMaterial({
      color: '#FFD27A',
      size: 0.12,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const flareParticles = new THREE.Points(flareGeometry, flareMaterial);
    scene.add(flareParticles);
    const flareRandom = seededRandom(8104);
    let flareAge = 2.2;
    const resetFlare = () => {
      const theta = flareRandom() * Math.PI * 2;
      const phi = Math.acos(2 * flareRandom() - 1);
      const origin = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta),
      ).multiplyScalar(1.94);
      flareVelocities.length = 0;
      for (let index = 0; index < flareCount; index += 1) {
        const direction = origin.clone().normalize();
        const tangent = new THREE.Vector3(-direction.y, direction.x, flareRandom() - 0.5).normalize();
        const velocity = direction
          .clone()
          .multiplyScalar(0.8 + flareRandom() * 1.5)
          .addScaledVector(tangent, (flareRandom() - 0.5) * 0.75);
        flareVelocities.push(velocity);
        flarePositions[index * 3] = origin.x + direction.x * flareRandom() * 0.24;
        flarePositions[index * 3 + 1] = origin.y + direction.y * flareRandom() * 0.24;
        flarePositions[index * 3 + 2] = origin.z + direction.z * flareRandom() * 0.24;
      }
      flareGeometry.attributes.position.needsUpdate = true;
    };
    resetFlare();

    const earthOrbit = new THREE.Group();
    scene.add(earthOrbit);
    earthOrbit.add(createOrbit(7.4, '#77d6d0', 0.26));

    const earthGroup = new THREE.Group();
    earthGroup.position.x = 7.4;
    earthOrbit.add(earthGroup);

    const earthTilt = new THREE.Group();
    earthTilt.rotation.z = THREE.MathUtils.degToRad(23.4);
    earthGroup.add(earthTilt);

    const earthTexture = textureLoader.load('/textures/earth-2k.jpg');
    earthTexture.colorSpace = THREE.SRGBColorSpace;
    const earthNightTexture = textureLoader.load('/textures/earth-night-2k.jpg');
    earthNightTexture.colorSpace = THREE.SRGBColorSpace;
    const earthSunDirection = new THREE.Vector3(1, 0, 0);
    const earthMaterial = new THREE.ShaderMaterial({
      uniforms: {
        dayMap: { value: earthTexture },
        nightMap: { value: earthNightTexture },
        sunDirection: { value: earthSunDirection },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          vUv = uv;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D dayMap;
        uniform sampler2D nightMap;
        uniform vec3 sunDirection;
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          vec3 normal = normalize(vWorldNormal);
          float sunDot = dot(normal, normalize(sunDirection));
          float daylight = smoothstep(-0.16, 0.2, sunDot);
          vec3 dayColor = texture2D(dayMap, vUv).rgb * (0.42 + 0.72 * max(sunDot, 0.0));
          vec3 nightColor = texture2D(nightMap, vUv).rgb;
          gl_FragColor = vec4(mix(nightColor, dayColor, daylight), 1.0);
        }
      `,
    });
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1.05, 64, 64), earthMaterial);
    earth.userData.body = 'earth';
    earthTilt.add(earth);

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 48, 48),
      new THREE.MeshBasicMaterial({
        color: '#70cbd0',
        transparent: true,
        opacity: 0.17,
        side: THREE.BackSide,
      }),
    );
    earthTilt.add(atmosphere);

    const axisGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -1.42, 0),
      new THREE.Vector3(0, 1.42, 0),
    ]);
    earthTilt.add(
      new THREE.Line(axisGeometry, new THREE.LineBasicMaterial({ color: '#79d7d0', transparent: true, opacity: 0.36 })),
    );

    const moonOrbit = new THREE.Group();
    moonOrbit.rotation.y = -0.65;
    earthGroup.add(moonOrbit);
    moonOrbit.add(createOrbit(2.15, '#c2ddd5', 0.28));
    const moonTexture = textureLoader.load('/textures/moon-2k.jpg');
    moonTexture.colorSpace = THREE.SRGBColorSpace;
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.33, 40, 40),
      new THREE.MeshPhongMaterial({
        map: moonTexture,
        color: '#d8d5ca',
        emissive: '#262622',
        emissiveIntensity: 0.42,
        shininess: 1,
      }),
    );
    moon.position.x = 2.15;
    moon.userData.body = 'moon';
    moonOrbit.add(moon);

    const labelTargets: Array<{ body: CosmicBody; object: THREE.Object3D }> = [
      { body: 'sun', object: sun },
      { body: 'earth', object: earth },
      { body: 'moon', object: moon },
    ];
    const projection = new THREE.Vector3();
    const worldPosition = new THREE.Vector3();
    const updateLabels = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      for (const { body, object } of labelTargets) {
        const element = labelRefs.current.get(body);
        if (!element) continue;
        object.getWorldPosition(worldPosition);
        projection.copy(worldPosition).project(camera);
        const visible = projection.z > -1 && projection.z < 1;
        const labelOffset =
          body === 'earth'
            ? { x: -34, y: 62 }
            : body === 'moon'
              ? { x: 52, y: -52 }
              : { x: 0, y: 76 };
        element.style.left = `${(projection.x * 0.5 + 0.5) * width + labelOffset.x}px`;
        element.style.top = `${(-projection.y * 0.5 + 0.5) * height + labelOffset.y}px`;
        element.style.opacity = visible ? '1' : '0';
        element.style.pointerEvents = visible ? 'auto' : 'none';
        element.tabIndex = visible ? 0 : -1;
      }
    };

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerStart: { x: number; y: number } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      pointerStart = { x: event.clientX, y: event.clientY };
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!pointerStart) return;
      const moved = Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y);
      pointerStart = null;
      if (moved > 7) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects([sun, earth, moon], false)[0];
      const body = hit?.object.userData.body;
      if (body === 'sun' || body === 'earth' || body === 'moon') onSelectBody(body);
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const clock = new THREE.Clock();
    const animate = () => {
      const delta = Math.min(clock.getDelta(), 0.05);
      if (!pausedRef.current) {
        earthOrbit.rotation.y += delta * 0.13;
        earth.rotation.y += delta * 0.7;
        moonOrbit.rotation.y += delta * 0.92;
        moon.rotation.y = -moonOrbit.rotation.y;
        sun.rotation.y += delta * 0.08;
        sunTexture.offset.x += delta * 0.006;
        starField.rotation.y += delta * 0.003;
        farStars.rotation.y -= delta * 0.0015;
        milkyWay.rotation.y += delta * 0.001;

        const pulse = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 1.6);
        glow.scale.setScalar(8.45 + pulse * 0.45);
        glow.material.opacity = 0.72 + pulse * 0.24;
        sunlight.intensity = 3.1 + pulse * 0.42;
        for (const prominence of prominences) {
          const wave = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 1.25 + prominence.phase);
          prominence.material.opacity = 0.42 + wave * 0.32;
          prominence.mesh.scale.setScalar(0.97 + wave * 0.055);
        }

        flareAge += delta;
        if (flareAge > 7.2) {
          flareAge = 0;
          resetFlare();
        }
        const flareVisible = flareAge < 2.4;
        flareMaterial.opacity = flareVisible ? Math.max(0, 0.92 - flareAge * 0.34) : 0;
        if (flareVisible) {
          for (let index = 0; index < flareVelocities.length; index += 1) {
            const velocity = flareVelocities[index];
            flarePositions[index * 3] += velocity.x * delta;
            flarePositions[index * 3 + 1] += velocity.y * delta;
            flarePositions[index * 3 + 2] += velocity.z * delta;
            velocity.multiplyScalar(0.986);
          }
          flareGeometry.attributes.position.needsUpdate = true;
        }
      }
      const earthWorldPosition = new THREE.Vector3();
      earth.getWorldPosition(earthWorldPosition);
      earthSunDirection.copy(sun.position).sub(earthWorldPosition).normalize();
      controls.update();
      updateLabels();
      renderer.render(scene, camera);
      animationFrame = window.requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line) {
          object.geometry.dispose();
          const material = object.material;
          if (Array.isArray(material)) material.forEach((item) => item.dispose());
          else material.dispose();
        }
      });
      earthTexture.dispose();
      earthNightTexture.dispose();
      moonTexture.dispose();
      sunTexture.dispose();
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onSelectBody, webglAvailable]);

  if (!webglAvailable || failed) {
    return <FallbackScene onSelectBody={onSelectBody} />;
  }

  return (
    <section className="cosmos-scene" aria-label="太阳—地球—月球三维场景" data-effects="sun-prominences-flares earth-day-night">
      <div ref={containerRef} className="cosmos-canvas-host" />
      <div className="cosmos-title">
        <span>天体运行系统</span>
        <strong>太阳 · 地球 · 月球</strong>
      </div>

      <div className="cosmos-label-layer">
        {(['sun', 'earth', 'moon'] as CosmicBody[]).map((body) => (
          <button
            key={body}
            ref={(element) => {
              if (element) labelRefs.current.set(body, element);
              else labelRefs.current.delete(body);
            }}
            type="button"
            className={`cosmos-body-label cosmos-body-label--${body} ${activeBody === body ? 'is-active' : ''}`.trim()}
            aria-label={`${bodyLabels[body].hint}：${bodyLabels[body].label}`}
            onClick={() => onSelectBody(body)}
          >
            <strong>{bodyLabels[body].label}</strong>
            <span>{bodyLabels[body].hint}</span>
          </button>
        ))}
      </div>

      <div className="cosmos-hud">
        <div className="cosmos-hud__status">
          <span className="cosmos-hud__dot" />
          <span>{paused ? '运动已暂停' : '自转 · 公转 · 昼夜演示中'}</span>
        </div>
        <div className="cosmos-hud__actions">
          <button type="button" aria-label={paused ? '继续运动' : '暂停运动'} onClick={() => setPaused((value) => !value)}>
            {paused ? <Play size={17} strokeWidth={1.8} /> : <Pause size={17} strokeWidth={1.8} />}
          </button>
          <button type="button" aria-label="重置观察视角" onClick={() => resetCameraRef.current?.()}>
            <RotateCcw size={17} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      <div className="cosmos-hint">
        <strong>拖动观察</strong>
        <span>点击太阳、地球或月球</span>
        <small>天体大小、距离与速度为演示比例</small>
      </div>
    </section>
  );
}
