import { useEffect, useRef, useState, useCallback } from 'react'
import { drawSprites } from '../sprites/sprites'
import { audioManager } from '../audio/AudioManager'
import './Game.css'

// Game constants
const CANVAS_WIDTH = 320
const CANVAS_HEIGHT = 480
const SCALE = 2

// SNES color palette (limited colors like real SNES)
const PALETTE = {
  // Water colors
  waterDark: '#1a4a6e',
  waterMid: '#2d6a8f',
  waterLight: '#4a8fb4',
  waterFoam: '#8ec8e8',

  // Fish colors (salmon)
  fishDark: '#8b2942',
  fishMid: '#c44569',
  fishLight: '#e8879b',
  fishBelly: '#f4c4c4',

  // Rock colors
  rockDark: '#3d3d5c',
  rockMid: '#5a5a7a',
  rockLight: '#7a7a9a',
  rockHighlight: '#9a9aba',

  // Log colors
  logDark: '#4a3728',
  logMid: '#6b4f3a',
  logLight: '#8c6b4f',
  logHighlight: '#a8876b',

  // Eagle colors
  eagleDark: '#2d1f1a',
  eagleMid: '#4a352a',
  eagleLight: '#6b4f3f',
  eagleBeak: '#c9a227',

  // Bear colors
  bearDark: '#3d2817',
  bearMid: '#5c3d23',
  bearLight: '#7a5233',
  bearSnout: '#a08060',

  // UI colors
  uiDark: '#1a1a2e',
  uiBorder: '#4a4a6e',
  uiText: '#e8e8f0',
  uiHighlight: '#ffcc00',
  uiHealth: '#44cc44',
  uiPower: '#4499ff',

  // Effects
  splash: '#a8d8ea',
  bubble: '#c8e8f8',
  sparkle: '#ffffff'
}

const Game = () => {
  const canvasRef = useRef(null)
  const gameStateRef = useRef({
    status: 'menu', // menu, playing, gameOver
    score: 0,
    highScore: parseInt(localStorage.getItem('salmonRunHighScore') || '0'),
    distance: 0,
    lives: 3,
    power: 100,
    combo: 1,
    comboTimer: 0,
    difficulty: 1,

    player: {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 60,
      vx: 0,
      vy: 0,
      facing: 1,
      frame: 0,
      animTimer: 0,
      isSurging: false,
      invincible: 0,
      flash: false
    },

    obstacles: [],
    collectibles: [],
    particles: [],
    bubbles: [],

    waterOffset: 0,
    screenShake: 0,

    keys: {
      left: false,
      right: false,
      up: false,
      space: false
    }
  })

  const [gameStatus, setGameStatus] = useState('menu')
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(
    parseInt(localStorage.getItem('salmonRunHighScore') || '0')
  )
  const [lives, setLives] = useState(3)
  const [power, setPower] = useState(100)
  const [muted, setMuted] = useState(false)

  const toggleMute = useCallback(() => {
    const newMuted = !muted
    setMuted(newMuted)
    audioManager.setMuted(newMuted)
  }, [muted])

  // Track active touches for multi-touch support
  const activeTouchesRef = useRef({ left: false, right: false, surge: false })

  // Input handling
  useEffect(() => {
    const handleKeyDown = (e) => {
      const gs = gameStateRef.current
      if (e.key === 'ArrowLeft' || e.key === 'a') gs.keys.left = true
      if (e.key === 'ArrowRight' || e.key === 'd') gs.keys.right = true
      if (e.key === 'ArrowUp' || e.key === 'w') gs.keys.up = true
      if (e.key === ' ') {
        gs.keys.space = true
        e.preventDefault()
      }
      if (e.key === 'Enter' && gs.status !== 'playing') {
        startGame()
      }
    }

    const handleKeyUp = (e) => {
      const gs = gameStateRef.current
      if (e.key === 'ArrowLeft' || e.key === 'a') gs.keys.left = false
      if (e.key === 'ArrowRight' || e.key === 'd') gs.keys.right = false
      if (e.key === 'ArrowUp' || e.key === 'w') gs.keys.up = false
      if (e.key === ' ') gs.keys.space = false
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  // Touch control handlers
  const handleTouchZone = useCallback((zone, isActive) => {
    const gs = gameStateRef.current
    activeTouchesRef.current[zone] = isActive

    if (zone === 'left') {
      gs.keys.left = isActive
    } else if (zone === 'right') {
      gs.keys.right = isActive
    } else if (zone === 'surge') {
      gs.keys.space = isActive
    }
  }, [])

  const handleTouchStart = useCallback((zone) => (e) => {
    e.preventDefault()
    const gs = gameStateRef.current

    // If on menu or game over screen, start game on any touch
    if (gs.status !== 'playing') {
      startGame()
      return
    }

    handleTouchZone(zone, true)
  }, [handleTouchZone, startGame])

  const handleTouchEnd = useCallback((zone) => (e) => {
    e.preventDefault()
    handleTouchZone(zone, false)
  }, [handleTouchZone])

  const startGame = useCallback(() => {
    // Initialize and start audio
    audioManager.init()
    audioManager.resume()
    audioManager.playSelect()
    audioManager.startMusic()

    const gs = gameStateRef.current
    gs.status = 'playing'
    gs.score = 0
    gs.distance = 0
    gs.lives = 3
    gs.power = 100
    gs.combo = 1
    gs.comboTimer = 0
    gs.difficulty = 1
    gs.obstacles = []
    gs.collectibles = []
    gs.particles = []
    gs.bubbles = []

    gs.player = {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 150,
      vx: 0,
      vy: 0,
      facing: 1,
      frame: 0,
      animTimer: 0,
      isSurging: false,
      invincible: 120,
      flash: false,
      wasSurging: false
    }

    setGameStatus('playing')
    setScore(0)
    setLives(3)
    setPower(100)
  }, [])

  const gameOver = useCallback(() => {
    const gs = gameStateRef.current
    gs.status = 'gameOver'

    // Stop music and play game over sound
    audioManager.stopMusic()
    audioManager.playGameOver()

    if (gs.score > gs.highScore) {
      gs.highScore = gs.score
      localStorage.setItem('salmonRunHighScore', gs.score.toString())
      setHighScore(gs.score)
    }

    setGameStatus('gameOver')

    // Death particles
    for (let i = 0; i < 20; i++) {
      gs.particles.push({
        x: gs.player.x,
        y: gs.player.y,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        life: 40,
        color: PALETTE.fishMid,
        size: 2 + Math.random() * 3
      })
    }

    gs.screenShake = 15
  }, [])

  // Main game loop
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = false

    let animationId
    let lastTime = 0
    const targetFPS = 60
    const frameTime = 1000 / targetFPS

    const gameLoop = (currentTime) => {
      animationId = requestAnimationFrame(gameLoop)

      const deltaTime = currentTime - lastTime
      if (deltaTime < frameTime) return
      lastTime = currentTime - (deltaTime % frameTime)

      const gs = gameStateRef.current

      // Update
      if (gs.status === 'playing') {
        update(gs)

        // Sync React state (throttled)
        if (Math.floor(gs.score) !== score) setScore(Math.floor(gs.score))
        if (gs.lives !== lives) setLives(gs.lives)
        if (Math.floor(gs.power) !== power) setPower(Math.floor(gs.power))
      }

      // Draw
      draw(ctx, gs)
    }

    animationId = requestAnimationFrame(gameLoop)

    return () => cancelAnimationFrame(animationId)
  }, [score, lives, power])

  const update = (gs) => {
    // Update difficulty
    gs.difficulty = 1 + gs.distance / 1000

    // Update water animation
    gs.waterOffset = (gs.waterOffset + 2) % 32

    // Update player
    updatePlayer(gs)

    // Spawn entities
    spawnEntities(gs)

    // Update obstacles
    updateObstacles(gs)

    // Update collectibles
    updateCollectibles(gs)

    // Update particles
    updateParticles(gs)

    // Update bubbles
    updateBubbles(gs)

    // Update combo
    if (gs.comboTimer > 0) {
      gs.comboTimer--
      if (gs.comboTimer === 0) gs.combo = 1
    }

    // Update score/distance
    gs.distance += 0.5 * gs.difficulty
    gs.score += 0.1 * gs.combo

    // Screen shake decay
    if (gs.screenShake > 0) gs.screenShake *= 0.9
  }

  const updatePlayer = (gs) => {
    const p = gs.player
    const speed = 5
    const currentStrength = 1.5 + Math.sin(Date.now() / 800) * 0.3

    // Horizontal movement
    if (gs.keys.left) {
      p.vx -= 1.2
      p.facing = -1
    }
    if (gs.keys.right) {
      p.vx += 1.2
      p.facing = 1
    }

    // Friction
    p.vx *= 0.88
    p.vx = Math.max(-speed, Math.min(speed, p.vx))

    // Surge mechanic
    if (gs.keys.space && gs.power > 0) {
      // Play surge sound when starting to surge
      if (!p.wasSurging) {
        audioManager.playSurge()
      }
      p.isSurging = true
      p.wasSurging = true
      p.vy = -4
      gs.power -= 1

      // Surge bubbles
      if (Math.random() < 0.4) {
        gs.bubbles.push({
          x: p.x + (Math.random() - 0.5) * 16,
          y: p.y + 8,
          size: 2 + Math.random() * 3,
          vy: 1 + Math.random() * 2,
          life: 30
        })
      }
    } else {
      p.isSurging = false
      p.wasSurging = false
      p.vy += currentStrength * 0.08
    }

    p.vy *= 0.92
    p.vy = Math.max(-5, Math.min(3, p.vy))

    // Apply velocity
    p.x += p.vx
    p.y += p.vy

    // Boundaries
    if (p.x < 16) { p.x = 16; p.vx = 0 }
    if (p.x > CANVAS_WIDTH - 16) { p.x = CANVAS_WIDTH - 16; p.vx = 0 }
    if (p.y < 40) { p.y = 40; p.vy = 0 }
    if (p.y > CANVAS_HEIGHT - 30) { p.y = CANVAS_HEIGHT - 30; p.vy = -1 }

    // Recharge power
    if (!p.isSurging && gs.power < 100) {
      gs.power += 0.2
    }

    // Animation
    p.animTimer++
    if (p.animTimer > (p.isSurging ? 3 : 6)) {
      p.animTimer = 0
      p.frame = (p.frame + 1) % 4
    }

    // Invincibility
    if (p.invincible > 0) {
      p.invincible--
      p.flash = Math.floor(p.invincible / 4) % 2 === 0
    } else {
      p.flash = false
    }
  }

  const spawnEntities = (gs) => {
    // Obstacles
    const obstacleChance = 0.015 + gs.difficulty * 0.003
    if (Math.random() < obstacleChance && gs.obstacles.length < 6 + gs.difficulty) {
      spawnObstacle(gs)
    }

    // Collectibles
    if (Math.random() < 0.01 && gs.collectibles.length < 4) {
      spawnCollectible(gs)
    }

    // Ambient bubbles
    if (Math.random() < 0.05) {
      gs.bubbles.push({
        x: Math.random() * CANVAS_WIDTH,
        y: CANVAS_HEIGHT + 5,
        size: 1 + Math.random() * 3,
        vy: -(0.5 + Math.random()),
        life: 150
      })
    }
  }

  const spawnObstacle = (gs) => {
    const types = ['rock', 'log', 'eagle', 'bear']
    const weights = [5, 4, 1, 1]  // Reduced eagle/bear frequency
    const total = weights.reduce((a, b) => a + b, 0)
    let r = Math.random() * total
    let type = types[0]

    for (let i = 0; i < weights.length; i++) {
      r -= weights[i]
      if (r <= 0) { type = types[i]; break }
    }

    const configs = {
      rock: { width: 24, height: 20, speed: 0.8, points: 20 },
      log: { width: 48, height: 16, speed: 1.2, points: 30 },
      eagle: { width: 48, height: 36, speed: 0.8, points: 100 },
      bear: { width: 60, height: 50, speed: 0, points: 150 }
    }

    const cfg = configs[type]

    // Special spawn logic for eagles and bears
    if (type === 'eagle') {
      // Play eagle screech
      audioManager.playEagleScreech()

      // Eagles swoop in from top-left or top-right corner
      const fromLeft = Math.random() < 0.5
      gs.obstacles.push({
        type,
        x: fromLeft ? -cfg.width : CANVAS_WIDTH,
        y: -cfg.height,
        width: cfg.width,
        height: cfg.height,
        speed: cfg.speed * (0.7 + gs.difficulty * 0.1),
        points: cfg.points,
        vx: fromLeft ? 1.2 : -1.2, // Diagonal movement
        vy: 1.5,
        targetY: 100 + Math.random() * 200, // How far down to swoop
        state: 'entering', // entering, diving, exiting
        frame: 0,
        animTimer: 0,
        facing: fromLeft ? 1 : -1,
        diveTimer: 0,
        lethal: true // Instant kill
      })
    } else if (type === 'bear') {
      // Play bear growl
      audioManager.playBearGrowl()

      // Bears appear from left or right side and reach out
      const fromLeft = Math.random() < 0.5
      const yPos = 100 + Math.random() * (CANVAS_HEIGHT - 250)
      gs.obstacles.push({
        type,
        x: fromLeft ? -cfg.width + 10 : CANVAS_WIDTH - 10,
        y: yPos,
        width: cfg.width,
        height: cfg.height,
        speed: 0,
        points: cfg.points,
        state: 'entering', // entering, swiping, exiting
        pawExtend: 0, // How far the paw reaches (0-40)
        maxPawExtend: 40 + Math.random() * 20,
        frame: 0,
        animTimer: 0,
        facing: fromLeft ? 1 : -1,
        fromLeft,
        stateTimer: 0,
        lethal: true // Instant kill
      })
    } else {
      // Regular obstacles (rocks, logs)
      gs.obstacles.push({
        type,
        x: Math.random() * (CANVAS_WIDTH - cfg.width - 20) + 10,
        y: -cfg.height - 10,
        width: cfg.width,
        height: cfg.height,
        speed: cfg.speed * (0.8 + gs.difficulty * 0.15),
        points: cfg.points,
        angle: 0,
        phase: Math.random() * Math.PI * 2,
        amplitude: 30 + Math.random() * 20,
        originalX: 0,
        frame: 0,
        animTimer: 0,
        lethal: false
      })
      gs.obstacles[gs.obstacles.length - 1].originalX = gs.obstacles[gs.obstacles.length - 1].x
    }
  }

  const spawnCollectible = (gs) => {
    const types = ['fish', 'powerup']
    const type = Math.random() < 0.8 ? 'fish' : 'powerup'

    gs.collectibles.push({
      type,
      x: Math.random() * (CANVAS_WIDTH - 30) + 15,
      y: -20,
      width: type === 'fish' ? 16 : 12,
      height: type === 'fish' ? 10 : 12,
      points: type === 'fish' ? 25 : 10,
      power: type === 'fish' ? 15 : 30,
      phase: Math.random() * Math.PI * 2,
      frame: 0
    })
  }

  const updateObstacles = (gs) => {
    const currentStrength = 1.5

    for (let i = gs.obstacles.length - 1; i >= 0; i--) {
      const obs = gs.obstacles[i]

      // Type-specific behaviors
      if (obs.type === 'eagle') {
        // Eagle swooping behavior
        obs.animTimer++
        if (obs.animTimer > 8) {
          obs.animTimer = 0
          obs.frame = (obs.frame + 1) % 2
        }

        if (obs.state === 'entering') {
          // Fly in diagonally from corner
          obs.x += obs.vx * 1.5
          obs.y += obs.vy * 0.8

          // Once at target position, start diving toward player
          if (obs.y >= obs.targetY) {
            obs.state = 'diving'
            obs.diveTimer = 0
          }
        } else if (obs.state === 'diving') {
          // Dive toward the player's position
          const dx = gs.player.x - obs.x
          const dy = gs.player.y - obs.y
          const dist = Math.sqrt(dx * dx + dy * dy)

          if (dist > 10) {
            obs.x += (dx / dist) * 2.5
            obs.y += (dy / dist) * 2.5
          }

          obs.diveTimer++
          // After diving for a while, exit
          if (obs.diveTimer > 120) {
            obs.state = 'exiting'
          }
        } else if (obs.state === 'exiting') {
          // Fly away upward
          obs.y -= 3
          obs.x += obs.facing * 2
        }

        // Check collision with eagle body
        if (checkEagleCollision(gs.player, obs)) {
          if (gs.player.invincible <= 0) {
            // Eagle catch is instant game over!
            gs.screenShake = 20
            gameOver()
            return
          }
        }

        // Remove if far off screen
        if (obs.y < -100 || obs.y > CANVAS_HEIGHT + 100 ||
            obs.x < -100 || obs.x > CANVAS_WIDTH + 100) {
          gs.score += obs.points * gs.combo
          gs.obstacles.splice(i, 1)
        }

      } else if (obs.type === 'bear') {
        // Bear swiping from side
        obs.animTimer++
        if (obs.animTimer > 12) {
          obs.animTimer = 0
          obs.frame = (obs.frame + 1) % 2
        }

        obs.stateTimer++

        if (obs.state === 'entering') {
          // Slide in from side
          if (obs.fromLeft) {
            obs.x = Math.min(obs.x + 2, -10)
          } else {
            obs.x = Math.max(obs.x - 2, CANVAS_WIDTH - obs.width + 10)
          }

          if (obs.stateTimer > 30) {
            obs.state = 'swiping'
            obs.stateTimer = 0
          }
        } else if (obs.state === 'swiping') {
          // Extend paw toward center
          if (obs.stateTimer < 40) {
            obs.pawExtend = Math.min(obs.pawExtend + 2, obs.maxPawExtend)
          } else if (obs.stateTimer > 80) {
            obs.pawExtend = Math.max(obs.pawExtend - 1.5, 0)
          }

          if (obs.stateTimer > 120) {
            obs.state = 'exiting'
            obs.stateTimer = 0
          }
        } else if (obs.state === 'exiting') {
          // Slide back out
          if (obs.fromLeft) {
            obs.x -= 3
          } else {
            obs.x += 3
          }
        }

        // Check collision with bear's paw
        if (checkBearCollision(gs.player, obs)) {
          if (gs.player.invincible <= 0) {
            // Bear swipe is instant game over!
            gs.screenShake = 20
            gameOver()
            return
          }
        }

        // Remove if exited
        if ((obs.fromLeft && obs.x < -obs.width - 20) ||
            (!obs.fromLeft && obs.x > CANVAS_WIDTH + 20)) {
          gs.score += obs.points * gs.combo
          gs.obstacles.splice(i, 1)
        }

      } else if (obs.type === 'log') {
        obs.y += obs.speed + currentStrength * 0.3
        obs.angle += 0.015

        if (checkCollision(gs.player, obs)) {
          handleNonLethalHit(gs, obs)
        }

        if (obs.y > CANVAS_HEIGHT + 20) {
          gs.score += obs.points * gs.combo
          gs.obstacles.splice(i, 1)
        }

      } else if (obs.type === 'rock') {
        obs.y += obs.speed + currentStrength * 0.3
        obs.x += Math.sin(obs.phase + gs.waterOffset * 0.1) * 0.3

        if (checkCollision(gs.player, obs)) {
          handleNonLethalHit(gs, obs)
        }

        if (obs.y > CANVAS_HEIGHT + 20) {
          gs.score += obs.points * gs.combo
          gs.obstacles.splice(i, 1)
        }
      }
    }
  }

  const handleNonLethalHit = (gs, obs) => {
    if (gs.player.invincible <= 0) {
      gs.lives--
      gs.player.invincible = 120
      gs.screenShake = 10

      // Play hit sound
      audioManager.playHit()

      // Hit particles
      for (let j = 0; j < 10; j++) {
        gs.particles.push({
          x: gs.player.x,
          y: gs.player.y,
          vx: (Math.random() - 0.5) * 4,
          vy: (Math.random() - 0.5) * 4,
          life: 25,
          color: PALETTE.splash,
          size: 2
        })
      }

      if (gs.lives <= 0) {
        gameOver()
      }
    }
  }

  const checkEagleCollision = (player, eagle) => {
    // Eagle hitbox (talons area)
    const ex = eagle.x + 8
    const ey = eagle.y + eagle.height - 16
    const ew = eagle.width - 16
    const eh = 16

    const px = player.x - 10
    const py = player.y - 8
    const pw = 20
    const ph = 16

    return px < ex + ew && px + pw > ex && py < ey + eh && py + ph > ey
  }

  const checkBearCollision = (player, bear) => {
    // Bear paw hitbox - extends from the body
    let pawX, pawY, pawW, pawH

    if (bear.fromLeft) {
      pawX = bear.x + bear.width - 10
      pawY = bear.y + 15
      pawW = bear.pawExtend + 10
      pawH = 25
    } else {
      pawX = bear.x - bear.pawExtend
      pawY = bear.y + 15
      pawW = bear.pawExtend + 10
      pawH = 25
    }

    const px = player.x - 10
    const py = player.y - 8
    const pw = 20
    const ph = 16

    return px < pawX + pawW && px + pw > pawX && py < pawY + pawH && py + ph > pawY
  }

  const updateCollectibles = (gs) => {
    for (let i = gs.collectibles.length - 1; i >= 0; i--) {
      const col = gs.collectibles[i]

      col.y += 1 + Math.sin(col.phase) * 0.3
      col.phase += 0.1

      if (checkCollision(gs.player, col)) {
        // Play collect sound
        if (col.type === 'powerup') {
          audioManager.playPowerUp()
        } else {
          audioManager.playCollect()
        }

        // Check if combo increased
        const oldCombo = Math.floor(gs.combo)
        gs.score += col.points * gs.combo
        gs.power = Math.min(100, gs.power + col.power)
        gs.comboTimer = 90
        gs.combo = Math.min(5, gs.combo + (col.type === 'powerup' ? 1 : 0.25))

        if (Math.floor(gs.combo) > oldCombo) {
          audioManager.playCombo()
        }

        // Collect particles
        for (let j = 0; j < 8; j++) {
          gs.particles.push({
            x: col.x,
            y: col.y,
            vx: (Math.random() - 0.5) * 3,
            vy: (Math.random() - 0.5) * 3,
            life: 20,
            color: col.type === 'powerup' ? PALETTE.uiPower : PALETTE.uiHighlight,
            size: 2
          })
        }

        gs.collectibles.splice(i, 1)
        continue
      }

      if (col.y > CANVAS_HEIGHT + 20) {
        gs.collectibles.splice(i, 1)
      }
    }
  }

  const updateParticles = (gs) => {
    for (let i = gs.particles.length - 1; i >= 0; i--) {
      const p = gs.particles[i]
      p.x += p.vx
      p.y += p.vy
      p.vx *= 0.95
      p.vy *= 0.95
      p.vy += 0.1
      p.life--

      if (p.life <= 0) gs.particles.splice(i, 1)
    }
  }

  const updateBubbles = (gs) => {
    for (let i = gs.bubbles.length - 1; i >= 0; i--) {
      const b = gs.bubbles[i]
      b.x += Math.sin(Date.now() / 300 + i) * 0.2
      b.y += b.vy
      b.life--

      if (b.life <= 0 || b.y < -10) gs.bubbles.splice(i, 1)
    }
  }

  const checkCollision = (player, obj) => {
    const px = player.x - 10
    const py = player.y - 8
    const pw = 20
    const ph = 16

    return px < obj.x + obj.width &&
           px + pw > obj.x &&
           py < obj.y + obj.height &&
           py + ph > obj.y
  }

  const draw = (ctx, gs) => {
    ctx.save()

    // Screen shake
    if (gs.screenShake > 0.5) {
      ctx.translate(
        (Math.random() - 0.5) * gs.screenShake,
        (Math.random() - 0.5) * gs.screenShake
      )
    }

    // Draw water background
    drawWater(ctx, gs)

    // Draw bubbles
    drawBubbles(ctx, gs)

    // Draw collectibles
    gs.collectibles.forEach(col => drawCollectible(ctx, col, gs))

    // Draw player
    if (!gs.player.flash) {
      drawSprites.fish(ctx, gs.player, PALETTE)
    }

    // Draw obstacles
    gs.obstacles.forEach(obs => drawObstacle(ctx, obs, gs))

    // Draw particles
    drawParticles(ctx, gs)

    // Draw water foam overlay
    drawFoam(ctx, gs)

    // Draw UI
    drawUI(ctx, gs)

    ctx.restore()

    // Draw menus
    if (gs.status === 'menu') drawMenu(ctx, gs)
    if (gs.status === 'gameOver') drawGameOver(ctx, gs)
  }

  const drawWater = (ctx, gs) => {
    // Base gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT)
    gradient.addColorStop(0, PALETTE.waterDark)
    gradient.addColorStop(0.4, PALETTE.waterMid)
    gradient.addColorStop(1, PALETTE.waterLight)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Animated water lines (SNES style)
    ctx.strokeStyle = 'rgba(138, 200, 232, 0.15)'
    ctx.lineWidth = 2

    for (let y = 0; y < CANVAS_HEIGHT; y += 24) {
      const offset = (y + gs.waterOffset) % 32
      ctx.beginPath()
      for (let x = 0; x < CANVAS_WIDTH; x += 4) {
        const wy = y + Math.sin((x + gs.waterOffset) / 20) * 4
        if (x === 0) ctx.moveTo(x, wy)
        else ctx.lineTo(x, wy)
      }
      ctx.stroke()
    }

    // Vertical current streaks
    ctx.strokeStyle = 'rgba(138, 200, 232, 0.08)'
    for (let x = 16; x < CANVAS_WIDTH; x += 40) {
      const yOffset = (gs.waterOffset * 3 + x) % 150
      ctx.beginPath()
      ctx.moveTo(x, yOffset - 30)
      ctx.lineTo(x + 2, yOffset + 50)
      ctx.stroke()
    }
  }

  const drawBubbles = (ctx, gs) => {
    gs.bubbles.forEach(b => {
      const alpha = Math.min(1, b.life / 30)
      ctx.fillStyle = `rgba(200, 232, 248, ${alpha * 0.4})`
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2)
      ctx.fill()

      // Highlight
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.6})`
      ctx.fillRect(b.x - b.size/3, b.y - b.size/3, 1, 1)
    })
  }

  const drawCollectible = (ctx, col, gs) => {
    const bob = Math.sin(col.phase) * 3

    if (col.type === 'fish') {
      drawSprites.smallFish(ctx, col.x, col.y + bob, PALETTE)
    } else {
      drawSprites.powerup(ctx, col.x, col.y + bob, PALETTE)
    }
  }

  const drawObstacle = (ctx, obs, gs) => {
    ctx.save()

    switch (obs.type) {
      case 'rock':
        ctx.translate(obs.x + obs.width/2, obs.y + obs.height/2)
        if (obs.angle) ctx.rotate(obs.angle)
        drawSprites.rock(ctx, -obs.width/2, -obs.height/2, obs.width, obs.height, PALETTE)
        break
      case 'log':
        ctx.translate(obs.x + obs.width/2, obs.y + obs.height/2)
        if (obs.angle) ctx.rotate(obs.angle)
        drawSprites.log(ctx, -obs.width/2, -obs.height/2, obs.width, obs.height, PALETTE)
        break
      case 'eagle':
        // Eagle with dive animation
        ctx.translate(obs.x + obs.width/2, obs.y + obs.height/2)
        // Tilt based on movement
        const tilt = obs.state === 'diving' ? 0.3 * obs.facing : 0
        ctx.rotate(tilt)
        ctx.scale(obs.facing, 1)
        drawSprites.eagle(ctx, -obs.width/2, -obs.height/2, obs.width, obs.height, PALETTE, obs.frame, obs.state)
        break
      case 'bear':
        // Bear from side with extending paw
        drawSprites.bearFromSide(ctx, obs, PALETTE)
        break
    }

    ctx.restore()
  }

  const drawParticles = (ctx, gs) => {
    gs.particles.forEach(p => {
      const alpha = p.life / 30
      ctx.fillStyle = p.color
      ctx.globalAlpha = alpha
      ctx.fillRect(p.x - p.size/2, p.y - p.size/2, p.size, p.size)
    })
    ctx.globalAlpha = 1
  }

  const drawFoam = (ctx, gs) => {
    // Top foam gradient
    const foamGrad = ctx.createLinearGradient(0, 0, 0, 50)
    foamGrad.addColorStop(0, 'rgba(142, 200, 232, 0.7)')
    foamGrad.addColorStop(0.5, 'rgba(142, 200, 232, 0.3)')
    foamGrad.addColorStop(1, 'rgba(142, 200, 232, 0)')
    ctx.fillStyle = foamGrad
    ctx.fillRect(0, 0, CANVAS_WIDTH, 50)

    // Foam pixels at top
    ctx.fillStyle = PALETTE.waterFoam
    for (let x = 0; x < CANVAS_WIDTH; x += 8) {
      const h = 4 + Math.sin((x + gs.waterOffset) / 12) * 4
      ctx.fillRect(x, 0, 4, h)
    }

    // Side gradients
    const leftGrad = ctx.createLinearGradient(0, 0, 30, 0)
    leftGrad.addColorStop(0, 'rgba(142, 200, 232, 0.4)')
    leftGrad.addColorStop(1, 'rgba(142, 200, 232, 0)')
    ctx.fillStyle = leftGrad
    ctx.fillRect(0, 0, 30, CANVAS_HEIGHT)

    const rightGrad = ctx.createLinearGradient(CANVAS_WIDTH, 0, CANVAS_WIDTH - 30, 0)
    rightGrad.addColorStop(0, 'rgba(142, 200, 232, 0.4)')
    rightGrad.addColorStop(1, 'rgba(142, 200, 232, 0)')
    ctx.fillStyle = rightGrad
    ctx.fillRect(CANVAS_WIDTH - 30, 0, 30, CANVAS_HEIGHT)
  }

  const drawUI = (ctx, gs) => {
    // Score
    ctx.fillStyle = PALETTE.uiDark
    ctx.fillRect(4, 4, 80, 20)
    ctx.strokeStyle = PALETTE.uiBorder
    ctx.lineWidth = 2
    ctx.strokeRect(4, 4, 80, 20)

    ctx.fillStyle = PALETTE.uiText
    ctx.font = '10px monospace'
    ctx.fillText(`SCORE`, 8, 14)
    ctx.fillStyle = PALETTE.uiHighlight
    ctx.fillText(`${Math.floor(gs.score)}`, 8, 22)

    // Lives
    ctx.fillStyle = PALETTE.uiDark
    ctx.fillRect(CANVAS_WIDTH - 64, 4, 60, 16)
    ctx.strokeStyle = PALETTE.uiBorder
    ctx.strokeRect(CANVAS_WIDTH - 64, 4, 60, 16)

    for (let i = 0; i < gs.lives; i++) {
      drawSprites.heart(ctx, CANVAS_WIDTH - 60 + i * 18, 7, PALETTE)
    }

    // Power bar
    const barWidth = 80
    const barHeight = 8
    const barX = CANVAS_WIDTH / 2 - barWidth / 2
    const barY = CANVAS_HEIGHT - 16

    ctx.fillStyle = PALETTE.uiDark
    ctx.fillRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4)
    ctx.strokeStyle = PALETTE.uiBorder
    ctx.strokeRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4)

    ctx.fillStyle = PALETTE.uiPower
    ctx.fillRect(barX, barY, (gs.power / 100) * barWidth, barHeight)

    // Combo
    if (gs.combo > 1) {
      ctx.fillStyle = PALETTE.uiHighlight
      ctx.font = 'bold 12px monospace'
      ctx.fillText(`x${Math.floor(gs.combo)} COMBO`, CANVAS_WIDTH / 2 - 30, 40)
    }
  }

  const drawMenu = (ctx, gs) => {
    // Darken background
    ctx.fillStyle = 'rgba(26, 26, 46, 0.9)'
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Title
    ctx.fillStyle = PALETTE.uiHighlight
    ctx.font = 'bold 20px monospace'
    ctx.textAlign = 'center'
    ctx.fillText('SALMON RUN', CANVAS_WIDTH / 2, 100)

    ctx.fillStyle = PALETTE.waterFoam
    ctx.font = '12px monospace'
    ctx.fillText('WATERFALL SURGE', CANVAS_WIDTH / 2, 120)

    // Draw fish preview
    const previewFish = { x: CANVAS_WIDTH / 2, y: 180, facing: 1, frame: Math.floor(Date.now() / 150) % 4 }
    drawSprites.fish(ctx, previewFish, PALETTE)

    // Instructions - check for touch device
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0
    ctx.fillStyle = PALETTE.uiText
    ctx.font = '10px monospace'

    if (isTouchDevice) {
      ctx.fillText('◀ ▶ BUTTONS TO MOVE', CANVAS_WIDTH / 2, 240)
      ctx.fillText('SURGE BUTTON TO SWIM UP', CANVAS_WIDTH / 2, 260)
    } else {
      ctx.fillText('← → OR A/D TO MOVE', CANVAS_WIDTH / 2, 240)
      ctx.fillText('SPACE TO SURGE', CANVAS_WIDTH / 2, 260)
    }
    ctx.fillText('DODGE OBSTACLES', CANVAS_WIDTH / 2, 280)
    ctx.fillText('COLLECT FISH', CANVAS_WIDTH / 2, 300)

    // Start prompt
    ctx.fillStyle = PALETTE.uiHighlight
    ctx.font = 'bold 14px monospace'
    const blink = Math.floor(Date.now() / 500) % 2
    if (blink) ctx.fillText(isTouchDevice ? 'TAP TO START' : 'PRESS ENTER', CANVAS_WIDTH / 2, 380)

    // High score
    ctx.fillStyle = PALETTE.uiText
    ctx.font = '10px monospace'
    ctx.fillText(`HIGH SCORE: ${gs.highScore}`, CANVAS_WIDTH / 2, 420)

    ctx.textAlign = 'left'
  }

  const drawGameOver = (ctx, gs) => {
    ctx.fillStyle = 'rgba(46, 26, 26, 0.9)'
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    ctx.fillStyle = '#ff6b6b'
    ctx.font = 'bold 24px monospace'
    ctx.textAlign = 'center'
    ctx.fillText('GAME OVER', CANVAS_WIDTH / 2, 150)

    ctx.fillStyle = PALETTE.uiText
    ctx.font = '14px monospace'
    ctx.fillText(`SCORE: ${Math.floor(gs.score)}`, CANVAS_WIDTH / 2, 220)
    ctx.fillText(`DISTANCE: ${Math.floor(gs.distance)}m`, CANVAS_WIDTH / 2, 250)

    if (gs.score >= gs.highScore && gs.score > 0) {
      ctx.fillStyle = PALETTE.uiHighlight
      ctx.fillText('NEW HIGH SCORE!', CANVAS_WIDTH / 2, 290)
    } else {
      ctx.fillStyle = PALETTE.uiText
      ctx.fillText(`HIGH SCORE: ${gs.highScore}`, CANVAS_WIDTH / 2, 290)
    }

    ctx.fillStyle = PALETTE.uiHighlight
    ctx.font = 'bold 12px monospace'
    const blink = Math.floor(Date.now() / 500) % 2
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0
    if (blink) ctx.fillText(isTouchDevice ? 'TAP TO RETRY' : 'PRESS ENTER TO RETRY', CANVAS_WIDTH / 2, 380)

    ctx.textAlign = 'left'
  }

  return (
    <div className="game-container">
      <div className="game-wrapper">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="game-canvas"
          style={{ width: CANVAS_WIDTH * SCALE, height: CANVAS_HEIGHT * SCALE }}
        />
        <button
          className="mute-button"
          onClick={toggleMute}
          title={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </div>

      {/* Touch Controls - only visible on touch devices */}
      <div className="touch-controls">
        <div className="touch-controls-row touch-controls-movement">
          <button
            className="touch-button touch-left"
            onTouchStart={handleTouchStart('left')}
            onTouchEnd={handleTouchEnd('left')}
            onTouchCancel={handleTouchEnd('left')}
          >
            ◀
          </button>
          <button
            className="touch-button touch-right"
            onTouchStart={handleTouchStart('right')}
            onTouchEnd={handleTouchEnd('right')}
            onTouchCancel={handleTouchEnd('right')}
          >
            ▶
          </button>
        </div>
        <div className="touch-controls-row touch-controls-action">
          <button
            className="touch-button touch-surge"
            onTouchStart={handleTouchStart('surge')}
            onTouchEnd={handleTouchEnd('surge')}
            onTouchCancel={handleTouchEnd('surge')}
          >
            SURGE ⬆
          </button>
        </div>
      </div>
    </div>
  )
}

export default Game
