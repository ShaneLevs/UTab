import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import GalaxyEffect from "./GalaxyEffect";

const BING_API =
  "https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=zh-CN";
const BING_RANDOM_PROXY = "https://bingw.jasonzeng.dev/?index=random";

// ---- 粒子默认参数 ----
const PARTICLE_DEFAULTS = {
  count: 600,
  spawnLeftMin: -120,
  spawnLeftMax: -20,
  baseSpeedMin: 1.2,
  baseSpeedMax: 1.3,
  driftAmp: 0.18,
  driftFreq: 0.002,
  damping: 0.92,
  // 引力场分区（同心圆：吸收区 / 轨道区 / 偏转区 / 自由区）
  absorbRadius: 12, // 中心吸收区：坠入即被吞噬（重生于左侧），中心保持暗黑
  orbitRadius: 60, // 轨道区外边界：absorb..orbit 内做圆周运动
  captureRadius: 150, // 偏转区外边界：orbit..capture 内引力弯曲轨迹，之外自由漂移
  // 轨道区：速度目标法（独立于引力，控制转速与寿命）
  orbitSpeed: 1.8, // 切向圆周速度
  orbitAlign: 0.08, // 当前速度向目标速度的缓动强度
  driftInward: 0.08, // 内旋速率：旋转数圈后坠入吸收区被吞噬
  // 偏转区：平方反比引力（轨迹向鼠标弯曲，飞掠不捕获）
  deflectGravity: 100,
  maxSpeed: 10,
  // 渲染
  fade: 0.08,
  trailOpacity: 0.1,
  lineWidth: 0.8,
  headOpacity: 0.07,
  headSize: 1.4,
};

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}
function rand(min, max) {
  return min + Math.random() * (max - min);
}

class Particle {
  constructor(config, W, H) {
    this.config = config;
    this.W = W;
    this.H = H;
    this.reset(true);
  }

  reset(initial = false) {
    const { config, W, H } = this;
    this.x = rand(config.spawnLeftMin, config.spawnLeftMax);
    this.y = rand(0, H);
    if (initial) {
      this.x += rand(0, W * 1.2);
    }
    this.baseSpeed = rand(config.baseSpeedMin, config.baseSpeedMax);
    this.phase = rand(0, Math.PI * 2);
    this.vx = this.baseSpeed;
    this.vy = 0;
    this.absorbed = false;
  }

  update(dt, elapsed, pointer) {
    const { config } = this;
    const prevX = this.x;
    const prevY = this.y;

    const timeScale = dt / 16;

    let captured = false;
    if (pointer.active) {
      const dx = pointer.x - this.x;
      const dy = pointer.y - this.y;
      const r2 = dx * dx + dy * dy;
      const r = Math.sqrt(r2) || 1;

      if (r < config.absorbRadius) {
        // 被黑洞吞噬：重生于左侧重新流入（中心保持无粒子暗核）
        this.absorbed = true;
        return;
      }

      if (r < config.captureRadius) {
        captured = true;
        // 径向单位向量（指向中心）与切向单位向量（逆时针）
        const nx = dx / r;
        const ny = dy / r;
        const tx = -ny;
        const ty = nx;

        if (r < config.orbitRadius) {
          // ② 轨道区：速度目标 = 切向圆周速度 + 缓慢内旋
          //    内旋使其旋转数圈后坠入吸收区被吞噬，形成持续吸积的流动态
          const desiredVr = -config.driftInward;
          const desiredVt = config.orbitSpeed;
          const desiredVx = desiredVr * nx + desiredVt * tx;
          const desiredVy = desiredVr * ny + desiredVt * ty;
          this.vx += (desiredVx - this.vx) * config.orbitAlign * timeScale;
          this.vy += (desiredVy - this.vy) * config.orbitAlign * timeScale;
        } else {
          // ③ 偏转区：平方反比引力，粒子轨迹向鼠标弯曲（飞掠偏移，不捕获）
          const a = config.deflectGravity / r2;
          this.vx += nx * a * timeScale;
          this.vy += ny * a * timeScale;
        }
      }
    }

    // 速度上限
    const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    if (speed > config.maxSpeed) {
      const s = config.maxSpeed / speed;
      this.vx *= s;
      this.vy *= s;
    }

    // ④ 自由区（引力影响外）：维持左→右基础漂移
    if (!captured) {
      const targetVy =
        Math.sin(this.y * config.driftFreq + this.phase + elapsed * 0.0008) *
        config.driftAmp;
      this.vx += (this.baseSpeed - this.vx) * (1 - config.damping);
      this.vy += (targetVy - this.vy) * (1 - config.damping);
    }

    this.x += this.vx * timeScale;
    this.y += this.vy * timeScale;

    this.prevX = prevX;
    this.prevY = prevY;
  }

  draw(ctx) {
    ctx.strokeStyle = `rgba(255,255,255,${this.config.trailOpacity})`;
    ctx.lineWidth = this.config.lineWidth;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(this.prevX, this.prevY);
    ctx.lineTo(this.x, this.y);
    ctx.stroke();

    ctx.fillStyle = `rgba(255,255,255,${this.config.headOpacity})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.config.headSize, 0, Math.PI * 2);
    ctx.fill();
  }

  isDead() {
    return (
      this.x > this.W + 120 ||
      this.x < -120 ||
      this.y < -120 ||
      this.y > this.H + 120
    );
  }
}

// 获取每日最新壁纸
async function fetchDailyUrl() {
  try {
    const res = await window.services?.httpGet?.(BING_API);
    if (res) {
      const data = typeof res === "string" ? JSON.parse(res) : res;
      const img = data.images?.[0]?.url;
      if (img) return "https://www.bing.com" + img;
    }
  } catch {}
  return null;
}

// 随机壁纸
async function fetchRandomUrl() {
  try {
    const url = await window.services?.fetchRandomBingUrl?.();
    if (url) return url;
  } catch {}
  return BING_RANDOM_PROXY + "&_=" + Date.now();
}

export default function Background({
  settings,
  bingRefreshKey,
  updateBackground,
}) {
  const { background } = settings;
  const mode = background.bingMode || "daily";
  const [bingUrl, setBingUrl] = useState(background.bingUrl || "");
  const [localDataUri, setLocalDataUri] = useState("");
  const saveTimerRef = useRef(null);
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const particlesRef = useRef([]);
  const configRef = useRef(PARTICLE_DEFAULTS);
  const pointerRef = useRef({ x: -1e4, y: -1e4, active: false });
  const sizeRef = useRef({ W: 0, H: 0, dpr: 1 });

  // 保存 bingUrl 到 DB（防抖）
  const saveBingUrl = (url) => {
    setBingUrl(url);
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      updateBackground?.({ bingUrl: url });
    }, 500);
  };

  // 本地图片：从文件路径读取为 data URI
  useEffect(() => {
    if (background.type !== "local" || !background.value) {
      setLocalDataUri("");
      return;
    }
    if (background.value.startsWith("data:")) {
      setLocalDataUri(background.value);
      return;
    }
    if (background.value.startsWith("http")) {
      setLocalDataUri(background.value);
      return;
    }
    const uri = window.services?.readFileAsDataUri?.(background.value);
    if (uri) setLocalDataUri(uri);
    else setLocalDataUri("");
  }, [background.type, background.value]);

  // 必应壁纸逻辑
  useEffect(() => {
    if (background.type !== "bing") return;
    const isManualRefresh = bingRefreshKey > 0;

    if (mode === "random") {
      if (bingUrl && !isManualRefresh) return;
      fetchRandomUrl().then((url) => {
        if (url) saveBingUrl(url);
      });
      return;
    }

    if (bingUrl && !isManualRefresh) return;
    fetchDailyUrl().then((url) => {
      if (url) saveBingUrl(url);
    });
  }, [background.type, mode, bingRefreshKey]);

  // 每日模式：每天自动刷新一次
  useEffect(() => {
    if (background.type !== "bing" || mode !== "daily") return;
    const timer = setInterval(() => {
      fetchDailyUrl().then((url) => {
        if (url) saveBingUrl(url);
      });
    }, 86400000);
    return () => clearInterval(timer);
  }, [background.type, mode]);

  // ---- 粒子动画 ----
  const initParticles = useCallback(() => {
    const { W, H, dpr } = sizeRef.current;
    const canvas = canvasRef.current;
    if (!canvas || W <= 0 || H <= 0) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    particlesRef.current = Array.from(
      { length: configRef.current.count },
      () => new Particle(configRef.current, W, H),
    );
  }, []);

  useEffect(() => {
    if (background.type !== 'effect') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });

    let pointerInit = false;
    const resize = () => {
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      const W = Math.max(1, Math.floor(window.innerWidth));
      const H = Math.max(1, Math.floor(window.innerHeight));
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      sizeRef.current = { W, H, dpr };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!pointerInit) {
        pointerRef.current = { x: W / 2, y: H / 2, active: true };
        pointerInit = true;
      }
    };

    resize();
    initParticles();

    let lastTime = 0;
    let rafId = null;

    const animate = (timestamp) => {
      lastTime = lastTime || timestamp;
      const dt = clamp(timestamp - lastTime, 6, 28);
      lastTime = timestamp;
      const elapsed = timestamp;

      const { W, H, dpr } = sizeRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = `rgba(0,0,0,${configRef.current.fade})`;
      ctx.fillRect(0, 0, W, H);

      const particles = particlesRef.current;
      const pointer = pointerRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.update(dt, elapsed, pointer);
        // 坠入吸收区的粒子被吞噬，重生于左侧重新流入
        if (p.absorbed) {
          p.absorbed = false;
          p.reset(false);
          continue;
        }
        p.draw(ctx);
        if (p.isDead()) p.reset(false);
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    animRef.current = { rafId };

    const onPointerMove = (e) => {
      pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    };
    const onResize = () => {
      resize();
      initParticles();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
    };
  }, [background.type, initParticles]);

  const bgStyle = useMemo(() => {
    const style = { position: "fixed", inset: 0, zIndex: 0 };

    switch (background.type) {
      case "bing":
        if (bingUrl) {
          style.backgroundImage = `url(${bingUrl})`;
          style.backgroundSize = "cover";
          style.backgroundPosition = "center";
        }
        break;
      case "local":
        if (localDataUri) {
          style.backgroundImage = `url(${localDataUri})`;
          style.backgroundSize = "cover";
          style.backgroundPosition = "center";
        }
        break;
      case "collected":
        if (background.value) {
          style.backgroundImage = `url(${background.value})`;
          style.backgroundSize = "cover";
          style.backgroundPosition = "center";
        }
        break;
      case "solid":
        style.backgroundColor = background.value;
        break;
      case "gradient": {
        const dir = background.direction ?? 90;
        style.background = `linear-gradient(${dir}deg, ${background.value})`;
        break;
      }
      default: {
        const dir = background.direction ?? 90;
        style.background = `linear-gradient(${dir}deg, ${background.value})`;
      }
    }
    return style;
  }, [
    background.type,
    background.value,
    background.direction,
    bingUrl,
    localDataUri,
  ]);

  const blurStyle = useMemo(
    () => ({
      position: "fixed",
      inset: 0,
      zIndex: 0,
      backdropFilter: `blur(${background.blur}px)`,
      WebkitBackdropFilter: `blur(${background.blur}px)`,
      pointerEvents: "none",
    }),
    [background.blur],
  );

  const darknessStyle = useMemo(
    () => ({
      position: "fixed",
      inset: 0,
      zIndex: 1,
      backgroundColor: `rgba(0, 0, 0, ${background.darkness / 100})`,
      pointerEvents: "none",
    }),
    [background.darkness],
  );

  // 特效模式
  if (background.type === 'effect') {
    const effectType = background.effectType || 'blackhole';

    if (effectType === 'galaxy') {
      return (
        <>
          <GalaxyEffect config={background.effectConfig || {}} />
          {background.blur > 0 && <div style={blurStyle} />}
          {background.darkness > 0 && <div style={darknessStyle} />}
        </>
      );
    }

    // 默认：粒子黑洞
    return (
      <>
        <canvas
          ref={canvasRef}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 0,
            pointerEvents: "none",
            background: "#000",
          }}
        />
        {background.blur > 0 && <div style={blurStyle} />}
        {background.darkness > 0 && <div style={darknessStyle} />}
      </>
    );
  }

  return (
    <div style={bgStyle}>
      {background.blur > 0 && <div style={blurStyle} />}
      {background.darkness > 0 && <div style={darknessStyle} />}
    </div>
  );
}
