import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const ink = '#161510',
  paper = '#fff5d9',
  orange = '#fe4b17';
const inks = [orange, '#bad833', '#e9a9ce', '#306ac8', '#ffba13', '#3db798'];
const tau = 2 * Math.PI;

function print(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return { ctx, texture };
}

function circle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  ctx.fill();
}

// 여섯 장의 인쇄판을 같은 좌표에 그려 앞 표지와 색인에서 순서가 이어진다.
function jacket(index: number) {
  const { texture, ctx } = print(1024);
  const color = inks[index];
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.save();
  ctx.translate(512, 510);
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  switch (index) {
    case 0:
      for (let i = 0; i < 30; i++) {
        ctx.rotate(tau / 30);
        ctx.beginPath();
        ctx.ellipse(209, 0, 217, 21, 0.37, 0, tau);
        ctx.fill();
      }
      circle(ctx, 0, 0, 108, paper);
      circle(ctx, 0, 0, 40, ink);
      break;
    case 1:
      for (let i = -12; i <= 12; i++) {
        const d = i * 32;
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(-506, d);
        ctx.bezierCurveTo(-180, d - 400, 180, d + 400, 506, d);
        ctx.stroke();
      }
      break;
    case 2:
      for (let i = 0; i < 12; i++) {
        const x = Math.sin(i * 0.46) * 128,
          y = i * 52 - 275;
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.ellipse(x, y, 310, 108, 0, 0, tau);
        ctx.fill();
        ctx.lineWidth = 7;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      break;
    case 3:
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 7; j++) {
          circle(
            ctx,
            i * 119 - 357,
            j * 119 - 357,
            10 + 49 * Math.abs(Math.cos((i - j) * 0.52)),
            paper,
          );
        }
      break;
    case 4:
      ctx.lineWidth = 18;
      for (let i = 0; i < 21; i++) {
        ctx.rotate(0.103);
        const w = 648 - i * 22;
        ctx.strokeRect(-w / 2, -w / 2, w, w);
      }
      break;
    default:
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = i * 194 - 291,
            y = j * 194 - 291;
          circle(ctx, x, y, 97, ink);
          circle(ctx, x + 39, y, 52, color);
        }
  }
  ctx.restore();
  ctx.fillStyle = ink;
  ctx.font = 'bold 37px Arial';
  ctx.fillText('YOUNGHOON KIM', 46, 70);
  ctx.font = 'bold 40px monospace';
  ctx.fillText('N° 0' + (index + 1), 845, 70);
  ctx.fillRect(46, 93, 932, 4);
  ctx.fillRect(46, 926, 932, 4);
  ctx.font = 'bold 27px monospace';
  ctx.fillText('FRONTEND JOURNAL', 46, 978);
  ctx.fillText('STEREO', 872, 978);
  for (let i = 0; i < 39; i++) ctx.fillRect(416 + i * 5, 951, (i * 3) % 5, 29);
  // 잉크 입자는 같은 표지를 다시 열어도 변하지 않는다.
  for (let i = 0; i < 43000; i++) {
    ctx.fillStyle = i % 2 ? '#fff6de2b' : '#140f071a';
    ctx.fillRect(
      (i * 733) % 1024,
      Math.floor(i * 47.129 + i * i * 0.00067) % 1024,
      2,
      2,
    );
  }
  return texture;
}

function grooves() {
  const { texture, ctx } = print(1024);
  const gloss = ctx.createConicGradient(0, 512, 512);
  for (let i = 0; i < 2; i++) {
    const start = i * 0.5;
    gloss.addColorStop(start, '#10100f');
    gloss.addColorStop(start + 0.065, '#1b191a');
    gloss.addColorStop(start + 0.13, '#565552');
    gloss.addColorStop(start + 0.16, '#333234');
    gloss.addColorStop(start + 0.24, '#111112');
    gloss.addColorStop(start + 0.42, '#1e1f22');
  }
  gloss.addColorStop(1, '#10100f');
  ctx.fillStyle = gloss;
  ctx.fillRect(0, 0, 1024, 1024);
  for (let r = 155; r < 512; r += 3) {
    ctx.strokeStyle = r % 84 < 4 ? '#e1e0df82' : '#06060999';
    ctx.lineWidth = r % 84 < 4 ? 2 : 1.4;
    ctx.beginPath();
    ctx.arc(512, 512, r, 0, tau);
    ctx.stroke();
  }
  return texture;
}

function label(index: number) {
  const { texture, ctx } = print(512);
  circle(ctx, 256, 256, 256, inks[index]);
  circle(ctx, 256, 256, 189, paper);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = 'bold 76px Arial';
  ctx.fillText('YH', 256, 200);
  ctx.font = 'bold 28px monospace';
  ctx.fillText('SIDE 0' + (index + 1), 256, 339);
  ctx.fillRect(92, 226, 328, 4);
  circle(ctx, 256, 256, 19, ink);
  return texture;
}

function box(
  parent: T.Group,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.04,
) {
  const mesh = new T.Mesh(
    new RoundedBoxGeometry(w, h, d, 2, r),
    new T.MeshStandardMaterial({ color, roughness: 0.48 }),
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function disc(
  parent: T.Group,
  color: string,
  x: number,
  y: number,
  z: number,
  r: number,
  depth: number,
) {
  const mesh = new T.Mesh(
    new T.CylinderGeometry(r, r, depth, 96),
    new T.MeshStandardMaterial({ color, roughness: 0.35 }),
  );
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function face(map: T.Texture, r: number, z: number) {
  const mesh = new T.Mesh(
    new T.CircleGeometry(r, 112),
    new T.MeshBasicMaterial({ map }),
  );
  mesh.position.z = z;
  return mesh;
}

export function pressing(player: boolean) {
  const root = new T.Group(),
    vinyl = new T.Group(),
    cover = new T.Group(),
    arm = new T.Group();
  root.add(vinyl, cover, arm);
  const labels = inks.map((_, i) => label(i));
  const jackets = player ? [] : inks.map((_, i) => jacket(i));
  const surface = grooves();
  const sticker = face(labels[0], 0.658, 0.068);
  vinyl.add(sticker, face(surface, 2.01, 0.063));
  disc(vinyl, '#16151b', 0, 0, 0, 2.03, 0.12);
  const printMaterial = new T.MeshBasicMaterial({ map: jackets[0] ?? null });
  if (!player) {
    const sleeve = box(cover, paper, 0, 0, 0, 4.23, 4.23, 0.105, 0.018);
    const print = new T.Mesh(new T.PlaneGeometry(4.22, 4.22), printMaterial);
    print.position.z = 0.054;
    cover.add(print);
    sleeve.material.color.set(inks[0]);
    cover.position.set(-1.07, 0, 0.36);
    vinyl.position.set(0.97, 0, 0);
  } else {
    buildPlayer(root, arm);
    vinyl.position.set(-0.64, 0.08, 0.59);
  }
  return {
    root,
    vinyl,
    cover,
    arm,
    change(index: number) {
      sticker.material.map = labels[index];
      if (!player) printMaterial.map = jackets[index];
    },
    dispose() {
      root.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          obj.material.dispose();
        }
      });
      for (const texture of [...labels, ...jackets, surface]) texture.dispose();
      printMaterial.dispose();
    },
  };
}

function buildPlayer(root: T.Group, arm: T.Group) {
  const chrome = '#c5c3b9',
    black = '#171718';

  box(root, black, 0, 0, -0.24, 6.46, 5.2, 0.54, 0.2);
  box(root, '#ec4316', 0, 0, 0.035, 6.55, 5.32, 0.52, 0.18);
  box(root, '#fc571d', 0, 0, 0.286, 6.39, 5.17, 0.06, 0.03);
  disc(root, black, -0.64, 0.08, 0.36, 2.26, 0.1);
  disc(root, chrome, -0.64, 0.08, 0.427, 2.21, 0.07);
  disc(root, black, -0.64, 0.08, 0.477, 2.14, 0.04);
  disc(root, chrome, -0.64, 0.08, 0.71, 0.069, 0.19);
  disc(root, black, 2.28, 1.53, 0.43, 0.62, 0.26);
  disc(root, chrome, 2.28, 1.53, 0.605, 0.49, 0.12);
  arm.position.set(2.28, 1.53, 0.79);
  disc(arm, black, 0, 0, 0, 0.32, 0.24);
  disc(arm, chrome, 0, 0, 0.13, 0.239, 0.08);
  box(arm, black, 0, 0.53, 0, 0.49, 0.52, 0.32, 0.08);
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0, -0.16, 0),
    new T.Vector3(0, -1.72, 0),
    new T.Vector3(-0.16, -2.22, 0),
    new T.Vector3(-0.51, -2.51, 0),
  ]);
  const rod = new T.Mesh(
    new T.TubeGeometry(path, 30, 0.073, 14, false),
    new T.MeshStandardMaterial({ color: '#e5e3df', roughness: 0.23 }),
  );
  rod.castShadow = true;
  arm.add(rod);
  box(arm, black, -0.62, -2.58, 0, 0.32, 0.65, 0.19).rotation.z = -0.78;
  box(arm, paper, -0.74, -2.69, -0.09, 0.25, 0.41, 0.18).rotation.z = -0.78;
  box(root, black, 2.6, -0.48, 0.36, 0.069, 1.64, 0.06);
  box(root, chrome, 2.6, -0.36, 0.45, 0.44, 0.16, 0.15);
  for (let i = 0; i < 14; i++)
    box(
      root,
      black,
      2.91,
      0.27 - i * 0.115,
      0.326,
      i % 3 ? 0.11 : 0.19,
      0.015,
      0.014,
    );
  for (let i = 0; i < 2; i++) {
    const x = 1.82 + i * 0.81;
    disc(root, black, x, -1.96, 0.35, 0.36, 0.12);
    disc(root, chrome, x, -1.96, 0.5, 0.29, 0.22);
    box(root, black, x, -1.81, 0.619, 0.029, 0.21, 0.013);
  }
  box(root, black, -2.63, -2.09, 0.365, 0.66, 0.46, 0.12);
  box(root, paper, -2.63, -2.09, 0.45, 0.53, 0.33, 0.09);
  for (let i = 0; i < 6; i++)
    box(root, black, -2.98 + i * 0.084, 2.15, 0.33, 0.04, 0.37, 0.018);
  for (let i = 0; i < 3; i++)
    disc(
      root,
      i === 0 ? '#ffed9e' : black,
      -1.95 + i * 0.18,
      -2.28,
      0.34,
      0.057,
      0.03,
    );
}
