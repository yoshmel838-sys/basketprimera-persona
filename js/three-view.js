export async function initThreeCourt(container) {
  let THREE;
  try {
    THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
  } catch {
    throw new Error("Three.js no disponible");
  }

  container.innerHTML = "";
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x18335d);
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
  camera.position.set(0, 11, 16);
  camera.lookAt(0, 0, 0);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  container.appendChild(renderer.domElement);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(28, 15), new THREE.MeshStandardMaterial({ color: 0xc77b45 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334466, 2));
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xef476f });
  const hoop = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.7, .08, 8, 24), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 5, -6.6);
  hoop.add(rim);
  for (let i = -1; i <= 1; i++) {
    const player = new THREE.Mesh(new THREE.CapsuleGeometry(.38, 1.5, 3, 8), new THREE.MeshStandardMaterial({ color: i === 0 ? 0xf2c14e : 0x55d6be }));
    player.position.set(i * 3.2, 1.15, i === 0 ? 1 : 3);
    hoop.add(player);
  }
  scene.add(hoop);

  const resize = () => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  let frame;
  const animate = () => {
    frame = requestAnimationFrame(animate);
    renderer.render(scene, camera);
  };
  animate();
  return () => { cancelAnimationFrame(frame); observer.disconnect(); renderer.dispose(); };
}
