import * as THREE from "three";

export async function initCourt3D(container) {
  if (!window.WebGLRenderingContext) throw new Error("WebGL no disponible");
  container.innerHTML = "";

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x18335d);
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 120);
  camera.position.set(0, 13, 22);
  camera.lookAt(0, 2.5, -2);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias:true, powerPreference:"high-performance" });
  } catch {
    throw new Error("No se pudo iniciar WebGL");
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  const mat = (color) => new THREE.MeshLambertMaterial({ color });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), mat(0xc77b45));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -2;
  scene.add(floor);

  // Duela y líneas mediante primitivas finas.
  const lineMat = mat(0xf4eee4);
  const line = (w,d,x,z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,.025,d), lineMat);
    mesh.position.set(x,.02,z);
    scene.add(mesh);
  };
  line(.08,16,0,-2); line(18,.08,0,-10); line(18,.08,0,6);
  line(.08,5,-5.5,-7.5); line(.08,5,5.5,-7.5); line(11,.08,0,-5);
  const keyCircle = new THREE.Mesh(new THREE.RingGeometry(2.3,2.38,32), new THREE.MeshBasicMaterial({color:0xf4eee4,side:THREE.DoubleSide}));
  keyCircle.rotation.x = -Math.PI/2; keyCircle.position.set(0,.025,-5); scene.add(keyCircle);
  const centerCircle = new THREE.Mesh(new THREE.RingGeometry(2.3,2.38,32), new THREE.MeshBasicMaterial({color:0xf4eee4,side:THREE.DoubleSide}));
  centerCircle.rotation.x=-Math.PI/2; centerCircle.position.set(0,.025,-2); scene.add(centerCircle);
  [-1,1].forEach(side => {
    const arc = new THREE.Mesh(new THREE.RingGeometry(5.3,5.38,48,1,0,Math.PI), new THREE.MeshBasicMaterial({color:0xf4eee4,side:THREE.DoubleSide}));
    arc.rotation.x=-Math.PI/2; arc.rotation.z=Math.PI/2; arc.position.set(side*0,-.01,-5); scene.add(arc);
  });

  scene.add(new THREE.HemisphereLight(0xffffff,0x334466,2.2));
  const sun = new THREE.DirectionalLight(0xffffff,1.5); sun.position.set(8,16,10); scene.add(sun);

  const hoop = new THREE.Group();
  const backboard = new THREE.Mesh(new THREE.BoxGeometry(4,.12,2.5), mat(0xeef3f8));
  backboard.position.set(0,5,-9.1); backboard.rotation.x=-.08; hoop.add(backboard);
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.35,.05,.08), mat(0xef476f));
  box.position.set(0,4.55,-7.82); hoop.add(box);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.72,.08,8,24), mat(0xef476f));
  rim.rotation.x=Math.PI/2; rim.position.set(0,4.15,-8.25); hoop.add(rim);
  for(let i=0;i<8;i++){
    const strand=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.95,5),mat(0xe9edf5));
    strand.position.set(Math.cos(i/8*Math.PI*2)*.48,3.68,-8.25+Math.sin(i/8*Math.PI*2)*.48);
    hoop.add(strand);
  }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,4.1,8),mat(0x64748b));
  pole.position.set(0,2,-10.1); hoop.add(pole);
  scene.add(hoop);

  function avatar(color, x,z,highlight=false){
    const g=new THREE.Group();
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.46,1.15,4,8),mat(color)); torso.position.y=1.55; g.add(torso);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.38,8,6),mat(0xd7a17b)); head.position.y=2.72; g.add(head);
    [-.25,.25].forEach(dx=>{
      const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.16,.8,3,6),mat(0x26324a)); leg.position.set(dx,.55,0); g.add(leg);
    });
    g.position.set(x,.05,z); g.userData.highlight=highlight; scene.add(g); return g;
  }
  const player=avatar(0xf2c14e,0,2,true);
  const defender=avatar(0xef476f,1.35,.2,false);
  const teammate=avatar(0x55d6be,-3.2,-1,false);

  const ball=new THREE.Mesh(new THREE.SphereGeometry(.28,12,8),mat(0xc86b32)); ball.position.set(0,1.9,1.55); scene.add(ball);
  const greenLight=new THREE.PointLight(0x55ff88,0,7); greenLight.position.set(0,4,-8); scene.add(greenLight);

  const resize=()=>{
    const w=container.clientWidth,h=container.clientHeight;
    renderer.setSize(w,h,false); camera.aspect=w/Math.max(1,h); camera.updateProjectionMatrix();
  };
  resize(); const observer=new ResizeObserver(resize); observer.observe(container);
  let frame, shotTween=null, stealTween=null;
  const clock=new THREE.Clock();
  let elapsed=0;
  const animate=()=>{
    frame=requestAnimationFrame(animate);
    const delta=clock.getDelta();
    elapsed+=delta;
    player.position.y=Math.abs(Math.sin(elapsed*3))*0.06;
    defender.position.x=1.35+Math.sin(elapsed*2)*.08;
    if(shotTween){
      shotTween.elapsed+=delta;
      const p=Math.min(1,shotTween.elapsed/shotTween.duration);
      ball.position.copy(shotTween.start).lerp(shotTween.end,p);
      ball.position.y += shotTween.height*Math.sin(Math.PI*p);
      ball.rotation.z+=.12;
      if(p>=1){
        if(!shotTween.made) ball.position.set(.1,1.5,-7.7);
        shotTween=null;
      }
    }
    if(stealTween){
      stealTween.elapsed+=delta;
      const p=Math.min(1,stealTween.elapsed/.55);
      defender.position.lerpVectors(stealTween.start,stealTween.end,p);
      if(p>=1 && stealTween.good) ball.position.x+=.08;
      if(p>=1) stealTween=null;
    }
    renderer.render(scene,camera);
  };
  animate();

  return {
    animateShot(made,green,isThree){
      shotTween={start:ball.position.clone(),end:new THREE.Vector3((green&&made)?0.18:0,4.18,-8.25),
        height:isThree?5.2:3.8,duration:made?1.05:1.15,elapsed:0,made};
      greenLight.intensity=green?18:0;
      setTimeout(()=>greenLight.intensity=0,700);
    },
    animateSteal(good){
      stealTween={start:defender.position.clone(),end:good?new THREE.Vector3(.15,.05,1.4):new THREE.Vector3(1,.05,.8),elapsed:0,good};
      if(good) setTimeout(()=>{ ball.position.set(-.8,1.8,1); },650);
    },
    dispose(){ cancelAnimationFrame(frame); observer.disconnect(); renderer.dispose(); container.innerHTML=""; }
  };
}
