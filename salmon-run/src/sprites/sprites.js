// SNES-style pixel art sprite drawing functions
// All sprites are drawn procedurally with limited color palettes

export const drawSprites = {
  // Main player fish (salmon)
  fish: (ctx, player, palette) => {
    const { x, y, facing, frame, isSurging } = player
    const tailOffset = Math.sin(frame * 1.5) * 3

    ctx.save()
    ctx.translate(x, y)
    ctx.scale(facing, 1)

    // Body shadow
    ctx.fillStyle = palette.fishDark
    ctx.fillRect(-10, -4, 18, 12)

    // Main body
    ctx.fillStyle = palette.fishMid
    ctx.fillRect(-9, -5, 16, 10)

    // Body highlight
    ctx.fillStyle = palette.fishLight
    ctx.fillRect(-7, -5, 12, 4)

    // Belly
    ctx.fillStyle = palette.fishBelly
    ctx.fillRect(-6, 2, 10, 3)

    // Head/nose
    ctx.fillStyle = palette.fishMid
    ctx.fillRect(6, -3, 4, 6)
    ctx.fillStyle = palette.fishLight
    ctx.fillRect(7, -2, 3, 3)

    // Tail
    ctx.fillStyle = palette.fishDark
    ctx.fillRect(-14 + tailOffset, -2, 5, 4)
    ctx.fillStyle = palette.fishMid
    ctx.fillRect(-15 + tailOffset, -4, 3, 3)
    ctx.fillRect(-15 + tailOffset, 1, 3, 3)

    // Dorsal fin
    ctx.fillStyle = palette.fishDark
    ctx.fillRect(-2, -8, 6, 3)
    ctx.fillStyle = palette.fishMid
    ctx.fillRect(-1, -7, 4, 2)

    // Pectoral fin
    ctx.fillStyle = palette.fishDark
    ctx.fillRect(0, 4, 4, 3)

    // Eye
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(4, -3, 3, 3)
    ctx.fillStyle = '#000000'
    ctx.fillRect(5, -2, 2, 2)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(5, -2, 1, 1)

    // Surge effect (speed lines)
    if (isSurging) {
      ctx.fillStyle = 'rgba(255, 220, 150, 0.6)'
      ctx.fillRect(-18 + tailOffset, -1, 4, 2)
      ctx.fillRect(-22 + tailOffset, 0, 3, 1)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'
      ctx.fillRect(-20 + tailOffset, -2, 2, 1)
      ctx.fillRect(-20 + tailOffset, 2, 2, 1)
    }

    ctx.restore()
  },

  // Small collectible fish
  smallFish: (ctx, x, y, palette) => {
    ctx.save()
    ctx.translate(x, y)

    // Body
    ctx.fillStyle = '#4a9fff'
    ctx.fillRect(-6, -3, 10, 6)

    // Lighter top
    ctx.fillStyle = '#7abfff'
    ctx.fillRect(-5, -3, 8, 2)

    // Belly
    ctx.fillStyle = '#c8e8ff'
    ctx.fillRect(-4, 1, 6, 2)

    // Tail
    ctx.fillStyle = '#3a8fef'
    ctx.fillRect(-9, -2, 3, 4)

    // Eye
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(1, -2, 2, 2)
    ctx.fillStyle = '#000000'
    ctx.fillRect(2, -1, 1, 1)

    // Sparkle
    const sparkle = Math.floor(Date.now() / 100) % 4
    if (sparkle === 0) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(-2, -5, 2, 2)
    }

    ctx.restore()
  },

  // Power-up orb
  powerup: (ctx, x, y, palette) => {
    ctx.save()
    ctx.translate(x, y)

    const pulse = Math.sin(Date.now() / 150) * 2

    // Glow
    ctx.fillStyle = 'rgba(68, 153, 255, 0.3)'
    ctx.fillRect(-8 - pulse, -8 - pulse, 16 + pulse * 2, 16 + pulse * 2)

    // Outer
    ctx.fillStyle = '#2266aa'
    ctx.fillRect(-6, -6, 12, 12)

    // Inner
    ctx.fillStyle = '#4499ff'
    ctx.fillRect(-5, -5, 10, 10)

    // Highlight
    ctx.fillStyle = '#88ccff'
    ctx.fillRect(-4, -4, 4, 4)

    // Shine
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(-3, -3, 2, 2)

    ctx.restore()
  },

  // Rock obstacle
  rock: (ctx, x, y, w, h, palette) => {
    // Shadow
    ctx.fillStyle = palette.rockDark
    ctx.fillRect(x + 2, y + 2, w - 2, h - 2)

    // Base
    ctx.fillStyle = palette.rockMid
    ctx.fillRect(x, y, w - 2, h - 2)

    // Top highlight
    ctx.fillStyle = palette.rockLight
    ctx.fillRect(x + 2, y + 2, w - 8, h / 3)

    // Bright spot
    ctx.fillStyle = palette.rockHighlight
    ctx.fillRect(x + 4, y + 4, 4, 4)

    // Cracks/details
    ctx.fillStyle = palette.rockDark
    ctx.fillRect(x + w/3, y + h/2, 2, h/4)
    ctx.fillRect(x + w/2, y + h/3, 3, 2)
  },

  // Log obstacle
  log: (ctx, x, y, w, h, palette) => {
    // Shadow
    ctx.fillStyle = palette.logDark
    ctx.fillRect(x + 1, y + 2, w - 1, h - 2)

    // Base
    ctx.fillStyle = palette.logMid
    ctx.fillRect(x, y, w - 2, h - 2)

    // Wood grain lines
    ctx.fillStyle = palette.logDark
    for (let i = 0; i < w - 8; i += 8) {
      ctx.fillRect(x + 4 + i, y + 2, 1, h - 6)
    }

    // Highlight on top
    ctx.fillStyle = palette.logLight
    ctx.fillRect(x + 2, y + 1, w - 6, 3)

    // Bark texture
    ctx.fillStyle = palette.logHighlight
    ctx.fillRect(x + 6, y + 2, 3, 2)
    ctx.fillRect(x + w - 12, y + 2, 3, 2)

    // End caps
    ctx.fillStyle = palette.logLight
    ctx.fillRect(x, y + 2, 3, h - 6)
    ctx.fillRect(x + w - 5, y + 2, 3, h - 6)
  },

  // Eagle obstacle - swooping from above
  eagle: (ctx, x, y, w, h, palette, frame, state) => {
    const wingFlap = frame % 2 === 0 ? -6 : 6
    const isDiving = state === 'diving'

    // Shadow beneath eagle (on water)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)'
    ctx.fillRect(x + 8, y + h + 20, w - 16, 8)

    // Tail feathers (behind body)
    ctx.fillStyle = palette.eagleDark
    ctx.fillRect(x + w/2 - 8, y - 4, 16, 10)
    ctx.fillStyle = palette.eagleMid
    ctx.fillRect(x + w/2 - 6, y - 2, 12, 6)

    // Wings - large and spread
    ctx.fillStyle = palette.eagleDark
    // Left wing
    ctx.fillRect(x - 4, y + 8 + wingFlap, 20, 12)
    ctx.fillRect(x - 8, y + 10 + wingFlap, 12, 8)
    // Right wing
    ctx.fillRect(x + w - 16, y + 8 - wingFlap, 20, 12)
    ctx.fillRect(x + w - 4, y + 10 - wingFlap, 12, 8)

    // Wing mid tone
    ctx.fillStyle = palette.eagleMid
    ctx.fillRect(x, y + 10 + wingFlap, 14, 8)
    ctx.fillRect(x + w - 14, y + 10 - wingFlap, 14, 8)

    // Wing feather tips
    ctx.fillStyle = palette.eagleLight
    ctx.fillRect(x - 6, y + 12 + wingFlap, 6, 4)
    ctx.fillRect(x + w, y + 12 - wingFlap, 6, 4)

    // Body
    ctx.fillStyle = palette.eagleDark
    ctx.fillRect(x + w/2 - 10, y + 6, 20, 18)
    ctx.fillStyle = palette.eagleMid
    ctx.fillRect(x + w/2 - 8, y + 8, 16, 14)

    // White chest/belly
    ctx.fillStyle = '#e8e0d8'
    ctx.fillRect(x + w/2 - 5, y + 12, 10, 8)

    // Head (white like bald eagle)
    ctx.fillStyle = '#f0ece8'
    ctx.fillRect(x + w/2 - 7, y + 2, 14, 12)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x + w/2 - 5, y + 4, 10, 8)

    // Beak - pointing down when diving
    ctx.fillStyle = palette.eagleBeak
    if (isDiving) {
      ctx.fillRect(x + w/2 - 2, y + 12, 4, 8)
      ctx.fillRect(x + w/2 - 1, y + 18, 2, 4)
    } else {
      ctx.fillRect(x + w/2 - 2, y + 10, 4, 6)
    }

    // Eyes - fierce
    ctx.fillStyle = '#000000'
    ctx.fillRect(x + w/2 - 5, y + 6, 3, 3)
    ctx.fillRect(x + w/2 + 2, y + 6, 3, 3)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x + w/2 - 4, y + 6, 1, 1)
    ctx.fillRect(x + w/2 + 3, y + 6, 1, 1)

    // Talons - extended when diving
    ctx.fillStyle = palette.eagleBeak
    const talonExtend = isDiving ? 8 : 0
    // Left talon
    ctx.fillRect(x + w/2 - 8, y + h - 6 + talonExtend, 4, 6)
    ctx.fillRect(x + w/2 - 10, y + h - 2 + talonExtend, 2, 4)
    ctx.fillRect(x + w/2 - 6, y + h - 2 + talonExtend, 2, 4)
    // Right talon
    ctx.fillRect(x + w/2 + 4, y + h - 6 + talonExtend, 4, 6)
    ctx.fillRect(x + w/2 + 4, y + h - 2 + talonExtend, 2, 4)
    ctx.fillRect(x + w/2 + 8, y + h - 2 + talonExtend, 2, 4)

    // Claw tips
    ctx.fillStyle = '#1a1a1a'
    ctx.fillRect(x + w/2 - 10, y + h + 1 + talonExtend, 2, 2)
    ctx.fillRect(x + w/2 - 6, y + h + 1 + talonExtend, 2, 2)
    ctx.fillRect(x + w/2 + 4, y + h + 1 + talonExtend, 2, 2)
    ctx.fillRect(x + w/2 + 8, y + h + 1 + talonExtend, 2, 2)

  },

  // Bear obstacle (front view - unused but kept for reference)
  bear: (ctx, x, y, w, h, palette, frame) => {
    const swipe = frame % 2 === 0 ? 0 : 4

    // Body shadow
    ctx.fillStyle = palette.bearDark
    ctx.fillRect(x + 4, y + 12, w - 8, h - 14)

    // Body
    ctx.fillStyle = palette.bearMid
    ctx.fillRect(x + 6, y + 10, w - 12, h - 12)

    // Belly
    ctx.fillStyle = palette.bearLight
    ctx.fillRect(x + 12, y + 16, w - 24, h - 22)

    // Head
    ctx.fillStyle = palette.bearMid
    ctx.fillRect(x + w/2 - 10, y, 20, 16)

    // Ears
    ctx.fillStyle = palette.bearDark
    ctx.fillRect(x + w/2 - 12, y - 2, 6, 6)
    ctx.fillRect(x + w/2 + 6, y - 2, 6, 6)

    ctx.fillStyle = palette.bearSnout
    ctx.fillRect(x + w/2 - 10, y, 4, 4)
    ctx.fillRect(x + w/2 + 6, y, 4, 4)

    // Snout
    ctx.fillStyle = palette.bearSnout
    ctx.fillRect(x + w/2 - 6, y + 8, 12, 8)

    // Nose
    ctx.fillStyle = '#1a1a1a'
    ctx.fillRect(x + w/2 - 2, y + 10, 4, 3)

    // Eyes
    ctx.fillStyle = '#000000'
    ctx.fillRect(x + w/2 - 6, y + 4, 3, 3)
    ctx.fillRect(x + w/2 + 3, y + 4, 3, 3)

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x + w/2 - 5, y + 4, 1, 1)
    ctx.fillRect(x + w/2 + 4, y + 4, 1, 1)

    // Arms/paws
    ctx.fillStyle = palette.bearDark
    ctx.fillRect(x, y + 14 - swipe, 8, 12)
    ctx.fillRect(x + w - 8, y + 14 + swipe, 8, 12)

    ctx.fillStyle = palette.bearMid
    ctx.fillRect(x + 2, y + 16 - swipe, 5, 8)
    ctx.fillRect(x + w - 7, y + 16 + swipe, 5, 8)

    // Claws
    ctx.fillStyle = '#cccccc'
    ctx.fillRect(x, y + 24 - swipe, 2, 3)
    ctx.fillRect(x + 3, y + 24 - swipe, 2, 3)
    ctx.fillRect(x + w - 5, y + 24 + swipe, 2, 3)
    ctx.fillRect(x + w - 2, y + 24 + swipe, 2, 3)

    // Legs
    ctx.fillStyle = palette.bearDark
    ctx.fillRect(x + 8, y + h - 8, 8, 8)
    ctx.fillRect(x + w - 16, y + h - 8, 8, 8)
  },

  // Bear from side - reaching out with paw
  bearFromSide: (ctx, obs, palette) => {
    const { x, y, width: w, height: h, pawExtend, fromLeft, frame } = obs
    const breathe = Math.sin(Date.now() / 300) * 2

    ctx.save()

    if (!fromLeft) {
      // Flip for right side
      ctx.translate(x + w, y)
      ctx.scale(-1, 1)
      ctx.translate(0, 0)
    } else {
      ctx.translate(x, y)
    }

    // Bank/shore edge (rocky)
    ctx.fillStyle = '#4a5568'
    ctx.fillRect(-20, -10, 25, h + 20)
    ctx.fillStyle = '#5a6578'
    ctx.fillRect(-18, -8, 20, h + 16)
    ctx.fillStyle = '#6a7588'
    ctx.fillRect(-15, 0, 15, h)

    // Body behind bank (partially visible)
    ctx.fillStyle = palette.bearDark
    ctx.fillRect(-5, 5, 30, h - 10)
    ctx.fillStyle = palette.bearMid
    ctx.fillRect(0, 8, 25, h - 16)

    // Shoulder
    ctx.fillStyle = palette.bearDark
    ctx.fillRect(15, 10 + breathe, 20, 30)
    ctx.fillStyle = palette.bearMid
    ctx.fillRect(18, 13 + breathe, 15, 24)

    // Head - looking at water
    ctx.fillStyle = palette.bearDark
    ctx.fillRect(5, -5 + breathe, 28, 24)
    ctx.fillStyle = palette.bearMid
    ctx.fillRect(8, -2 + breathe, 22, 18)

    // Ear
    ctx.fillStyle = palette.bearDark
    ctx.fillRect(2, -10 + breathe, 10, 10)
    ctx.fillStyle = palette.bearSnout
    ctx.fillRect(4, -8 + breathe, 6, 6)

    // Snout pointing down toward water
    ctx.fillStyle = palette.bearSnout
    ctx.fillRect(24, 6 + breathe, 12, 10)
    ctx.fillStyle = palette.bearLight
    ctx.fillRect(26, 8 + breathe, 8, 6)

    // Nose
    ctx.fillStyle = '#1a1a1a'
    ctx.fillRect(32, 8 + breathe, 4, 4)

    // Eye - looking down
    ctx.fillStyle = '#000000'
    ctx.fillRect(20, 2 + breathe, 4, 4)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(21, 3 + breathe, 1, 1)

    // ARM/PAW reaching out - this is the dangerous part!
    const armY = 18 + breathe
    const pawShake = frame % 2 === 0 ? 0 : 2

    // Upper arm
    ctx.fillStyle = palette.bearDark
    ctx.fillRect(25, armY, 15 + pawExtend * 0.3, 18)
    ctx.fillStyle = palette.bearMid
    ctx.fillRect(28, armY + 3, 10 + pawExtend * 0.3, 12)

    // Forearm extending
    ctx.fillStyle = palette.bearDark
    ctx.fillRect(35 + pawExtend * 0.3, armY + 2, pawExtend * 0.7, 14)
    ctx.fillStyle = palette.bearMid
    ctx.fillRect(38 + pawExtend * 0.3, armY + 5, pawExtend * 0.7 - 6, 8)

    // PAW - large and dangerous
    if (pawExtend > 10) {
      const pawX = 35 + pawExtend - 5
      const pawY = armY + pawShake

      // Paw pad
      ctx.fillStyle = palette.bearDark
      ctx.fillRect(pawX, pawY, 20, 20)
      ctx.fillStyle = palette.bearMid
      ctx.fillRect(pawX + 2, pawY + 2, 16, 16)

      // Paw pad (palm)
      ctx.fillStyle = palette.bearSnout
      ctx.fillRect(pawX + 4, pawY + 6, 12, 10)

      // Toe pads
      ctx.fillStyle = palette.bearSnout
      ctx.fillRect(pawX + 2, pawY + 2, 4, 4)
      ctx.fillRect(pawX + 8, pawY + 1, 4, 4)
      ctx.fillRect(pawX + 14, pawY + 2, 4, 4)

      // CLAWS - sharp and scary!
      ctx.fillStyle = '#e8e0d0'
      ctx.fillRect(pawX + 2, pawY - 4, 3, 7)
      ctx.fillRect(pawX + 8, pawY - 6, 3, 8)
      ctx.fillRect(pawX + 14, pawY - 4, 3, 7)
      ctx.fillRect(pawX + 18, pawY + 1, 3, 6)

      // Claw tips
      ctx.fillStyle = '#1a1a1a'
      ctx.fillRect(pawX + 2, pawY - 5, 3, 2)
      ctx.fillRect(pawX + 8, pawY - 7, 3, 2)
      ctx.fillRect(pawX + 14, pawY - 5, 3, 2)
      ctx.fillRect(pawX + 18, pawY, 3, 2)

    }

    ctx.restore()
  },

  // Heart for lives display
  heart: (ctx, x, y, palette) => {
    ctx.fillStyle = '#cc3344'
    // Left bump
    ctx.fillRect(x, y + 2, 4, 4)
    ctx.fillRect(x + 1, y + 1, 4, 2)
    // Right bump
    ctx.fillRect(x + 6, y + 2, 4, 4)
    ctx.fillRect(x + 5, y + 1, 4, 2)
    // Bottom point
    ctx.fillRect(x + 2, y + 4, 6, 4)
    ctx.fillRect(x + 3, y + 8, 4, 2)
    ctx.fillRect(x + 4, y + 10, 2, 1)

    // Highlight
    ctx.fillStyle = '#ff6677'
    ctx.fillRect(x + 2, y + 2, 2, 2)
  }
}
