// Salmon Run: Waterfall Surge - Main Game Code

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game State
let gameState = 'menu'; // menu, playing, gameOver
let score = 0;
let highScore = localStorage.getItem('salmonRunHighScore') || 0;
let distance = 0;
let combo = 1;
let comboTimer = 0;
let difficulty = 1;
let surgePower = 100;
let screenShake = 0;
let slowMotion = 1;

// Player
const player = {
    x: canvas.width / 2,
    y: canvas.height - 150,
    width: 50,
    height: 30,
    vx: 0,
    vy: 0,
    speed: 8,
    maxSpeed: 12,
    facing: 1, // 1 = right, -1 = left
    isSurging: false,
    surgeTimer: 0,
    isShielded: false,
    shieldTimer: 0,
    isSpeedBoosted: false,
    speedBoostTimer: 0,
    tailWag: 0,
    invincible: 0,
    trail: []
};

// Obstacles
let obstacles = [];
let collectibles = [];
let particles = [];
let bubbles = [];
let splashes = [];

// Waterfall properties
const waterfall = {
    currentStrength: 2,
    baseStrength: 2,
    wavesOffset: 0,
    foamParticles: []
};

// Input handling
const keys = {
    left: false,
    right: false,
    up: false,
    down: false,
    space: false,
    shift: false
};

// Obstacle types with behaviors
const obstacleTypes = {
    eagle: {
        width: 70,
        height: 50,
        color: '#5d4037',
        speed: { min: 2, max: 5 },
        points: 50,
        swoops: true,
        emoji: '🦅'
    },
    log: {
        width: 120,
        height: 35,
        color: '#795548',
        speed: { min: 1, max: 3 },
        points: 30,
        rotates: true,
        emoji: '🪵'
    },
    rock: {
        width: 55,
        height: 50,
        color: '#607d8b',
        speed: { min: 0.5, max: 2 },
        points: 20,
        bounces: true,
        emoji: '🪨'
    },
    bear: {
        width: 80,
        height: 70,
        color: '#4e342e',
        speed: { min: 1.5, max: 3.5 },
        points: 100,
        swipes: true,
        emoji: '🐻'
    },
    branch: {
        width: 90,
        height: 25,
        color: '#6d4c41',
        speed: { min: 1, max: 2.5 },
        points: 25,
        spins: true,
        emoji: '🌿'
    }
};

// Collectible types
const collectibleTypes = {
    smallFish: {
        width: 25,
        height: 15,
        points: 10,
        power: 15,
        emoji: '🐟'
    },
    bigFish: {
        width: 40,
        height: 25,
        points: 30,
        power: 30,
        emoji: '🐠'
    },
    goldenFish: {
        width: 35,
        height: 22,
        points: 100,
        power: 50,
        combo: true,
        emoji: '✨'
    },
    shield: {
        width: 35,
        height: 35,
        points: 25,
        power: 0,
        shield: true,
        emoji: '🛡️'
    },
    speedBoost: {
        width: 30,
        height: 30,
        points: 15,
        power: 10,
        speedBoost: true,
        emoji: '⚡'
    }
};

// Initialize game
function init() {
    setupEventListeners();
    gameLoop();
}

function setupEventListeners() {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = true;
        if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = true;
        if (e.key === ' ') {
            keys.space = true;
            e.preventDefault();
        }
        if (e.key === 'Shift') keys.shift = true;
    });

    document.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
        if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
        if (e.key === ' ') keys.space = false;
        if (e.key === 'Shift') keys.shift = false;
    });

    document.getElementById('startButton').addEventListener('click', startGame);
    document.getElementById('restartButton').addEventListener('click', startGame);

    // Touch controls for mobile
    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd);
}

let touchStartX = 0;
function handleTouchStart(e) {
    e.preventDefault();
    touchStartX = e.touches[0].clientX;
    keys.space = true; // Surge on touch
}

function handleTouchMove(e) {
    e.preventDefault();
    const touchX = e.touches[0].clientX;
    const diff = touchX - touchStartX;
    keys.left = diff < -30;
    keys.right = diff > 30;
}

function handleTouchEnd() {
    keys.left = false;
    keys.right = false;
    keys.space = false;
}

function startGame() {
    gameState = 'playing';
    score = 0;
    distance = 0;
    combo = 1;
    comboTimer = 0;
    difficulty = 1;
    surgePower = 100;

    player.x = canvas.width / 2;
    player.y = canvas.height - 150;
    player.vx = 0;
    player.vy = 0;
    player.isShielded = false;
    player.shieldTimer = 0;
    player.isSpeedBoosted = false;
    player.speedBoostTimer = 0;
    player.invincible = 60;
    player.trail = [];

    obstacles = [];
    collectibles = [];
    particles = [];
    bubbles = [];
    splashes = [];

    document.getElementById('menuScreen').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
}

function gameOver() {
    gameState = 'gameOver';

    if (score > highScore) {
        highScore = score;
        localStorage.setItem('salmonRunHighScore', highScore);
    }

    document.getElementById('finalScore').textContent = `Score: ${Math.floor(score)}`;
    document.getElementById('highScore').textContent = `High Score: ${Math.floor(highScore)}`;
    document.getElementById('gameOverScreen').classList.remove('hidden');

    // Screen shake on death
    screenShake = 20;

    // Create death particles
    for (let i = 0; i < 30; i++) {
        particles.push({
            x: player.x,
            y: player.y,
            vx: (Math.random() - 0.5) * 15,
            vy: (Math.random() - 0.5) * 15,
            life: 60,
            maxLife: 60,
            color: `hsl(${20 + Math.random() * 20}, 80%, 60%)`,
            size: 3 + Math.random() * 5
        });
    }
}

function update() {
    if (gameState !== 'playing') return;

    // Update difficulty over time
    difficulty = 1 + distance / 500;

    // Update waterfall current
    waterfall.currentStrength = waterfall.baseStrength + Math.sin(Date.now() / 1000) * 0.5;
    waterfall.wavesOffset += 3;

    // Update player
    updatePlayer();

    // Spawn obstacles and collectibles
    spawnEntities();

    // Update obstacles
    updateObstacles();

    // Update collectibles
    updateCollectibles();

    // Update particles and effects
    updateParticles();
    updateBubbles();
    updateSplashes();

    // Update combo timer
    if (comboTimer > 0) {
        comboTimer--;
        if (comboTimer === 0) {
            combo = 1;
        }
    }

    // Update distance/score
    distance += 0.5 * difficulty;
    score += 0.1 * combo * difficulty;

    // Update UI
    updateUI();

    // Screen shake decay
    if (screenShake > 0) screenShake *= 0.9;
}

function updatePlayer() {
    const currentSpeed = player.isSpeedBoosted ? player.maxSpeed : player.speed;

    // Horizontal movement
    if (keys.left) {
        player.vx -= 1.2;
        player.facing = -1;
    }
    if (keys.right) {
        player.vx += 1.2;
        player.facing = 1;
    }

    // Apply friction
    player.vx *= 0.85;

    // Clamp horizontal speed
    player.vx = Math.max(-currentSpeed, Math.min(currentSpeed, player.vx));

    // Vertical movement with current
    let currentPush = waterfall.currentStrength;

    // Surging mechanic
    if (keys.space && surgePower > 0) {
        player.isSurging = true;
        player.vy = -6; // Swim upstream
        surgePower -= 1.5;
        currentPush = 0;

        // Create surge bubbles
        if (Math.random() < 0.5) {
            bubbles.push({
                x: player.x + (Math.random() - 0.5) * player.width,
                y: player.y + player.height / 2,
                size: 3 + Math.random() * 6,
                vy: 2 + Math.random() * 3,
                life: 40
            });
        }
    } else {
        player.isSurging = false;
        player.vy += currentPush * 0.1;
    }

    // Speed boost
    if (keys.shift && player.isSpeedBoosted) {
        player.vx *= 1.3;
    }

    // Apply friction to vertical
    player.vy *= 0.92;

    // Clamp vertical position (keep fish in playable area)
    player.vy = Math.max(-8, Math.min(5, player.vy));

    // Update position
    player.x += player.vx;
    player.y += player.vy;

    // Boundary collision
    const margin = 10;
    if (player.x < margin) {
        player.x = margin;
        player.vx = Math.abs(player.vx) * 0.5;
    }
    if (player.x > canvas.width - margin) {
        player.x = canvas.width - margin;
        player.vx = -Math.abs(player.vx) * 0.5;
    }

    // Vertical boundaries
    if (player.y < 80) {
        player.y = 80;
        player.vy = 0;
    }
    if (player.y > canvas.height - 50) {
        player.y = canvas.height - 50;
        player.vy = -2;
    }

    // Recharge surge power slowly
    if (!player.isSurging && surgePower < 100) {
        surgePower += 0.3;
    }

    // Update trail
    player.trail.unshift({ x: player.x, y: player.y });
    if (player.trail.length > 15) player.trail.pop();

    // Update tail animation
    player.tailWag += 0.3;

    // Update timers
    if (player.invincible > 0) player.invincible--;
    if (player.shieldTimer > 0) {
        player.shieldTimer--;
        if (player.shieldTimer === 0) player.isShielded = false;
    }
    if (player.speedBoostTimer > 0) {
        player.speedBoostTimer--;
        if (player.speedBoostTimer === 0) player.isSpeedBoosted = false;
    }

    // Update powerup indicator
    const indicator = document.getElementById('powerupIndicator');
    if (player.isShielded) {
        indicator.textContent = '🛡️ Shield Active!';
        indicator.classList.add('active');
    } else if (player.isSpeedBoosted) {
        indicator.textContent = '⚡ Speed Boost!';
        indicator.classList.add('active');
    } else {
        indicator.classList.remove('active');
    }
}

function spawnEntities() {
    // Spawn obstacles based on difficulty
    const obstacleChance = 0.02 + difficulty * 0.005;
    if (Math.random() < obstacleChance && obstacles.length < 8 + difficulty) {
        spawnObstacle();
    }

    // Spawn collectibles
    const collectibleChance = 0.015 + difficulty * 0.002;
    if (Math.random() < collectibleChance && collectibles.length < 5) {
        spawnCollectible();
    }
}

function spawnObstacle() {
    const types = Object.keys(obstacleTypes);
    const weights = [3, 4, 4, 1, 3]; // eagle, log, rock, bear, branch
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let random = Math.random() * totalWeight;
    let typeIndex = 0;

    for (let i = 0; i < weights.length; i++) {
        random -= weights[i];
        if (random <= 0) {
            typeIndex = i;
            break;
        }
    }

    const typeName = types[typeIndex];
    const type = obstacleTypes[typeName];

    const obstacle = {
        type: typeName,
        x: Math.random() * (canvas.width - type.width - 40) + 20,
        y: -type.height - 20,
        width: type.width,
        height: type.height,
        speed: type.speed.min + Math.random() * (type.speed.max - type.speed.min),
        color: type.color,
        points: type.points,
        emoji: type.emoji,
        angle: 0,
        swoopPhase: Math.random() * Math.PI * 2,
        swoopAmplitude: 50 + Math.random() * 30,
        bounceVx: (Math.random() - 0.5) * 2,
        swipeTimer: 0,
        originalX: 0
    };

    obstacle.originalX = obstacle.x;
    obstacle.speed *= (0.8 + difficulty * 0.2);

    obstacles.push(obstacle);
}

function spawnCollectible() {
    const types = Object.keys(collectibleTypes);
    const weights = [5, 3, 1, 1, 2]; // small, big, golden, shield, speed
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let random = Math.random() * totalWeight;
    let typeIndex = 0;

    for (let i = 0; i < weights.length; i++) {
        random -= weights[i];
        if (random <= 0) {
            typeIndex = i;
            break;
        }
    }

    const typeName = types[typeIndex];
    const type = collectibleTypes[typeName];

    collectibles.push({
        type: typeName,
        x: Math.random() * (canvas.width - type.width - 40) + 20,
        y: -type.height - 20,
        width: type.width,
        height: type.height,
        points: type.points,
        power: type.power,
        emoji: type.emoji,
        shield: type.shield || false,
        speedBoost: type.speedBoost || false,
        combo: type.combo || false,
        bobPhase: Math.random() * Math.PI * 2,
        collected: false
    });
}

function updateObstacles() {
    for (let i = obstacles.length - 1; i >= 0; i--) {
        const obs = obstacles[i];
        const type = obstacleTypes[obs.type];

        // Move down (with current)
        obs.y += obs.speed + waterfall.currentStrength * 0.5;

        // Special behaviors based on type
        if (type.swoops && obs.type === 'eagle') {
            // Eagles swoop side to side
            obs.swoopPhase += 0.05;
            obs.x = obs.originalX + Math.sin(obs.swoopPhase) * obs.swoopAmplitude;
        }

        if (type.rotates && obs.type === 'log') {
            // Logs rotate slowly
            obs.angle += 0.02;
        }

        if (type.bounces && obs.type === 'rock') {
            // Rocks bounce off walls
            obs.x += obs.bounceVx;
            if (obs.x < 10 || obs.x > canvas.width - obs.width - 10) {
                obs.bounceVx *= -1;
            }
        }

        if (type.swipes && obs.type === 'bear') {
            // Bears swipe periodically
            obs.swipeTimer++;
            if (obs.swipeTimer > 60) {
                obs.swoopPhase += 0.1;
                obs.x = obs.originalX + Math.sin(obs.swoopPhase) * 80;
                if (obs.swipeTimer > 90) obs.swipeTimer = 0;
            }
        }

        if (type.spins && obs.type === 'branch') {
            obs.angle += 0.05;
        }

        // Check collision with player
        if (checkCollision(player, obs)) {
            if (player.invincible <= 0 && !player.isShielded) {
                gameOver();
                return;
            } else if (player.isShielded) {
                // Shield absorbs hit
                player.isShielded = false;
                player.shieldTimer = 0;
                screenShake = 10;

                // Break obstacle into particles
                for (let j = 0; j < 15; j++) {
                    particles.push({
                        x: obs.x + obs.width / 2,
                        y: obs.y + obs.height / 2,
                        vx: (Math.random() - 0.5) * 10,
                        vy: (Math.random() - 0.5) * 10,
                        life: 40,
                        maxLife: 40,
                        color: obs.color,
                        size: 4 + Math.random() * 4
                    });
                }

                obstacles.splice(i, 1);
                continue;
            }
        }

        // Remove if off screen
        if (obs.y > canvas.height + 50) {
            // Score for dodging
            score += obs.points * combo;
            obstacles.splice(i, 1);
        }
    }
}

function updateCollectibles() {
    for (let i = collectibles.length - 1; i >= 0; i--) {
        const col = collectibles[i];

        // Move down
        col.y += 1.5 + waterfall.currentStrength * 0.3;

        // Bob animation
        col.bobPhase += 0.1;
        const bobOffset = Math.sin(col.bobPhase) * 5;

        // Check collision with player
        if (checkCollision(player, { ...col, y: col.y + bobOffset })) {
            // Collect!
            score += col.points * combo;
            surgePower = Math.min(100, surgePower + col.power);

            if (col.shield) {
                player.isShielded = true;
                player.shieldTimer = 300; // 5 seconds
            }

            if (col.speedBoost) {
                player.isSpeedBoosted = true;
                player.speedBoostTimer = 180; // 3 seconds
            }

            if (col.combo) {
                combo = Math.min(10, combo + 1);
                comboTimer = 180; // 3 seconds
                showComboPopup();
            } else {
                comboTimer = 120; // Reset combo timer on any collect
            }

            // Sparkle effect
            for (let j = 0; j < 12; j++) {
                particles.push({
                    x: col.x + col.width / 2,
                    y: col.y + col.height / 2,
                    vx: (Math.random() - 0.5) * 8,
                    vy: (Math.random() - 0.5) * 8,
                    life: 30,
                    maxLife: 30,
                    color: col.combo ? '#ffd700' : '#00ffff',
                    size: 3 + Math.random() * 4
                });
            }

            collectibles.splice(i, 1);
            continue;
        }

        // Remove if off screen
        if (col.y > canvas.height + 50) {
            collectibles.splice(i, 1);
        }
    }
}

function checkCollision(a, b) {
    const padding = 5;
    return a.x - a.width/2 + padding < b.x + b.width - padding &&
           a.x + a.width/2 - padding > b.x + padding &&
           a.y - a.height/2 + padding < b.y + b.height - padding &&
           a.y + a.height/2 - padding > b.y + padding;
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.vy += 0.1; // gravity
        p.life--;

        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function updateBubbles() {
    // Add ambient bubbles
    if (Math.random() < 0.1) {
        bubbles.push({
            x: Math.random() * canvas.width,
            y: canvas.height + 10,
            size: 2 + Math.random() * 6,
            vy: -(1 + Math.random() * 2),
            vx: (Math.random() - 0.5) * 0.5,
            life: 200
        });
    }

    for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.x += b.vx + Math.sin(Date.now() / 500 + i) * 0.3;
        b.y += b.vy;
        b.life--;

        if (b.life <= 0 || b.y < -20) {
            bubbles.splice(i, 1);
        }
    }
}

function updateSplashes() {
    for (let i = splashes.length - 1; i >= 0; i--) {
        const s = splashes[i];
        s.radius += 2;
        s.alpha -= 0.05;

        if (s.alpha <= 0) {
            splashes.splice(i, 1);
        }
    }
}

function showComboPopup() {
    const popup = document.getElementById('comboPopup');
    popup.textContent = `x${combo} COMBO!`;
    popup.classList.remove('active');
    void popup.offsetWidth; // Trigger reflow
    popup.classList.add('active');
}

function updateUI() {
    document.getElementById('scoreDisplay').textContent = Math.floor(score).toLocaleString();
    document.getElementById('distanceDisplay').textContent = `${Math.floor(distance)}m`;
    document.getElementById('comboDisplay').textContent = `x${combo}`;
    document.getElementById('powerBarFill').style.width = `${surgePower}%`;
}

function draw() {
    // Apply screen shake
    ctx.save();
    if (screenShake > 0.5) {
        ctx.translate(
            (Math.random() - 0.5) * screenShake,
            (Math.random() - 0.5) * screenShake
        );
    }

    // Draw water background
    drawWater();

    // Draw bubbles (behind everything)
    drawBubbles();

    // Draw collectibles
    drawCollectibles();

    // Draw player trail
    drawPlayerTrail();

    // Draw player
    drawPlayer();

    // Draw obstacles
    drawObstacles();

    // Draw particles
    drawParticles();

    // Draw splashes
    drawSplashes();

    // Draw waterfall foam overlay
    drawWaterfallFoam();

    ctx.restore();
}

function drawWater() {
    // Base water gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#1a4a5e');
    gradient.addColorStop(0.3, '#2a6a7e');
    gradient.addColorStop(0.7, '#3a8a9e');
    gradient.addColorStop(1, '#2a7a8e');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Animated water waves
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 2;

    for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath();
        for (let x = 0; x < canvas.width; x += 5) {
            const waveY = y + Math.sin((x + waterfall.wavesOffset) / 30) * 8;
            if (x === 0) {
                ctx.moveTo(x, waveY);
            } else {
                ctx.lineTo(x, waveY);
            }
        }
        ctx.stroke();
    }

    // Vertical current lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 3;

    for (let x = 20; x < canvas.width; x += 60) {
        const offset = (waterfall.wavesOffset * 2 + x) % 200;
        ctx.beginPath();
        ctx.moveTo(x + Math.sin(Date.now() / 500) * 10, offset - 50);
        ctx.lineTo(x + Math.sin(Date.now() / 500 + 1) * 10, offset + 100);
        ctx.stroke();
    }
}

function drawBubbles() {
    for (const b of bubbles) {
        const alpha = Math.min(1, b.life / 50);
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200, 240, 255, ${alpha * 0.3})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

function drawPlayerTrail() {
    if (player.trail.length < 2) return;

    ctx.beginPath();
    ctx.moveTo(player.trail[0].x, player.trail[0].y);

    for (let i = 1; i < player.trail.length; i++) {
        ctx.lineTo(player.trail[i].x, player.trail[i].y);
    }

    ctx.strokeStyle = player.isSurging
        ? 'rgba(255, 200, 100, 0.4)'
        : 'rgba(100, 200, 255, 0.3)';
    ctx.lineWidth = player.isSurging ? 15 : 10;
    ctx.lineCap = 'round';
    ctx.stroke();
}

function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);

    // Flip based on facing direction
    ctx.scale(player.facing, 1);

    // Bobbing animation
    const bob = Math.sin(player.tailWag) * 3;
    ctx.translate(0, bob);

    // Slight rotation based on velocity
    ctx.rotate(player.vy * 0.05 + player.vx * 0.02 * player.facing);

    // Draw shield if active
    if (player.isShielded) {
        ctx.beginPath();
        ctx.arc(0, 0, player.width * 0.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(100, 200, 255, ${0.2 + Math.sin(Date.now() / 100) * 0.1})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(150, 230, 255, ${0.6 + Math.sin(Date.now() / 80) * 0.2})`;
        ctx.lineWidth = 3;
        ctx.stroke();
    }

    // Speed boost glow
    if (player.isSpeedBoosted) {
        ctx.shadowColor = '#ffaa00';
        ctx.shadowBlur = 20;
    }

    // Invincibility flash
    if (player.invincible > 0 && Math.floor(player.invincible / 5) % 2) {
        ctx.globalAlpha = 0.5;
    }

    // Draw fish body
    const tailWag = Math.sin(player.tailWag * 2) * 8;

    // Fish body gradient
    const bodyGradient = ctx.createLinearGradient(-player.width/2, -player.height/2, player.width/2, player.height/2);
    bodyGradient.addColorStop(0, '#ff6b6b');
    bodyGradient.addColorStop(0.5, '#ee5a5a');
    bodyGradient.addColorStop(1, '#cc4444');

    // Body
    ctx.beginPath();
    ctx.moveTo(player.width/2, 0); // Nose
    ctx.quadraticCurveTo(player.width/4, -player.height/2, -player.width/4, -player.height/3);
    ctx.quadraticCurveTo(-player.width/2, -player.height/4, -player.width/2 - 5, tailWag);
    ctx.quadraticCurveTo(-player.width/2, player.height/4, -player.width/4, player.height/3);
    ctx.quadraticCurveTo(player.width/4, player.height/2, player.width/2, 0);
    ctx.fillStyle = bodyGradient;
    ctx.fill();

    // Tail fin
    ctx.beginPath();
    ctx.moveTo(-player.width/2 + 5, 0);
    ctx.lineTo(-player.width/2 - 15, -12 + tailWag);
    ctx.lineTo(-player.width/2 - 15, 12 + tailWag);
    ctx.closePath();
    ctx.fillStyle = '#ff8080';
    ctx.fill();

    // Dorsal fin
    ctx.beginPath();
    ctx.moveTo(0, -player.height/3);
    ctx.lineTo(-player.width/6, -player.height/2 - 8);
    ctx.lineTo(-player.width/3, -player.height/3);
    ctx.fillStyle = '#ff7070';
    ctx.fill();

    // Eye
    ctx.beginPath();
    ctx.arc(player.width/4, -player.height/8, 6, 0, Math.PI * 2);
    ctx.fillStyle = 'white';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(player.width/4 + 2, -player.height/8, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#222';
    ctx.fill();

    // Highlight
    ctx.beginPath();
    ctx.ellipse(player.width/6, -player.height/6, 8, 4, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fill();

    // Surge effect
    if (player.isSurging) {
        ctx.beginPath();
        ctx.moveTo(-player.width/2 - 15, tailWag);
        for (let i = 0; i < 5; i++) {
            const x = -player.width/2 - 15 - i * 10;
            const y = tailWag + Math.sin(Date.now() / 50 + i) * (5 + i * 2);
            ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(255, 200, 100, 0.6)';
        ctx.lineWidth = 4;
        ctx.stroke();
    }

    ctx.restore();
}

function drawObstacles() {
    for (const obs of obstacles) {
        ctx.save();
        ctx.translate(obs.x + obs.width/2, obs.y + obs.height/2);
        ctx.rotate(obs.angle);

        // Draw emoji
        ctx.font = `${Math.max(obs.width, obs.height)}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(obs.emoji, 0, 0);

        ctx.restore();
    }
}

function drawCollectibles() {
    for (const col of collectibles) {
        ctx.save();

        const bobOffset = Math.sin(col.bobPhase) * 5;
        ctx.translate(col.x + col.width/2, col.y + col.height/2 + bobOffset);

        // Glow effect
        if (col.combo) {
            ctx.shadowColor = '#ffd700';
            ctx.shadowBlur = 15 + Math.sin(Date.now() / 100) * 5;
        } else if (col.shield) {
            ctx.shadowColor = '#00aaff';
            ctx.shadowBlur = 10;
        } else if (col.speedBoost) {
            ctx.shadowColor = '#ffaa00';
            ctx.shadowBlur = 10;
        }

        // Draw emoji
        ctx.font = `${Math.max(col.width, col.height)}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(col.emoji, 0, 0);

        ctx.restore();
    }
}

function drawParticles() {
    for (const p of particles) {
        const alpha = p.life / p.maxLife;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

function drawSplashes() {
    for (const s of splashes) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${s.alpha})`;
        ctx.lineWidth = 3;
        ctx.stroke();
    }
}

function drawWaterfallFoam() {
    // Top foam
    const foamGradient = ctx.createLinearGradient(0, 0, 0, 100);
    foamGradient.addColorStop(0, 'rgba(200, 230, 255, 0.6)');
    foamGradient.addColorStop(0.5, 'rgba(180, 220, 250, 0.3)');
    foamGradient.addColorStop(1, 'rgba(150, 200, 240, 0)');

    ctx.fillStyle = foamGradient;
    ctx.fillRect(0, 0, canvas.width, 100);

    // Foam bubbles at top
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    for (let x = 0; x < canvas.width; x += 15) {
        const y = 20 + Math.sin((x + waterfall.wavesOffset) / 20) * 10;
        const size = 5 + Math.sin((x + waterfall.wavesOffset * 1.5) / 15) * 3;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
    }

    // Side foam/mist
    const leftMist = ctx.createLinearGradient(0, 0, 60, 0);
    leftMist.addColorStop(0, 'rgba(200, 230, 255, 0.4)');
    leftMist.addColorStop(1, 'rgba(200, 230, 255, 0)');
    ctx.fillStyle = leftMist;
    ctx.fillRect(0, 0, 60, canvas.height);

    const rightMist = ctx.createLinearGradient(canvas.width, 0, canvas.width - 60, 0);
    rightMist.addColorStop(0, 'rgba(200, 230, 255, 0.4)');
    rightMist.addColorStop(1, 'rgba(200, 230, 255, 0)');
    ctx.fillStyle = rightMist;
    ctx.fillRect(canvas.width - 60, 0, 60, canvas.height);
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Start the game
init();
