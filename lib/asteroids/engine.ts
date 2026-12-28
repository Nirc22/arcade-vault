// Port de references/started-games/02-asteroids/game.js. Sin React ni teclado:
// recibe el canvas, se maneja con press/release y avisa por callbacks.

export type Action = "left" | "right" | "thrust" | "fire";

export type Stats = { score: number; lives: number; level: number };

export type AsteroidsEngine = {
  start(): void; // partida nueva: 0 puntos, 3 vidas, nivel 1
  pause(): void; // congela la partida y suelta todas las teclas
  resume(): void;
  press(action: Action): void;
  release(action: Action): void;
  destroy(): void; // cancela el requestAnimationFrame y los observadores
};

// El mundo mide siempre 800×600; solo cambia el tamaño con el que se dibuja.
const W = 800;
const H = 600;

const POWERUP_DROP_CHANCE = 0.15;
const POWERUP_DURATION = 5;
const POWERUP_TTL = 12;
const TRIPLE_SPREAD = 0.18;

const RADII = [0, 16, 30, 50]; // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32]; // velocidad base por tamaño
const POINTS = [0, 100, 50, 20]; // puntos por tamaño

// Los mismos valores que los tokens de neón de app/globals.css.
const COLORS = {
  ship: "#00f5ff", // --cyan
  asteroid: "#f5ff00", // --yellow
  bullet: "#fff",
  thrust: "#ff006e", // --magenta
  powerUp: "#00ff88", // --green
};
const GLOW = 8; // desenfoque del brillo, en unidades del mundo

// `px` son las unidades del mundo que ocupa un píxel de pantalla: en pantallas
// pequeñas los trazos engordan para que se sigan viendo.
const stroke = (width: number, px: number) => Math.max(width, 1.2 * px);

const wrap = (v: number, max: number) => ((v % max) + max) % max;
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));

class Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl = 1.1;
  radius = 2;
  dead = false;

  constructor(x: number, y: number, angle: number) {
    const SPEED = 520;
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw(ctx: CanvasRenderingContext2D, px: number) {
    ctx.fillStyle = COLORS.bullet;
    ctx.shadowColor = COLORS.bullet;
    ctx.beginPath();
    // Solo cambia el dibujo: las colisiones usan el centro de la bala.
    ctx.arc(this.x, this.y, Math.max(this.radius, 1.5 * px), 0, Math.PI * 2);
    ctx.fill();
  }
}

class Asteroid {
  x: number;
  y: number;
  size: number;
  radius: number;
  vx: number;
  vy: number;
  rotSpeed: number;
  rot: number;
  verts: [number, number][] = [];
  dead = false;

  constructor(x: number, y: number, size = 3) {
    this.x = x;
    this.y = y;
    this.size = size;
    this.radius = RADII[size];

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split(): Asteroid[] {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw(ctx: CanvasRenderingContext2D, px: number) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = COLORS.asteroid;
    ctx.shadowColor = COLORS.asteroid;
    ctx.lineWidth = stroke(1.5, px);
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++) {
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

class PowerUp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius = 12;
  ttl = POWERUP_TTL;
  dead = false;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(20, 40);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw(ctx: CanvasRenderingContext2D, px: number) {
    if (this.ttl < 2 && Math.floor(this.ttl * 8) % 2 === 0) return;
    const pulse = 0.85 + Math.sin(performance.now() / 150) * 0.15;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = COLORS.powerUp;
    ctx.shadowColor = COLORS.powerUp;
    ctx.lineWidth = stroke(2, px);
    const r = this.radius * pulse;
    ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.restore();
    ctx.fillStyle = COLORS.powerUp;
    ctx.shadowColor = COLORS.powerUp; // restore() lo había deshecho
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("3x", this.x, this.y);
  }
}

class Ship {
  x = W / 2;
  y = H / 2;
  angle = -Math.PI / 2;
  vx = 0;
  vy = 0;
  radius = 12;
  thrusting = false;
  invincible = 3;
  shootCooldown = 0;
  tripleShot = 0;
  dead = false;

  // El triple disparo no se reinicia al reaparecer ni al cambiar de nivel.
  reset() {
    this.x = W / 2;
    this.y = H / 2;
    this.angle = -Math.PI / 2;
    this.vx = 0;
    this.vy = 0;
    this.thrusting = false;
    this.invincible = 3;
    this.shootCooldown = 0;
    this.dead = false;
  }

  update(dt: number, held: ReadonlySet<Action>) {
    if (this.dead) return;
    if (this.invincible > 0) this.invincible -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.tripleShot > 0) this.tripleShot -= dt;

    const ROT = 3.5; // rad/s
    const THRUST = 260; // px/s²
    const DRAG = 0.987;

    if (held.has("left")) this.angle -= ROT * dt;
    if (held.has("right")) this.angle += ROT * dt;

    this.thrusting = held.has("thrust");
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot(): Bullet[] {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    if (this.tripleShot > 0) {
      return [
        new Bullet(ox, oy, this.angle - TRIPLE_SPREAD),
        new Bullet(ox, oy, this.angle),
        new Bullet(ox, oy, this.angle + TRIPLE_SPREAD),
      ];
    }
    return [new Bullet(ox, oy, this.angle)];
  }

  draw(ctx: CanvasRenderingContext2D, px: number) {
    if (this.dead) return;
    // Parpadeo durante la invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0)
      return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = COLORS.ship;
    ctx.shadowColor = COLORS.ship;
    ctx.lineWidth = stroke(1.5, px);
    ctx.lineJoin = "round";

    // Silueta clásica: triángulo con muesca trasera
    ctx.beginPath();
    ctx.moveTo(20, 0); // nariz
    ctx.lineTo(-12, -9); // ala izquierda
    ctx.lineTo(-7, 0); // muesca trasera
    ctx.lineTo(-12, 9); // ala derecha
    ctx.closePath();
    ctx.stroke();

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(6, 14), 0);
      ctx.lineTo(-8, 4);
      ctx.strokeStyle = COLORS.thrust;
      ctx.shadowColor = COLORS.thrust;
      ctx.stroke();
    }

    ctx.restore();
  }
}

// Partícula de explosión
class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life = rand(0.4, 1.1);
  ttl = this.life;
  dead = false;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  update(dt: number) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw(ctx: CanvasRenderingContext2D, px: number) {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = stroke(1, px);
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

export function createAsteroidsEngine(
  canvas: HTMLCanvasElement,
  callbacks: {
    onStats(stats: Stats): void; // al empezar y cada vez que cambia un valor
    onGameOver(score: number): void; // una vez, al perder la última vida
  },
): AsteroidsEngine {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("El canvas no admite un contexto 2D");
  const ctx: CanvasRenderingContext2D = context;

  const held = new Set<Action>();
  let fireQueued = false;

  // "idle": todavía no se ha llamado a start().
  let state: "idle" | "playing" | "dead" | "gameover" = "idle";
  let paused = false;
  let frame: number | null = null;
  let lastTime: number | null = null;

  let ship = new Ship();
  let bullets: Bullet[] = [];
  let asteroids: Asteroid[] = [];
  let particles: Particle[] = [];
  let powerUps: PowerUp[] = [];
  let score = 0;
  let lives = 3;
  let level = 1;
  let deadTimer = 0;
  let powerUpSpawned = false;
  let killsSinceSpawn = 0;
  let notified: Stats | null = null;

  function spawnAsteroids(count: number) {
    const SAFE_DIST = 130;
    for (let i = 0; i < count; i++) {
      let x: number;
      let y: number;
      do {
        x = rand(0, W);
        y = rand(0, H);
      } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
      asteroids.push(new Asteroid(x, y, 3));
    }
  }

  function clearLevel() {
    bullets = [];
    particles = [];
    powerUps = [];
    powerUpSpawned = false;
    killsSinceSpawn = 0;
  }

  function initGame() {
    ship = new Ship();
    asteroids = [];
    clearLevel();
    score = 0;
    lives = 3;
    level = 1;
    state = "playing";
    spawnAsteroids(4);
  }

  function nextLevel() {
    level++;
    clearLevel();
    ship.reset();
    spawnAsteroids(3 + level);
  }

  function explode(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
  }

  function killShip() {
    explode(ship.x, ship.y, 14);
    ship.dead = true;
    lives--;
    if (lives <= 0) {
      state = "gameover";
    } else {
      state = "dead";
      deadTimer = 2;
    }
  }

  function updateParticles(dt: number) {
    particles.forEach((p) => p.update(dt));
    particles = particles.filter((p) => !p.dead);
  }

  function update(dt: number) {
    if (state === "gameover") {
      updateParticles(dt);
      return;
    }

    if (state === "dead") {
      deadTimer -= dt;
      updateParticles(dt);
      asteroids.forEach((a) => a.update(dt));
      if (deadTimer <= 0) {
        state = "playing";
        ship.reset();
      }
      return;
    }

    // Un disparo por pulsación
    if (fireQueued) {
      fireQueued = false;
      bullets.push(...ship.tryShoot());
    }

    ship.update(dt, held);
    bullets.forEach((b) => b.update(dt));
    asteroids.forEach((a) => a.update(dt));
    updateParticles(dt);
    powerUps.forEach((p) => p.update(dt));

    bullets = bullets.filter((b) => !b.dead);
    powerUps = powerUps.filter((p) => !p.dead);

    for (const p of powerUps) {
      if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
        p.dead = true;
        ship.tripleShot = POWERUP_DURATION;
      }
    }

    // Bala contra asteroide
    const fragments: Asteroid[] = [];
    for (const b of bullets) {
      for (const a of asteroids) {
        if (!a.dead && !b.dead && dist(b, a) < a.radius) {
          b.dead = true;
          a.dead = true;
          score += POINTS[a.size];
          explode(a.x, a.y, a.size * 5);
          fragments.push(...a.split());
          if (!powerUpSpawned) {
            killsSinceSpawn++;
            const guaranteed = killsSinceSpawn >= 5;
            if (guaranteed || Math.random() < POWERUP_DROP_CHANCE) {
              powerUps.push(new PowerUp(a.x, a.y));
              powerUpSpawned = true;
            }
          }
        }
      }
    }
    asteroids = asteroids.filter((a) => !a.dead).concat(fragments);
    bullets = bullets.filter((b) => !b.dead);

    // Nave contra asteroide
    if (ship.invincible <= 0) {
      for (const a of asteroids) {
        if (dist(ship, a) < ship.radius + a.radius * 0.82) {
          killShip();
          break;
        }
      }
    }

    // Nivel completado
    if (asteroids.length === 0) nextLevel();
  }

  // Ajusta los píxeles del canvas a su tamaño en pantalla y a la densidad.
  function fit() {
    // Sin tamaño (página oculta) se conserva el anterior.
    if (!canvas.clientWidth) return;
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round((width * H) / W);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  function draw() {
    fit();
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    if (state === "idle") return;

    const px = canvas.clientWidth ? W / canvas.clientWidth : 1;

    // Las partículas son muchas y van sin brillo.
    particles.forEach((p) => p.draw(ctx, px));

    // shadowBlur no sigue la transformación: se escala a mano.
    ctx.shadowBlur = (GLOW * canvas.width) / W;
    asteroids.forEach((a) => a.draw(ctx, px));
    powerUps.forEach((p) => p.draw(ctx, px));
    bullets.forEach((b) => b.draw(ctx, px));
    ship.draw(ctx, px);

    if (ship.tripleShot > 0) {
      ctx.font = `${Math.max(15, 11 * px)}px monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = COLORS.powerUp;
      ctx.shadowColor = COLORS.powerUp;
      ctx.fillText(`3x  ${ship.tripleShot.toFixed(1)}s`, 14, 30);
    }
    ctx.shadowBlur = 0; // el fondo del siguiente fotograma va sin brillo
  }

  // Avisa a quien escucha solo si algún valor ha cambiado.
  function notify() {
    if (
      notified &&
      notified.score === score &&
      notified.lives === lives &&
      notified.level === level
    ) {
      return;
    }
    notified = { score, lives, level };
    callbacks.onStats(notified);
  }

  function loop(ts: number) {
    const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
    lastTime = ts;

    const wasOver = state === "gameover";
    update(dt);
    draw();

    // Tras el fin solo quedan las partículas; al apagarse se detiene el bucle.
    frame =
      state === "gameover" && particles.length === 0
        ? null
        : requestAnimationFrame(loop);

    // Los avisos van al final: quien escucha puede pausar o destruir el motor.
    notify();
    if (!wasOver && state === "gameover") callbacks.onGameOver(score);
  }

  function run() {
    if (frame !== null) return;
    lastTime = null;
    frame = requestAnimationFrame(loop);
  }

  function stop() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }

  function releaseAll() {
    held.clear();
    fireQueued = false;
  }

  // Redibuja al cambiar de tamaño, también en pausa.
  const observer = new ResizeObserver(() => draw());
  observer.observe(canvas);

  return {
    start() {
      stop();
      releaseAll();
      initGame();
      paused = false;
      notified = null;
      notify();
      run();
    },
    pause() {
      paused = true;
      releaseAll();
      stop();
    },
    resume() {
      if (!paused || state === "idle") return;
      paused = false;
      run();
    },
    press(action) {
      if (paused || state === "idle") return;
      if (action === "fire" && !held.has("fire")) fireQueued = true;
      held.add(action);
    },
    release(action) {
      held.delete(action);
    },
    destroy() {
      stop();
      releaseAll();
      observer.disconnect();
    },
  };
}
