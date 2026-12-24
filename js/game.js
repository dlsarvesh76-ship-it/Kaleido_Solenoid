/* Kaleido Solenoid – Core Canvas Game Engine & UI Controller */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'kaleido_solenoid_save_v1';
  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;

  const STATE = {
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY'
  };

  /** Normalizes an angle in degrees to (-180, 180]. */
  function normalizeDeg(deg) {
    let d = deg % 360;
    if (d > 180) d -= 360;
    if (d <= -180) d += 360;
    return d;
  }

  /** Clamps a numeric value between min and max. */
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  /** Formats seconds as MM:SS. */
  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  class KaleidoGame {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.levels = global.KALEIDO_LEVELS || [];
      this.audio = global.KaleidoAudio;

      this.state = STATE.MENU;
      this.activeOverlay = 'screenMenu';

      this.saveData = this._loadSave();
      this.audio.setSfx(this.saveData.sfx);
      this.audio.setMusic(this.saveData.music);

      // Canvas metrics
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.cx = this.width / 2;
      this.cy = this.height / 2;
      this.roseRadius = 250;

      // Starfield & ambient particles
      this.stars = this._createStars(140);
      this.particles = [];
      this.floatingTexts = [];
      this.solenoidArcs = [];

      // Active level runtime state
      this.currentLevelIndex = 0;
      this.levelConfig = null;
      this.shards = [];
      this.targets = [];
      this.barriers = [];
      this.pulses = [];
      this.selectedShardIndex = 0;
      this.nextTargetOrder = 1;

      this.score = 0;
      this.totalRunScore = 0;
      this.timeLeft = 0;
      this.elapsedTime = 0;
      this.energy = 100;
      this.maxEnergy = 100;
      this.lives = 3;
      this.axesRotation = 0;

      this.currentTide = 'CALM';
      this.tideTimer = 0;
      this.tideFlowPhase = 0;
      this.screenShake = 0;
      this.globalAnimTime = 0;

      // Input state
      this.keysHeld = new Set();
      this.dragMode = null; // 'move' | 'rotate'
      this.dragShardIndex = -1;
      this.lastFrameTime = performance.now();

      this._bindDOM();
      this._bindEvents();
      this._resize();
      this._syncSettingsUI();
      this._renderLevelsGrid();
      this._updateMenuProgress();

      requestAnimationFrame((t) => this._loop(t));
    }

    _loadSave() {
      const defaults = {
        unlockedLevel: 1,
        completedLevels: {},
        highScores: {},
        sfx: true,
        music: true,
        showGuide: true
      };
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return {
          ...defaults,
          ...parsed,
          completedLevels: parsed.completedLevels || {},
          highScores: parsed.highScores || {}
        };
      } catch {
        return defaults;
      }
    }

    _writeSave() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.saveData));
      } catch {
        // Ignore storage quota errors
      }
    }

    _createStars(count) {
      const stars = [];
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random(),
          y: Math.random(),
          size: Math.random() * 1.8 + 0.5,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 1.5 + 0.5
        });
      }
      return stars;
    }

    _bindDOM() {
      this.el = {
        hud: document.getElementById('hud'),
        actionBar: document.getElementById('actionBar'),
        hudLevel: document.getElementById('hudLevel'),
        hudLevelName: document.getElementById('hudLevelName'),
        hudScore: document.getElementById('hudScore'),
        hudTime: document.getElementById('hudTime'),
        hudEnergyText: document.getElementById('hudEnergyText'),
        hudEnergyFill: document.getElementById('hudEnergyFill'),
        hudTide: document.getElementById('hudTide'),
        hudTideTimer: document.getElementById('hudTideTimer'),
        hudTargets: document.getElementById('hudTargets'),
        hudLives: document.getElementById('hudLives'),
        levelHintBanner: document.getElementById('levelHintBanner'),
        menuProgressText: document.getElementById('menuProgressText'),
        levelsGrid: document.getElementById('levelsGrid'),
        btnMenuSound: document.getElementById('btnMenuSound'),
        btnHudSound: document.getElementById('btnHudSound'),
        btnToggleSfx: document.getElementById('btnToggleSfx'),
        btnToggleMusic: document.getElementById('btnToggleMusic'),
        btnToggleGuide: document.getElementById('btnToggleGuide'),
        pauseLevelInfo: document.getElementById('pauseLevelInfo'),
        completeLevelName: document.getElementById('completeLevelName'),
        completeScore: document.getElementById('completeScore'),
        completeTime: document.getElementById('completeTime'),
        gameOverReason: document.getElementById('gameOverReason'),
        victoryScore: document.getElementById('victoryScore'),
        victoryLevelsGrid: document.getElementById('victoryLevelsGrid')
      };
    }

    _bindEvents() {
      window.addEventListener('resize', () => this._resize());

      // Menu buttons
      document.getElementById('btnPlay').addEventListener('click', () => {
        this.audio.init();
        if (this.saveData.music) this.audio.startMusic();
        const startIdx = clamp(this.saveData.unlockedLevel - 1, 0, this.levels.length - 1);
        this.startLevel(startIdx);
      });

      document.getElementById('btnLevelSelect').addEventListener('click', () => {
        this._renderLevelsGrid();
        this._showOverlay('screenLevels');
      });
      document.getElementById('btnLevelsBack').addEventListener('click', () => this._showOverlay('screenMenu'));

      document.getElementById('btnInstructions').addEventListener('click', () => this._showOverlay('screenInstructions'));
      document.getElementById('btnInstrBack').addEventListener('click', () => this._showOverlay('screenMenu'));

      document.getElementById('btnSettings').addEventListener('click', () => this._showOverlay('screenSettings'));
      document.getElementById('btnSettingsBack').addEventListener('click', () => this._showOverlay('screenMenu'));

      document.getElementById('btnMenuSound').addEventListener('click', () => this._toggleAllSound());
      document.getElementById('btnHudSound').addEventListener('click', () => this._toggleAllSound());

      // Settings toggles
      this.el.btnToggleSfx.addEventListener('click', () => {
        this.saveData.sfx = !this.saveData.sfx;
        this.audio.setSfx(this.saveData.sfx);
        this._writeSave();
        this._syncSettingsUI();
      });

      this.el.btnToggleMusic.addEventListener('click', () => {
        this.saveData.music = !this.saveData.music;
        this.audio.setMusic(this.saveData.music);
        this._writeSave();
        this._syncSettingsUI();
      });

      this.el.btnToggleGuide.addEventListener('click', () => {
        this.saveData.showGuide = !this.saveData.showGuide;
        this._writeSave();
        this._syncSettingsUI();
      });

      document.getElementById('btnResetProgress').addEventListener('click', () => {
        this.saveData.unlockedLevel = 1;
        this.saveData.completedLevels = {};
        this.saveData.highScores = {};
        this._writeSave();
        this._renderLevelsGrid();
        this._updateMenuProgress();
      });

      // HUD & Action Bar buttons
      document.getElementById('btnHudPause').addEventListener('click', () => this.togglePause());
      document.getElementById('btnHudRestart').addEventListener('click', () => this.restartLevel());
      document.getElementById('btnFirePulse').addEventListener('click', () => this.firePulse());

      document.getElementById('btnPrevShard').addEventListener('click', () => this._cycleShard(-1));
      document.getElementById('btnNextShard').addEventListener('click', () => this._cycleShard(1));
      document.getElementById('btnRotateLeft').addEventListener('click', () => this._nudgeSelected(-8, 0));
      document.getElementById('btnRotateRight').addEventListener('click', () => this._nudgeSelected(8, 0));
      document.getElementById('btnMoveIn').addEventListener('click', () => this._nudgeSelected(0, -0.05));
      document.getElementById('btnMoveOut').addEventListener('click', () => this._nudgeSelected(0, 0.05));

      // Pause / Complete / GameOver / Victory buttons
      document.getElementById('btnResume').addEventListener('click', () => this.togglePause());
      document.getElementById('btnPauseRestart').addEventListener('click', () => this.restartLevel());
      document.getElementById('btnPauseMenu').addEventListener('click', () => this.returnToMenu());

      document.getElementById('btnNextLevel').addEventListener('click', () => this.nextLevel());
      document.getElementById('btnReplayLevel').addEventListener('click', () => this.restartLevel());
      document.getElementById('btnCompleteMenu').addEventListener('click', () => this.returnToMenu());

      document.getElementById('btnRetry').addEventListener('click', () => this.restartLevel());
      document.getElementById('btnGameOverMenu').addEventListener('click', () => this.returnToMenu());

      document.getElementById('btnVictoryReplay').addEventListener('click', () => this.startLevel(0));
      document.getElementById('btnVictoryMenu').addEventListener('click', () => this.returnToMenu());

      // Keyboard input
      window.addEventListener('keydown', (e) => this._onKeyDown(e));
      window.addEventListener('keyup', (e) => this.keysHeld.delete(e.code));

      // Pointer (Mouse + Touch) on Canvas
      this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
      window.addEventListener('pointermove', (e) => this._onPointerMove(e));
      window.addEventListener('pointerup', () => this._onPointerUp());
      this.canvas.addEventListener('wheel', (e) => this._onWheel(e), { passive: false });
    }

    _resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      this.cx = this.width / 2;
      const topPad = 68;
      const bottomPad = 95;
      const availH = Math.max(240, this.height - topPad - bottomPad);
      this.cy = topPad + availH / 2;
      this.roseRadius = Math.min(this.width * 0.41, availH * 0.47, 300);
    }

    _toggleAllSound() {
      const next = !(this.saveData.sfx || this.saveData.music);
      this.saveData.sfx = next;
      this.saveData.music = next;
      this.audio.setSfx(next);
      this.audio.setMusic(next);
      this._writeSave();
      this._syncSettingsUI();
    }

    _syncSettingsUI() {
      const anyOn = this.saveData.sfx || this.saveData.music;
      this.el.btnMenuSound.textContent = `SOUND: ${anyOn ? 'ON' : 'OFF'}`;
      this.el.btnHudSound.textContent = anyOn ? '🔊' : '🔇';
      this.el.btnToggleSfx.textContent = this.saveData.sfx ? 'ON' : 'OFF';
      this.el.btnToggleMusic.textContent = this.saveData.music ? 'ON' : 'OFF';
      this.el.btnToggleGuide.textContent = this.saveData.showGuide ? 'ON' : 'OFF';
    }

    _updateMenuProgress() {
      const completedCount = Object.keys(this.saveData.completedLevels).length;
      this.el.menuProgressText.textContent = `Unlocked: ${this.saveData.unlockedLevel} / ${this.levels.length} • Cleared: ${completedCount}`;
    }

    _showOverlay(id) {
      document.querySelectorAll('.overlay').forEach((el) => el.classList.remove('active'));
      if (id) {
        const target = document.getElementById(id);
        if (target) target.classList.add('active');
      }
      this.activeOverlay = id;
    }

    _renderLevelsGrid() {
      this.el.levelsGrid.innerHTML = '';
      this.levels.forEach((lvl, idx) => {
        const unlocked = lvl.id <= this.saveData.unlockedLevel;
        const completed = Boolean(this.saveData.completedLevels[lvl.id]);
        const best = this.saveData.highScores[lvl.id] || 0;

        const card = document.createElement('button');
        card.className = `level-card${unlocked ? '' : ' locked'}${completed ? ' completed' : ''}`;
        card.disabled = !unlocked;
        card.innerHTML = `
          <span class="level-tier">${lvl.tier || 'Sector'}</span>
          <span class="level-num">${unlocked ? lvl.id : '🔒'}</span>
          <span class="level-title">${lvl.name}</span>
          <span class="level-meta">${completed ? `★ Best ${best}` : lvl.subtitle}</span>
        `;
        if (unlocked) {
          card.addEventListener('click', () => {
            this.audio.init();
            if (this.saveData.music) this.audio.startMusic();
            this.startLevel(idx);
          });
        }
        this.el.levelsGrid.appendChild(card);
      });
    }

    // ================= LEVEL LIFECYCLE =================
    /** Initializes and starts the level at the given 0-based index. */
    startLevel(index) {
      if (index < 0 || index >= this.levels.length) return;
      this.currentLevelIndex = index;
      const cfg = this.levels[index];
      this.levelConfig = cfg;

      this.shards = cfg.shards.map((s) => ({
        ...s,
        r: s.r,
        angle: s.angle,
        aimAngle: s.aimAngle,
        pulseFlash: 0
      }));
      this.selectedShardIndex = 0;

      this.targets = cfg.targets.map((t) => ({
        ...t,
        angle: t.angle,
        activated: false,
        hitFlash: 0,
        radius: 0.068
      }));
      this.nextTargetOrder = 1;

      this.barriers = cfg.barriers.map((b) => ({ ...b }));
      this.pulses = [];
      this.particles = [];
      this.floatingTexts = [];
      this.solenoidArcs = [];

      this.score = 0;
      this.timeLeft = cfg.timeLimit;
      this.elapsedTime = 0;
      this.maxEnergy = cfg.maxEnergy;
      this.energy = cfg.maxEnergy;
      this.lives = cfg.lives;
      this.axesRotation = 0;

      if (cfg.tideMode === 'ALTERNATING') {
        this.currentTide = 'EBB';
        this.tideTimer = cfg.tideInterval;
      } else {
        this.currentTide = cfg.tideMode;
        this.tideTimer = 0;
      }

      this.state = STATE.PLAYING;
      this._showOverlay(null);
      this.el.hud.classList.remove('hidden');
      this.el.actionBar.classList.remove('hidden');
      this.el.levelHintBanner.textContent = cfg.hint;

      this._updateHUD();
    }

    /** Restarts the currently active level. */
    restartLevel() {
      this.startLevel(this.currentLevelIndex);
    }

    /** Advances to the next level or triggers final victory. */
    nextLevel() {
      if (this.currentLevelIndex + 1 < this.levels.length) {
        this.startLevel(this.currentLevelIndex + 1);
      } else {
        this._triggerVictory();
      }
    }

    /** Toggles between PLAYING and PAUSED states. */
    togglePause() {
      if (this.state === STATE.PLAYING) {
        this.state = STATE.PAUSED;
        this.el.pauseLevelInfo.textContent = `Level ${this.levelConfig.id} – ${this.levelConfig.name}`;
        this._showOverlay('screenPause');
      } else if (this.state === STATE.PAUSED) {
        this.state = STATE.PLAYING;
        this._showOverlay(null);
      }
    }

    /** Exits gameplay and returns to the main menu overlay. */
    returnToMenu() {
      this.state = STATE.MENU;
      this.el.hud.classList.add('hidden');
      this.el.actionBar.classList.add('hidden');
      this._updateMenuProgress();
      this._showOverlay('screenMenu');
    }

    _triggerLevelComplete() {
      this.state = STATE.LEVEL_COMPLETE;
      const timeBonus = Math.round(this.timeLeft * 12);
      const energyBonus = Math.round(this.energy * 5);
      this.score += timeBonus + energyBonus;
      this.totalRunScore += this.score;

      const lvlId = this.levelConfig.id;
      this.saveData.completedLevels[lvlId] = true;
      this.saveData.highScores[lvlId] = Math.max(this.saveData.highScores[lvlId] || 0, this.score);
      if (lvlId >= this.saveData.unlockedLevel && lvlId < this.levels.length) {
        this.saveData.unlockedLevel = lvlId + 1;
      }
      this._writeSave();

      if (lvlId === this.levels.length) {
        this._triggerVictory();
        return;
      }

      this.audio.playLevelComplete();
      this.el.completeLevelName.textContent = `Level ${lvlId} – ${this.levelConfig.name}`;
      this.el.completeScore.textContent = this.score;
      this.el.completeTime.textContent = formatTime(this.elapsedTime);
      this._showOverlay('screenComplete');
    }

    _triggerVictory() {
      this.state = STATE.VICTORY;
      this.audio.playVictory();
      const totalBest = Object.values(this.saveData.highScores).reduce((a, b) => a + b, 0);
      this.el.victoryScore.textContent = Math.max(totalBest, this.totalRunScore);

      this.el.victoryLevelsGrid.innerHTML = '';
      this.levels.forEach((lvl) => {
        const chip = document.createElement('div');
        chip.className = 'victory-lvl-chip';
        chip.textContent = `✓ ${lvl.id}. ${lvl.name}`;
        this.el.victoryLevelsGrid.appendChild(chip);
      });

      this._showOverlay('screenVictory');
    }

    _triggerGameOver(reason) {
      this.state = STATE.GAME_OVER;
      this.audio.playGameOver();
      this.el.gameOverReason.textContent = reason;
      this._showOverlay('screenGameOver');
    }

    // ================= INPUT HANDLING =================
    /** Handles global keyboard shortcuts and held movement keys. */
    _onKeyDown(e) {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keysHeld.add(e.code);

      if (e.code === 'Enter') {
        if (this.state === STATE.MENU && this.activeOverlay === 'screenMenu') {
          document.getElementById('btnPlay').click();
        } else if (this.state === STATE.LEVEL_COMPLETE) {
          this.nextLevel();
        } else if (this.state === STATE.GAME_OVER) {
          this.restartLevel();
        }
        return;
      }

      if (e.code === 'Escape') {
        if (this.state === STATE.PLAYING || this.state === STATE.PAUSED || this.state === STATE.GAME_OVER || this.state === STATE.LEVEL_COMPLETE) {
          this.returnToMenu();
        } else if (this.activeOverlay && this.activeOverlay !== 'screenMenu') {
          this._showOverlay('screenMenu');
        }
        return;
      }

      if (e.code === 'KeyP') {
        if (this.state === STATE.PLAYING || this.state === STATE.PAUSED) {
          this.togglePause();
        }
        return;
      }

      if (e.code === 'KeyR') {
        if (this.state === STATE.PLAYING || this.state === STATE.PAUSED || this.state === STATE.GAME_OVER || this.state === STATE.LEVEL_COMPLETE) {
          this.restartLevel();
        }
        return;
      }

      if (e.code === 'KeyM') {
        this._toggleAllSound();
        return;
      }

      if (this.state !== STATE.PLAYING) return;

      if (e.code === 'Space') {
        this.firePulse();
      } else if (e.code === 'Tab') {
        e.preventDefault();
        this._cycleShard(1);
      }
    }

    _cycleShard(dir) {
      if (this.state !== STATE.PLAYING || this.shards.length === 0) return;
      this.selectedShardIndex = (this.selectedShardIndex + dir + this.shards.length) % this.shards.length;
      this.audio.playShardSelect();
    }

    _nudgeSelected(dAngle, dR) {
      if (this.state !== STATE.PLAYING || this.shards.length === 0) return;
      const s = this.shards[this.selectedShardIndex];
      if (s.rotatable && dAngle !== 0) {
        s.aimAngle = normalizeDeg(s.aimAngle + dAngle);
      }
      if (s.movable && dR !== 0) {
        s.r = clamp(s.r + dR, 0.24, 0.86);
      }
      this.audio.playShardMove();
    }

    _getShardScreenPos(shard) {
      const rad = shard.angle * DEG2RAD;
      return {
        x: this.cx + Math.cos(rad) * shard.r * this.roseRadius,
        y: this.cy + Math.sin(rad) * shard.r * this.roseRadius
      };
    }

    _getRotateHandlePos(shard) {
      const pos = this._getShardScreenPos(shard);
      const aimRad = shard.aimAngle * DEG2RAD;
      const dist = 0.12 * this.roseRadius;
      return {
        x: pos.x + Math.cos(aimRad) * dist,
        y: pos.y + Math.sin(aimRad) * dist
      };
    }

    /** Selects a shard or initiates drag/rotation on pointer down. */
    _onPointerDown(e) {
      if (this.state !== STATE.PLAYING) return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      // Check rotation handle of currently selected shard first
      const sel = this.shards[this.selectedShardIndex];
      if (sel && sel.rotatable) {
        const h = this._getRotateHandlePos(sel);
        if (Math.hypot(px - h.x, py - h.y) <= 18) {
          this.dragMode = 'rotate';
          this.dragShardIndex = this.selectedShardIndex;
          return;
        }
      }

      // Check shard bodies
      for (let i = this.shards.length - 1; i >= 0; i--) {
        const pos = this._getShardScreenPos(this.shards[i]);
        if (Math.hypot(px - pos.x, py - pos.y) <= 26) {
          this.selectedShardIndex = i;
          this.dragShardIndex = i;
          this.dragMode = e.shiftKey ? 'rotate' : 'move';
          this.audio.playShardSelect();
          return;
        }
      }
    }

    /** Updates shard position or aim angle while dragging. */
    _onPointerMove(e) {
      if (this.state !== STATE.PLAYING || !this.dragMode || this.dragShardIndex < 0) return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const shard = this.shards[this.dragShardIndex];

      if (this.dragMode === 'rotate' && shard.rotatable) {
        const pos = this._getShardScreenPos(shard);
        shard.aimAngle = normalizeDeg(Math.atan2(py - pos.y, px - pos.x) * RAD2DEG);
      } else if (this.dragMode === 'move' && shard.movable) {
        const dx = px - this.cx;
        const dy = py - this.cy;
        const distNorm = Math.hypot(dx, dy) / this.roseRadius;
        shard.r = clamp(distNorm, 0.24, 0.86);
        shard.angle = normalizeDeg(Math.atan2(dy, dx) * RAD2DEG);
      }
    }

    _onPointerUp() {
      this.dragMode = null;
      this.dragShardIndex = -1;
    }

    /** Rotates the selected shard on mouse wheel scroll. */
    _onWheel(e) {
      if (this.state !== STATE.PLAYING || this.shards.length === 0) return;
      e.preventDefault();
      const shard = this.shards[this.selectedShardIndex];
      if (shard && shard.rotatable) {
        const delta = e.deltaY > 0 ? 5 : -5;
        shard.aimAngle = normalizeDeg(shard.aimAngle + delta);
      }
    }

    // ================= SOLENOID PULSE MECHANIC =================
    /** Fires a solenoid energy pulse from the currently selected shard. */
    firePulse() {
      if (this.state !== STATE.PLAYING || this.shards.length === 0) return;
      const cost = this.levelConfig.pulseCost;
      if (this.energy < cost) {
        this._triggerGameOver('Not enough Solenoid Energy remaining to fire a pulse.');
        return;
      }

      this.energy = Math.max(0, this.energy - cost);
      const shard = this.shards[this.selectedShardIndex];
      shard.pulseFlash = 1.0;

      const startPos = this._getShardScreenPos(shard);
      // Visual solenoid tether arc from center to selected shard
      this.solenoidArcs.push({
        x1: this.cx,
        y1: this.cy,
        x2: startPos.x,
        y2: startPos.y,
        life: 0.25,
        color: shard.color
      });

      const aimRad = shard.aimAngle * DEG2RAD;
      const speed = 0.95; // normalized R per second

      this.pulses.push({
        xNorm: Math.cos(shard.angle * DEG2RAD) * shard.r,
        yNorm: Math.sin(shard.angle * DEG2RAD) * shard.r,
        vx: Math.cos(aimRad) * speed,
        vy: Math.sin(aimRad) * speed,
        lastShardId: shard.id,
        bounceCooldown: 0.14,
        bounces: 0,
        color: shard.color,
        trail: []
      });

      this.audio.playPulse();
      this._spawnParticles(startPos.x, startPos.y, shard.color, 12);
      this._updateHUD();
    }

    _spawnParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0.4 + Math.random() * 0.45,
          maxLife: 0.85,
          size: 2 + Math.random() * 3,
          color
        });
      }
    }

    _addFloatingText(x, y, text, color) {
      this.floatingTexts.push({ x, y, text, color, life: 1.1 });
    }

    _handlePulseError(px, py, message, loseLife) {
      this.audio.playError();
      this.screenShake = 0.25;
      this._spawnParticles(px, py, '#ef4444', 18);
      this._addFloatingText(px, py - 12, message, '#fca5a5');

      this.energy = Math.max(0, this.energy - this.levelConfig.errorPenalty);
      if (loseLife) {
        this.lives = Math.max(0, this.lives - 1);
      }

      this._updateHUD();

      if (this.lives <= 0) {
        this._triggerGameOver('All Solenoid Lives lost due to incorrect activations.');
      } else if (this.energy <= 0 && this.nextTargetOrder <= this.targets.length) {
        this._triggerGameOver('Solenoid Energy depleted before unlocking all targets.');
      }
    }

    // ================= UPDATE LOOP =================
    _loop(now) {
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;
      this.globalAnimTime += dt;

      if (this.state === STATE.PLAYING) {
        this._updatePlaying(dt);
      } else {
        this._updateAmbient(dt);
      }

      this._render();
      requestAnimationFrame((t) => this._loop(t));
    }

    _updateAmbient(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }

    /** Advances timers, tides, pulses, and collision checks during gameplay. */
    _updatePlaying(dt) {
      const cfg = this.levelConfig;

      // Held keyboard continuous shard adjustments
      const sel = this.shards[this.selectedShardIndex];
      if (sel) {
        const rotSpeed = 135; // deg/sec
        const moveSpeed = 0.42; // R/sec
        if (this.keysHeld.has('ArrowLeft') && sel.rotatable) {
          sel.aimAngle = normalizeDeg(sel.aimAngle - rotSpeed * dt);
        }
        if (this.keysHeld.has('ArrowRight') && sel.rotatable) {
          sel.aimAngle = normalizeDeg(sel.aimAngle + rotSpeed * dt);
        }
        if (this.keysHeld.has('ArrowUp') && sel.movable) {
          sel.r = clamp(sel.r + moveSpeed * dt, 0.24, 0.86);
        }
        if (this.keysHeld.has('ArrowDown') && sel.movable) {
          sel.r = clamp(sel.r - moveSpeed * dt, 0.24, 0.86);
        }
      }

      // Timer
      this.timeLeft -= dt;
      this.elapsedTime += dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this._updateHUD();
        this._triggerGameOver('Time expired before completing the rose window.');
        return;
      }

      // Tide reversal
      if (cfg.tideMode === 'ALTERNATING' && cfg.tideInterval > 0) {
        this.tideTimer -= dt;
        if (this.tideTimer <= 0) {
          this.tideTimer = cfg.tideInterval;
          this.currentTide = this.currentTide === 'EBB' ? 'FLOOD' : 'EBB';
          this.audio.playTideShift(this.currentTide === 'FLOOD');
          this._addFloatingText(
            this.cx,
            this.cy - this.roseRadius - 14,
            `TIDE SHIFT: ${this.currentTide}`,
            this.currentTide === 'EBB' ? '#38bdf8' : '#f472b6'
          );
        }
      }

      if (this.currentTide === 'EBB') this.tideFlowPhase += dt * 0.9;
      else if (this.currentTide === 'FLOOD') this.tideFlowPhase -= dt * 0.9;

      // Rotating symmetry axes & orbiting targets/obstacles
      if (cfg.axesRotateSpeed) {
        this.axesRotation = (this.axesRotation + cfg.axesRotateSpeed * dt) % 360;
      }

      for (const t of this.targets) {
        if (t.orbitSpeed) {
          t.angle = normalizeDeg(t.angle + t.orbitSpeed * dt);
        }
        if (t.hitFlash > 0) t.hitFlash = Math.max(0, t.hitFlash - dt * 2.5);
      }

      for (const b of this.barriers) {
        if (b.type === 'moving_block' && b.orbitSpeed) {
          b.angle = normalizeDeg(b.angle + b.orbitSpeed * dt);
        }
      }

      for (const s of this.shards) {
        if (s.pulseFlash > 0) s.pulseFlash = Math.max(0, s.pulseFlash - dt * 3);
      }

      // Update pulses
      const tideSign = this.currentTide === 'EBB' ? 1 : this.currentTide === 'FLOOD' ? -1 : 0;
      const tideTurn = tideSign * cfg.tideStrength;

      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        if (p.bounceCooldown > 0) p.bounceCooldown -= dt;

        // Apply Ebb / Flood angular drift
        if (tideTurn !== 0) {
          const dTheta = tideTurn * dt;
          const cos = Math.cos(dTheta);
          const sin = Math.sin(dTheta);
          const nvx = p.vx * cos - p.vy * sin;
          const nvy = p.vx * sin + p.vy * cos;
          p.vx = nvx;
          p.vy = nvy;
        }

        const prevX = p.xNorm;
        const prevY = p.yNorm;
        p.xNorm += p.vx * dt;
        p.yNorm += p.vy * dt;

        p.trail.push({ x: p.xNorm, y: p.yNorm });
        if (p.trail.length > 18) p.trail.shift();

        const screenX = this.cx + p.xNorm * this.roseRadius;
        const screenY = this.cy + p.yNorm * this.roseRadius;

        // 1. Check Pin-Lock Targets
        let consumed = false;
        for (const t of this.targets) {
          if (t.activated) continue;
          const tx = Math.cos(t.angle * DEG2RAD) * t.r;
          const ty = Math.sin(t.angle * DEG2RAD) * t.r;
          if (Math.hypot(p.xNorm - tx, p.yNorm - ty) <= t.radius + 0.025) {
            if (t.order === this.nextTargetOrder) {
              t.activated = true;
              t.hitFlash = 1.0;
              this.audio.playLockSuccess(this.nextTargetOrder - 1);
              this.score += 250 + this.nextTargetOrder * 50;
              this._spawnParticles(
                this.cx + tx * this.roseRadius,
                this.cy + ty * this.roseRadius,
                '#fbbf24',
                24
              );
              this._addFloatingText(
                this.cx + tx * this.roseRadius,
                this.cy + ty * this.roseRadius - 14,
                `LOCK #${t.order} SYNC!`,
                '#fde68a'
              );
              this.nextTargetOrder++;
              this.pulses.splice(i, 1);
              consumed = true;
              this._updateHUD();

              if (this.nextTargetOrder > this.targets.length) {
                this._triggerLevelComplete();
                return;
              }
            } else {
              this.pulses.splice(i, 1);
              consumed = true;
              this._handlePulseError(screenX, screenY, `LOCKED! HIT #${this.nextTargetOrder}`, true);
            }
            break;
          }
        }
        if (consumed) continue;

        // 2. Check Barriers
        if (this._checkBarrierCollision(prevX, prevY, p.xNorm, p.yNorm)) {
          this.pulses.splice(i, 1);
          this._handlePulseError(screenX, screenY, 'BLOCKED!', true);
          continue;
        }

        // 3. Check Mirror / Secondary Shard Bounce
        if (p.bounceCooldown <= 0 && p.bounces < 4) {
          for (const s of this.shards) {
            if (s.id === p.lastShardId) continue;
            const sx = Math.cos(s.angle * DEG2RAD) * s.r;
            const sy = Math.sin(s.angle * DEG2RAD) * s.r;
            if (Math.hypot(p.xNorm - sx, p.yNorm - sy) <= 0.075) {
              const aimRad = s.aimAngle * DEG2RAD;
              const spd = Math.hypot(p.vx, p.vy);
              p.xNorm = sx;
              p.yNorm = sy;
              p.vx = Math.cos(aimRad) * spd;
              p.vy = Math.sin(aimRad) * spd;
              p.lastShardId = s.id;
              p.bounceCooldown = 0.14;
              p.bounces++;
              s.pulseFlash = 1.0;
              this.audio.playBounce();
              this._spawnParticles(this.cx + sx * this.roseRadius, this.cy + sy * this.roseRadius, s.color, 12);
              break;
            }
          }
        }

        // 4. Check Rim Exit
        if (Math.hypot(p.xNorm, p.yNorm) > 1.06) {
          this.pulses.splice(i, 1);
          this._handlePulseError(screenX, screenY, 'MISSED!', false);
          continue;
        }
      }

      // Visual effects updates
      this._updateAmbient(dt);
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        this.floatingTexts[i].y -= 28 * dt;
        this.floatingTexts[i].life -= dt;
        if (this.floatingTexts[i].life <= 0) this.floatingTexts.splice(i, 1);
      }
      for (let i = this.solenoidArcs.length - 1; i >= 0; i--) {
        this.solenoidArcs[i].life -= dt;
        if (this.solenoidArcs[i].life <= 0) this.solenoidArcs.splice(i, 1);
      }
      if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt);

      this._updateHUD();
    }

    /** Returns true if a pulse segment intersects any arc, radial, or moving barrier. */
    _checkBarrierCollision(x1, y1, x2, y2) {
      const rPrev = Math.hypot(x1, y1);
      const rCurr = Math.hypot(x2, y2);
      const angCurr = normalizeDeg(Math.atan2(y2, x2) * RAD2DEG);

      for (const b of this.barriers) {
        if (b.type === 'arc') {
          const crossed = (rPrev <= b.r && rCurr >= b.r) || (rPrev >= b.r && rCurr <= b.r) || Math.abs(rCurr - b.r) < 0.022;
          if (crossed && this._angleInArc(angCurr, b.startAngle, b.endAngle)) {
            return true;
          }
        } else if (b.type === 'radial') {
          if (rCurr >= b.rMin && rCurr <= b.rMax) {
            const diff = Math.abs(normalizeDeg(angCurr - b.angle));
            if (diff < 4.5) return true;
          }
        } else if (b.type === 'moving_block') {
          const bx = Math.cos(b.angle * DEG2RAD) * b.r;
          const by = Math.sin(b.angle * DEG2RAD) * b.r;
          if (Math.hypot(x2 - bx, y2 - by) <= b.size + 0.015) {
            return true;
          }
        }
      }
      return false;
    }

    _angleInArc(angle, start, end) {
      const a = ((angle % 360) + 360) % 360;
      const s = ((start % 360) + 360) % 360;
      const e = ((end % 360) + 360) % 360;
      if (s <= e) return a >= s && a <= e;
      return a >= s || a <= e;
    }

    _updateHUD() {
      if (!this.levelConfig) return;
      this.el.hudLevel.textContent = `${this.levelConfig.id} / ${this.levels.length}`;
      this.el.hudLevelName.textContent = this.levelConfig.name;
      this.el.hudScore.textContent = this.score;
      this.el.hudTime.textContent = formatTime(this.timeLeft);

      const pct = Math.max(0, Math.min(100, (this.energy / this.maxEnergy) * 100));
      this.el.hudEnergyText.textContent = `${Math.ceil(this.energy)} / ${this.maxEnergy}`;
      this.el.hudEnergyFill.style.width = `${pct}%`;

      this.el.hudTide.textContent =
        this.currentTide === 'EBB' ? 'EBB ⟳' : this.currentTide === 'FLOOD' ? 'FLOOD ⟲' : 'CALM';
      this.el.hudTide.className = `hud-value ${
        this.currentTide === 'EBB' ? 'tide-ebb' : this.currentTide === 'FLOOD' ? 'tide-flood' : 'tide-calm'
      }`;

      if (this.levelConfig.tideMode === 'ALTERNATING' && this.levelConfig.tideInterval > 0) {
        this.el.hudTideTimer.style.width = `${(this.tideTimer / this.levelConfig.tideInterval) * 100}%`;
      } else {
        this.el.hudTideTimer.style.width = '0%';
      }

      const done = this.targets.filter((t) => t.activated).length;
      this.el.hudTargets.textContent = `${done} / ${this.targets.length}`;
      this.el.hudLives.textContent = '♥'.repeat(this.lives) + '♡'.repeat(Math.max(0, this.levelConfig.lives - this.lives));
    }

    // ================= RENDERING =================
    /** Main canvas render pass for background, rose window, entities, and effects. */
    _render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.clearRect(0, 0, this.width, this.height);

      // Background Starfield
      this._renderSpaceBackground(ctx);

      if (this.screenShake > 0) {
        const mag = this.screenShake * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      if (this.state === STATE.VICTORY) {
        this._renderVictoryKaleidoscope(ctx);
      } else if (this.levelConfig && (this.state === STATE.PLAYING || this.state === STATE.PAUSED || this.state === STATE.LEVEL_COMPLETE || this.state === STATE.GAME_OVER)) {
        this._renderRoseWindow(ctx);
        this._renderTideCurrents(ctx);
        this._renderBarriers(ctx);
        this._renderAimGuide(ctx);
        this._renderTargets(ctx);
        this._renderShards(ctx);
        this._renderSolenoidCore(ctx);
        this._renderPulses(ctx);
        this._renderParticlesAndText(ctx);
      } else {
        // Decorative menu rose window
        this._renderMenuBackdropRose(ctx);
      }

      ctx.restore();
    }

    _renderSpaceBackground(ctx) {
      const grad = ctx.createRadialGradient(this.cx, this.cy, 20, this.cx, this.cy, Math.max(this.width, this.height) * 0.75);
      grad.addColorStop(0, '#14193f');
      grad.addColorStop(0.55, '#090b22');
      grad.addColorStop(1, '#04050e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);

      for (const s of this.stars) {
        const alpha = 0.35 + 0.55 * Math.sin(this.globalAnimTime * s.speed + s.phase);
        ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * this.width, s.y * this.height, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _renderMenuBackdropRose(ctx) {
      ctx.save();
      ctx.translate(this.cx, this.cy);
      ctx.rotate(this.globalAnimTime * 0.08);
      const R = this.roseRadius * 1.1;
      const petals = 12;
      for (let i = 0; i < petals; i++) {
        const a0 = (i / petals) * Math.PI * 2;
        const a1 = ((i + 1) / petals) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, R, a0, a1);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 229, 255, 0.05)' : 'rgba(168, 85, 247, 0.06)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    _renderVictoryKaleidoscope(ctx) {
      ctx.save();
      ctx.translate(this.cx, this.cy);
      const t = this.globalAnimTime;
      const rings = 4;
      const colors = ['#00e5ff', '#a855f7', '#fbbf24', '#ec4899'];
      for (let r = 1; r <= rings; r++) {
        ctx.save();
        ctx.rotate(t * (r % 2 === 0 ? 0.35 : -0.25));
        const rad = (this.roseRadius * 0.35) * r;
        const segs = 12;
        for (let i = 0; i < segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * rad * 0.4, Math.sin(a) * rad * 0.4);
          ctx.lineTo(Math.cos(a + 0.18) * rad, Math.sin(a + 0.18) * rad);
          ctx.lineTo(Math.cos(a - 0.18) * rad, Math.sin(a - 0.18) * rad);
          ctx.closePath();
          ctx.strokeStyle = colors[(i + r) % colors.length];
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.55;
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    /** Renders the concentric stained-glass rose window and symmetry axes. */
    _renderRoseWindow(ctx) {
      const cfg = this.levelConfig;
      const R = this.roseRadius;
      const axes = cfg.symmetryAxes || 8;
      const palette = cfg.palette || ['#00e5ff', '#3b82f6', '#a855f7'];
      const rotOffset = this.axesRotation * DEG2RAD;

      ctx.save();
      ctx.translate(this.cx, this.cy);

      // Outer cosmic halo
      const halo = ctx.createRadialGradient(0, 0, R * 0.7, 0, 0, R * 1.14);
      halo.addColorStop(0, 'rgba(0, 229, 255, 0.06)');
      halo.addColorStop(1, 'rgba(0, 229, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.14, 0, Math.PI * 2);
      ctx.fill();

      // Stained-glass petal sectors
      for (let i = 0; i < axes; i++) {
        const a0 = rotOffset + (i / axes) * Math.PI * 2;
        const a1 = rotOffset + ((i + 1) / axes) * Math.PI * 2;
        const col = palette[i % palette.length];

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, R, a0, a1);
        ctx.closePath();
        ctx.fillStyle = this._hexToRgba(col, 0.085);
        ctx.fill();

        // Inner stained-glass diamond petal
        const amid = (a0 + a1) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(amid) * R * 0.22, Math.sin(amid) * R * 0.22);
        ctx.lineTo(Math.cos(a0 + 0.04) * R * 0.58, Math.sin(a0 + 0.04) * R * 0.58);
        ctx.lineTo(Math.cos(amid) * R * 0.92, Math.sin(amid) * R * 0.92);
        ctx.lineTo(Math.cos(a1 - 0.04) * R * 0.58, Math.sin(a1 - 0.04) * R * 0.58);
        ctx.closePath();
        ctx.fillStyle = this._hexToRgba(col, 0.09);
        ctx.fill();
        ctx.strokeStyle = this._hexToRgba(col, 0.28);
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Concentric rose rings
      [0.24, 0.45, 0.72, 1.0].forEach((frac, idx) => {
        ctx.beginPath();
        ctx.arc(0, 0, R * frac, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 3 ? 'rgba(0, 229, 255, 0.55)' : 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = idx === 3 ? 2.5 : 1.2;
        ctx.stroke();
      });

      // Symmetry Axis lines
      for (let i = 0; i < axes; i++) {
        const a = rotOffset + (i / axes) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * R * 0.16, Math.sin(a) * R * 0.16);
        ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R);
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.22)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.restore();
    }

    _renderTideCurrents(ctx) {
      if (this.currentTide === 'CALM') return;
      const isEbb = this.currentTide === 'EBB';
      const color = isEbb ? 'rgba(56, 189, 248, 0.45)' : 'rgba(244, 114, 182, 0.45)';
      const R = this.roseRadius * 1.05;

      ctx.save();
      ctx.translate(this.cx, this.cy);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) {
        const base = this.tideFlowPhase + (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(0, 0, R, base, base + 0.45);
        ctx.stroke();
      }
      ctx.restore();
    }

    _renderBarriers(ctx) {
      const R = this.roseRadius;
      ctx.save();
      ctx.translate(this.cx, this.cy);

      for (const b of this.barriers) {
        if (b.type === 'arc') {
          ctx.beginPath();
          ctx.arc(0, 0, b.r * R, b.startAngle * DEG2RAD, b.endAngle * DEG2RAD);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.shadowBlur = 0;
        } else if (b.type === 'radial') {
          const rad = b.angle * DEG2RAD;
          ctx.beginPath();
          ctx.moveTo(Math.cos(rad) * b.rMin * R, Math.sin(rad) * b.rMin * R);
          ctx.lineTo(Math.cos(rad) * b.rMax * R, Math.sin(rad) * b.rMax * R);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.shadowBlur = 0;
        } else if (b.type === 'moving_block') {
          const bx = Math.cos(b.angle * DEG2RAD) * b.r * R;
          const by = Math.sin(b.angle * DEG2RAD) * b.r * R;
          const rad = b.size * R;
          ctx.beginPath();
          ctx.arc(bx, by, rad, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
          ctx.fill();
          ctx.strokeStyle = '#f87171';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    _renderAimGuide(ctx) {
      if (!this.saveData.showGuide || this.shards.length === 0) return;
      const shard = this.shards[this.selectedShardIndex];
      if (!shard) return;

      const tideSign = this.currentTide === 'EBB' ? 1 : this.currentTide === 'FLOOD' ? -1 : 0;
      const tideTurn = tideSign * (this.levelConfig.tideStrength || 0);

      let x = Math.cos(shard.angle * DEG2RAD) * shard.r;
      let y = Math.sin(shard.angle * DEG2RAD) * shard.r;
      const aimRad = shard.aimAngle * DEG2RAD;
      let vx = Math.cos(aimRad) * 0.95;
      let vy = Math.sin(aimRad) * 0.95;

      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = this._hexToRgba(shard.color, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.cx + x * this.roseRadius, this.cy + y * this.roseRadius);

      const stepDt = 0.04;
      for (let s = 0; s < 14; s++) {
        if (tideTurn !== 0) {
          const dT = tideTurn * stepDt;
          const c = Math.cos(dT);
          const sn = Math.sin(dT);
          const nvx = vx * c - vy * sn;
          const nvy = vx * sn + vy * c;
          vx = nvx;
          vy = nvy;
        }
        x += vx * stepDt;
        y += vy * stepDt;
        ctx.lineTo(this.cx + x * this.roseRadius, this.cy + y * this.roseRadius);
      }
      ctx.stroke();
      ctx.restore();
    }

    /** Renders all pin-lock targets with active/locked/completed states. */
    _renderTargets(ctx) {
      const R = this.roseRadius;
      for (const t of this.targets) {
        const tx = this.cx + Math.cos(t.angle * DEG2RAD) * t.r * R;
        const ty = this.cy + Math.sin(t.angle * DEG2RAD) * t.r * R;
        const rad = t.radius * R;
        const isNext = !t.activated && t.order === this.nextTargetOrder;

        ctx.save();
        if (t.activated) {
          ctx.beginPath();
          ctx.arc(tx, ty, rad, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
          ctx.fill();
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.fillStyle = '#d1fae5';
          ctx.font = 'bold 14px Segoe UI';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✓', tx, ty);
        } else if (isNext) {
          const pulse = 1 + 0.14 * Math.sin(this.globalAnimTime * 6);
          ctx.beginPath();
          ctx.arc(tx, ty, rad * pulse * 1.25, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(tx, ty, rad, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
          ctx.fill();
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 3;
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 14;
          ctx.stroke();
          ctx.shadowBlur = 0;

          ctx.fillStyle = '#fef3c7';
          ctx.font = 'bold 14px Segoe UI';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(t.order), tx, ty);
        } else {
          ctx.beginPath();
          ctx.arc(tx, ty, rad, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(30, 41, 59, 0.75)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#94a3b8';
          ctx.font = 'bold 13px Segoe UI';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(t.order), tx, ty);
        }

        if (t.group && !t.activated) {
          ctx.fillStyle = '#cbd5e1';
          ctx.font = 'bold 10px Segoe UI';
          ctx.textAlign = 'center';
          ctx.fillText(t.group, tx, ty - rad - 8);
        }
        ctx.restore();
      }
    }

    /** Renders movable symmetry shards and the selected shard's rotation handle. */
    _renderShards(ctx) {
      this.shards.forEach((s, idx) => {
        const pos = this._getShardScreenPos(s);
        const isSelected = idx === this.selectedShardIndex;
        const aimRad = s.aimAngle * DEG2RAD;

        ctx.save();
        ctx.translate(pos.x, pos.y);

        if (isSelected) {
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Crystal diamond oriented along aimAngle
        ctx.save();
        ctx.rotate(aimRad);
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-4, 10);
        ctx.lineTo(-12, 0);
        ctx.lineTo(-4, -10);
        ctx.closePath();

        ctx.fillStyle = s.isMirror ? 'rgba(251, 191, 36, 0.42)' : this._hexToRgba(s.color, 0.42);
        ctx.fill();
        ctx.strokeStyle = s.pulseFlash > 0 ? '#ffffff' : s.color;
        ctx.lineWidth = isSelected ? 2.8 : 2;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = isSelected ? 14 : 8;
        ctx.stroke();
        ctx.restore();

        // Rotation handle for selected shard
        if (isSelected && s.rotatable) {
          const handleDist = 0.12 * this.roseRadius;
          const hx = Math.cos(aimRad) * handleDist;
          const hy = Math.sin(aimRad) * handleDist;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(hx, hy);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(hx, hy, 6, 0, Math.PI * 2);
          ctx.fillStyle = '#fbbf24';
          ctx.fill();
        }

        if (s.isMirror) {
          ctx.fillStyle = '#fde68a';
          ctx.font = 'bold 9px Segoe UI';
          ctx.textAlign = 'center';
          ctx.fillText('MIRROR', 0, 26);
        }

        ctx.restore();
      });
    }

    _renderSolenoidCore(ctx) {
      ctx.save();
      ctx.translate(this.cx, this.cy);

      // Solenoid arcs to selected shard
      for (const arc of this.solenoidArcs) {
        ctx.save();
        ctx.translate(-this.cx, -this.cy);
        ctx.beginPath();
        ctx.moveTo(arc.x1, arc.y1);
        ctx.lineTo(arc.x2, arc.y2);
        ctx.strokeStyle = arc.color;
        ctx.globalAlpha = arc.life * 4;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }

      // Rotating core rings
      ctx.rotate(this.globalAnimTime * 1.1);
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 1.4);
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.rotate(-this.globalAnimTime * 2.2);
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 1.3);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 12);
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.5, '#00e5ff');
      coreGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _renderPulses(ctx) {
      const R = this.roseRadius;
      for (const p of this.pulses) {
        if (p.trail.length > 1) {
          for (let i = 1; i < p.trail.length; i++) {
            const pt0 = p.trail[i - 1];
            const pt1 = p.trail[i];
            ctx.beginPath();
            ctx.moveTo(this.cx + pt0.x * R, this.cy + pt0.y * R);
            ctx.lineTo(this.cx + pt1.x * R, this.cy + pt1.y * R);
            ctx.strokeStyle = this._hexToRgba(p.color, i / p.trail.length);
            ctx.lineWidth = (i / p.trail.length) * 6;
            ctx.lineCap = 'round';
            ctx.stroke();
          }
        }

        const px = this.cx + p.xNorm * R;
        const py = this.cy + p.yNorm * R;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 16;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    _renderParticlesAndText(ctx) {
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const ft of this.floatingTexts) {
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
        ctx.fillStyle = ft.color;
        ctx.font = 'bold 13px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;
    }

    _hexToRgba(hex, alpha) {
      const clean = hex.replace('#', '');
      const num = parseInt(clean, 16);
      const r = (num >> 16) & 255;
      const g = (num >> 8) & 255;
      const b = num & 255;
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.kaleidoGame = new KaleidoGame();
  });
})(window);
