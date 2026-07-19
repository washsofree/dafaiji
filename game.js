const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const BASE_WIDTH = 800;
const BASE_HEIGHT = 600;
let scale = 1;

canvas.width = BASE_WIDTH;
canvas.height = BASE_HEIGHT;

function resizeCanvas() {
    const container = canvas.parentElement;
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    
    const targetWidth = Math.min(containerWidth, containerHeight * (BASE_WIDTH / BASE_HEIGHT));
    const targetHeight = targetWidth * (BASE_HEIGHT / BASE_WIDTH);
    
    canvas.style.width = `${targetWidth}px`;
    canvas.style.height = `${targetHeight}px`;
    
    scale = targetWidth / BASE_WIDTH;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

let gameState = 'start';
let level = 1;
let score = 0;
let killCount = 0;
let killTarget = 100;
let superCharge = 0;
const superChargeNeeded = 25;

const player = {
    x: canvas.width / 2 - 25,
    y: canvas.height - 80,
    width: 50,
    height: 60,
    speed: 5,
    health: 100,
    maxHealth: 100,
    invincible: false,
    invincibleTime: 0
};

const keys = {
    w: false,
    a: false,
    s: false,
    d: false,
    e: false,
    q: false,
    x: false
};

const cooldowns = {
    e: 0,
    q: 0,
    x: 0
};
const cooldownTimes = {
    e: 5000,
    q: 5000,
    x: 0
};

let bullets = [];
let enemyBullets = [];
let enemies = [];
let beams = [];
let particles = [];
let miniPlanes = [];

let lastShot = 0;
const shotCooldown = 150;

let lastEnemySpawn = 0;
const enemySpawnInterval = 1500;
const maxEnemies = 15;

let boss = null;
let lastBossSpawn = 0;
const bossSpawnInterval = 3000;

function drawPlayer() {
    ctx.save();
    ctx.translate(player.x + player.width / 2, player.y + player.height / 2);
    
    if (player.invincible && Math.floor(player.invincibleTime / 100) % 2 === 0) {
        ctx.globalAlpha = 0.5;
    }
    
    // 绘制血条
    const barWidth = player.width;
    const barHeight = 6;
    const barY = -player.height / 2 - 15;
    const healthPercent = player.health / player.maxHealth;
    
    ctx.fillStyle = '#333';
    ctx.fillRect(-barWidth / 2, barY, barWidth, barHeight);
    
    ctx.fillStyle = healthPercent > 0.5 ? '#2ed573' : healthPercent > 0.25 ? '#ffa502' : '#ff4757';
    ctx.fillRect(-barWidth / 2, barY, barWidth * healthPercent, barHeight);
    
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(-barWidth / 2, barY, barWidth, barHeight);
    
    ctx.fillStyle = '#4ecdc4';
    ctx.beginPath();
    ctx.moveTo(0, -player.height / 2);
    ctx.lineTo(-player.width / 2, player.height / 2);
    ctx.lineTo(0, player.height / 3);
    ctx.lineTo(player.width / 2, player.height / 2);
    ctx.closePath();
    ctx.fill();
    
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
}

function drawEnemy(enemy) {
    ctx.save();
    ctx.translate(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
    
    const color = enemy.color || '#6c5ce7';
    
    ctx.fillStyle = color;
    ctx.beginPath();
    
    if (enemy.type === 'fast') {
        ctx.moveTo(0, enemy.height / 2);
        ctx.lineTo(-enemy.width / 2, -enemy.height / 2);
        ctx.lineTo(0, -enemy.height / 4);
        ctx.lineTo(enemy.width / 2, -enemy.height / 2);
        ctx.closePath();
    } else if (enemy.type === 'heavy') {
        ctx.moveTo(0, enemy.height / 2);
        ctx.lineTo(-enemy.width / 2, -enemy.height / 4);
        ctx.lineTo(-enemy.width / 3, -enemy.height / 2);
        ctx.lineTo(enemy.width / 3, -enemy.height / 2);
        ctx.lineTo(enemy.width / 2, -enemy.height / 4);
        ctx.closePath();
    } else if (enemy.type === 'small') {
        ctx.arc(0, 0, enemy.width / 2, Math.PI / 2, -Math.PI / 2);
        ctx.lineTo(0, enemy.height / 2);
        ctx.closePath();
    } else {
        ctx.moveTo(0, enemy.height / 2);
        ctx.lineTo(-enemy.width / 2, -enemy.height / 2);
        ctx.lineTo(0, -enemy.height / 3);
        ctx.lineTo(enemy.width / 2, -enemy.height / 2);
        ctx.closePath();
    }
    
    ctx.fill();
    
    ctx.strokeStyle = '#ff4757';
    ctx.lineWidth = enemy.type === 'small' ? 1 : 2;
    ctx.stroke();
    
    ctx.restore();
}

function drawBoss() {
    if (!boss) return;
    
    ctx.save();
    ctx.translate(boss.x + boss.width / 2, boss.y + boss.height / 2);
    
    ctx.fillStyle = '#6c5ce7';
    ctx.beginPath();
    ctx.moveTo(0, boss.height / 2);
    ctx.lineTo(-boss.width / 2, -boss.height / 2);
    ctx.lineTo(-boss.width / 3, 0);
    ctx.lineTo(0, -boss.height / 4);
    ctx.lineTo(boss.width / 3, 0);
    ctx.lineTo(boss.width / 2, -boss.height / 2);
    ctx.closePath();
    ctx.fill();
    
    ctx.strokeStyle = '#a29bfe';
    ctx.lineWidth = 4;
    ctx.stroke();
    
    ctx.fillStyle = '#fff';
    ctx.font = '20px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(boss.health / 100)}%`, 0, boss.height / 3);
    
    ctx.restore();
}

function drawBullet(bullet) {
    ctx.save();
    ctx.fillStyle = bullet.color || '#ffd700';
    if (bullet.radius) {
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
        ctx.fill();
    } else {
        ctx.fillRect(bullet.x - bullet.width / 2, bullet.y, bullet.width, bullet.height);
    }
    ctx.restore();
}

function drawBeam(beam) {
    ctx.save();
    
    const elapsed = Date.now() - beam.startTime;
    const progress = elapsed / beam.duration;
    const pulse = Math.sin(progress * Math.PI * 8) * 0.3 + 0.7;
    
    const gradient = ctx.createLinearGradient(beam.x, beam.y, beam.x, beam.y - beam.length);
    gradient.addColorStop(0, `rgba(0, 255, 255, ${pulse})`);
    gradient.addColorStop(0.3, `rgba(0, 255, 100, ${pulse})`);
    gradient.addColorStop(0.6, `rgba(50, 255, 50, ${pulse * 0.8})`);
    gradient.addColorStop(1, 'rgba(0, 255, 0, 0)');
    
    ctx.fillStyle = gradient;
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 15 + Math.sin(progress * Math.PI * 10) * 10;
    ctx.fillRect(beam.x - beam.width / 2, beam.y - beam.length, beam.width, beam.length);
    
    ctx.strokeStyle = `rgba(0, 255, 255, ${pulse})`;
    ctx.lineWidth = 2 + Math.sin(progress * Math.PI * 12) * 1;
    ctx.strokeRect(beam.x - beam.width / 2, beam.y - beam.length, beam.width, beam.length);
    
    ctx.shadowBlur = 0;
    
    for (let i = 0; i < 5; i++) {
        const sparkY = beam.y - beam.length * (Math.random() * 0.8 + 0.2);
        const sparkSize = 2 + Math.random() * 3;
        ctx.fillStyle = `rgba(255, 255, 200, ${Math.random() * 0.5 + 0.5})`;
        ctx.beginPath();
        ctx.arc(beam.x + (Math.random() - 0.5) * beam.width, sparkY, sparkSize, 0, Math.PI * 2);
        ctx.fill();
    }
    
    ctx.restore();
}

function drawParticle(p) {
    ctx.save();
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawMiniPlane(plane) {
    ctx.save();
    ctx.translate(plane.x + plane.width / 2, plane.y + plane.height / 2);
    
    const elapsed = Date.now() - plane.startTime;
    const pulse = Math.sin(elapsed * 0.005) * 0.2 + 0.8;
    
    ctx.shadowColor = '#fdcb6e';
    ctx.shadowBlur = 10 + Math.sin(elapsed * 0.008) * 5;
    
    ctx.fillStyle = `rgba(253, 203, 110, ${pulse})`;
    ctx.beginPath();
    ctx.moveTo(0, -plane.height / 2);
    ctx.lineTo(-plane.width / 2, plane.height / 2);
    ctx.lineTo(0, plane.height / 3);
    ctx.lineTo(plane.width / 2, plane.height / 2);
    ctx.closePath();
    ctx.fill();
    
    ctx.strokeStyle = `rgba(243, 156, 18, ${pulse})`;
    ctx.lineWidth = 1 + Math.sin(elapsed * 0.01) * 0.5;
    ctx.stroke();
    
    ctx.shadowBlur = 0;
    
    const flameSize = 5 + Math.sin(elapsed * 0.02) * 3;
    const flameGradient = ctx.createLinearGradient(0, plane.height / 3, 0, plane.height / 3 + flameSize);
    flameGradient.addColorStop(0, '#ff6b6b');
    flameGradient.addColorStop(0.5, '#ffa502');
    flameGradient.addColorStop(1, 'transparent');
    
    ctx.fillStyle = flameGradient;
    ctx.beginPath();
    ctx.moveTo(-5, plane.height / 3);
    ctx.lineTo(0, plane.height / 3 + flameSize);
    ctx.lineTo(5, plane.height / 3);
    ctx.closePath();
    ctx.fill();
    
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-5, -5, 2, 0, Math.PI * 2);
    ctx.arc(5, -5, 2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
    
    if (Math.random() < 0.3) {
        createParticle(plane.x + plane.width / 2, plane.y + plane.height, '#ffa502', 2);
    }
}

function createParticle(x, y, color, size = 3) {
    particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        size,
        color,
        life: 1
    });
}

function updatePlayer() {
    if (keys.w) player.y -= player.speed;
    if (keys.s) player.y += player.speed;
    if (keys.a) player.x -= player.speed;
    if (keys.d) player.x += player.speed;
    
    player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
    player.y = Math.max(0, Math.min(canvas.height - player.height, player.y));
    
    if (player.invincible) {
        player.invincibleTime -= 16;
        if (player.invincibleTime <= 0) {
            player.invincible = false;
        }
    }
    
    if (cooldowns.e > 0) cooldowns.e -= 16;
    if (cooldowns.q > 0) cooldowns.q -= 16;
    if (cooldowns.x > 0) cooldowns.x -= 16;
    
    updateCooldownUI();
}

function updateCooldownUI() {
    document.getElementById('cooldownE').style.width = `${Math.max(0, (cooldowns.e / cooldownTimes.e) * 100)}%`;
    document.getElementById('cooldownQ').style.width = `${Math.max(0, (cooldowns.q / cooldownTimes.q) * 100)}%`;
    const chargePercent = Math.min(100, (superCharge / superChargeNeeded) * 100);
    document.getElementById('cooldownX').style.width = `${100 - chargePercent}%`;
}

function shootBullet() {
    bullets.push({
        x: player.x + player.width / 2 - 3,
        y: player.y,
        width: 6,
        height: 15,
        speed: 8,
        damage: 10,
        color: '#ffd700'
    });
}

function useHeal() {
    if (cooldowns.e > 0 || player.health >= player.maxHealth) return;
    
    player.health = Math.min(player.maxHealth, player.health + 20);
    cooldowns.e = cooldownTimes.e;
    
    for (let i = 0; i < 10; i++) {
        createParticle(player.x + player.width / 2, player.y + player.height / 2, '#00ff00');
    }
}

function useBeam() {
    if (cooldowns.q > 0) return;
    
    const spawnX = player.x + player.width / 2 - 15;
    const spawnY = player.y - 40;
    
    miniPlanes.push({
        x: spawnX,
        y: spawnY,
        width: 30,
        height: 36,
        speed: 3,
        damage: 10,
        lifetime: 20000,
        startTime: Date.now(),
        lastShot: Date.now(),
        shotInterval: 500,
        offsetX: -30
    });
    
    miniPlanes.push({
        x: spawnX + 30,
        y: spawnY,
        width: 30,
        height: 36,
        speed: 3,
        damage: 10,
        lifetime: 20000,
        startTime: Date.now(),
        lastShot: Date.now(),
        shotInterval: 500,
        offsetX: 30
    });
    
    cooldowns.q = cooldownTimes.q;
    
    for (let i = 0; i < 15; i++) {
        createParticle(spawnX + 15, spawnY + 18, '#fdcb6e', 4);
    }
}

function useSuper() {
    if (superCharge < superChargeNeeded) return;
    
    const bulletCount = 150;
    const spread = Math.PI / 2;
    const targetAngle = -Math.PI / 2;
    
    for (let i = 0; i < bulletCount; i++) {
        const angle = targetAngle + (spread * (i / (bulletCount - 1)) - spread / 2);
        bullets.push({
            x: player.x + player.width / 2 - 3,
            y: player.y,
            width: 6,
            height: 15,
            speed: 8,
            damage: 10,
            color: '#ff6b6b',
            vx: Math.cos(angle) * 8,
            vy: Math.sin(angle) * 8
        });
    }
    
    superCharge = 0;
}

function spawnEnemy() {
    if (level === 3 && boss) return;
    
    const now = Date.now();
    if (now - lastEnemySpawn < enemySpawnInterval) return;
    if (enemies.length >= maxEnemies) return;
    
    lastEnemySpawn = now;
    
    const types = [
        { type: 'normal', width: 40, height: 50, speed: 1 + level * 0.3, health: 10, damage: 10, color: '#6c5ce7', shootInterval: 1000 },
        { type: 'fast', width: 30, height: 38, speed: 2.5 + level * 0.3, health: 10, damage: 10, color: '#00b894', shootInterval: 1200 },
        { type: 'heavy', width: 45, height: 55, speed: 0.8 + level * 0.2, health: 30, damage: 25, color: '#e17055', shootInterval: 800 },
        { type: 'small', width: 20, height: 25, speed: 1.5 + level * 0.3, health: 5, damage: 15, color: '#fdcb6e', shootInterval: 1500 }
    ];
    
    let weights = [0.5, 0.25, 0.15, 0.1];
    if (level >= 2) {
        weights = [0.35, 0.25, 0.25, 0.15];
    }
    
    const rand = Math.random();
    let cumWeight = 0;
    let selectedType = types[0];
    
    for (let i = 0; i < types.length; i++) {
        cumWeight += weights[i];
        if (rand < cumWeight) {
            selectedType = types[i];
            break;
        }
    }
    
    enemies.push({
        x: Math.random() * (canvas.width - selectedType.width),
        y: -selectedType.height,
        width: selectedType.width,
        height: selectedType.height,
        speed: selectedType.speed,
        health: selectedType.health,
        maxHealth: selectedType.health,
        damage: selectedType.damage,
        color: selectedType.color,
        type: selectedType.type,
        lastShot: now,
        shootInterval: selectedType.shootInterval
    });
}

function spawnBoss() {
    if (boss) return;
    
    boss = {
        x: canvas.width / 2 - 75,
        y: -150,
        width: 150,
        height: 120,
        speed: 2,
        health: 10000,
        maxHealth: 10000,
        lastShot: Date.now(),
        shootInterval: 1500,
        moveDirection: 1,
        summonTimer: 0
    };
}

function updateBullets() {
    bullets = bullets.filter(bullet => {
        if (bullet.vx !== undefined) {
            bullet.x += bullet.vx;
            bullet.y += bullet.vy;
        } else {
            bullet.y -= bullet.speed;
        }
        return bullet.y > -20 && bullet.y < canvas.height + 20 && bullet.x > -20 && bullet.x < canvas.width + 20;
    });
}

function updateEnemyBullets() {
    enemyBullets = enemyBullets.filter(bullet => {
        if (bullet.vx !== undefined) {
            bullet.x += bullet.vx;
        }
        bullet.y += bullet.speed;
        return bullet.y < canvas.height + 20 && bullet.x > -20 && bullet.x < canvas.width + 20;
    });
}

function updateEnemies() {
    enemies = enemies.filter(enemy => {
        enemy.y += enemy.speed;
        
        const dx = player.x + player.width / 2 - (enemy.x + enemy.width / 2);
        if (Math.abs(dx) > 5) {
            enemy.x += dx * 0.01;
        }
        
        const now = Date.now();
        if (now - enemy.lastShot > enemy.shootInterval) {
            enemy.lastShot = now;
            enemyBullets.push({
                x: enemy.x + enemy.width / 2 - 3,
                y: enemy.y + enemy.height,
                width: 6,
                height: 12,
                speed: 5,
                damage: enemy.damage || 10
            });
        }
        
        return enemy.y < canvas.height + 50;
    });
}

function updateMiniPlanes() {
    const now = Date.now();
    
    miniPlanes = miniPlanes.filter(plane => {
        const elapsed = now - plane.startTime;
        if (elapsed >= plane.lifetime) {
            return false;
        }
        
        plane.y = player.y - 40;
        plane.x = player.x + player.width / 2 - plane.width / 2 + plane.offsetX;
        
        if (now - plane.lastShot > plane.shotInterval) {
            plane.lastShot = now;
            bullets.push({
                x: plane.x + plane.width / 2 - 3,
                y: plane.y,
                width: 4,
                height: 10,
                speed: 10,
                damage: plane.damage,
                color: '#fdcb6e'
            });
        }
        
        return true;
    });
}

function updateBoss() {
    if (!boss) return;
    
    if (boss.y < 50) {
        boss.y += 2;
        return;
    }
    
    boss.x += boss.speed * boss.moveDirection;
    if (boss.x <= 0 || boss.x >= canvas.width - boss.width) {
        boss.moveDirection *= -1;
    }
    
    const now = Date.now();
    if (now - boss.lastShot > boss.shootInterval) {
        boss.lastShot = now;
        
        for (let i = -2; i <= 2; i++) {
            enemyBullets.push({
                x: boss.x + boss.width / 2 - 3,
                y: boss.y + boss.height,
                width: 6,
                height: 12,
                speed: 6,
                damage: 15,
                vx: i * 2
            });
        }
    }
    
    boss.summonTimer += 16;
    if (boss.summonTimer >= 5000 && enemies.length < maxEnemies) {
        boss.summonTimer = 0;
        enemies.push({
            x: Math.random() * (canvas.width - 50),
            y: -50,
            width: 40,
            height: 50,
            speed: 2,
            health: 10,
            maxHealth: 10,
            lastShot: now,
            shootInterval: 1000
        });
    }
}

function updateBeams() {
    const now = Date.now();
    beams = beams.filter(beam => {
        const elapsed = now - beam.startTime;
        if (elapsed >= beam.duration) return false;
        
        beam.x = player.x + player.width / 2;
        beam.y = player.y;
        
        return true;
    });
}

function updateParticles() {
    particles = particles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;
        p.size *= 0.98;
        return p.life > 0;
    });
}

function checkCollisions() {
    bullets.forEach((bullet, bi) => {
        enemies.forEach((enemy, ei) => {
            if (rectCollision(bullet, enemy)) {
                enemy.health -= bullet.damage;
                bullets.splice(bi, 1);
                
                for (let i = 0; i < 5; i++) {
                    createParticle(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ff4757');
                }
                
                if (enemy.health <= 0) {
                    enemies.splice(ei, 1);
                    score += 100;
                    killCount++;
                    superCharge++;
                    
                    for (let i = 0; i < 15; i++) {
                        createParticle(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ffd700', 5);
                    }
                    
                    checkLevelComplete();
                }
            }
        });
        
        if (boss && rectCollision(bullet, boss)) {
            boss.health -= bullet.damage;
            bullets.splice(bi, 1);
            
            for (let i = 0; i < 3; i++) {
                createParticle(bullet.x, bullet.y, '#a29bfe');
            }
            
            if (boss.health <= 0) {
                boss = null;
                score += 10000;
                checkLevelComplete();
            }
        }
    });
    
    beams.forEach(beam => {
        enemies.forEach((enemy, ei) => {
            if (rectCollision(beam, enemy)) {
                enemy.health -= 300;
                
                for (let i = 0; i < 5; i++) {
                    createParticle(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ff4757');
                }
                
                if (enemy.health <= 0) {
                    enemies.splice(ei, 1);
                    score += 100;
                    killCount++;
                    superCharge++;
                    
                    for (let i = 0; i < 15; i++) {
                        createParticle(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ffd700', 5);
                    }
                    
                    checkLevelComplete();
                }
            }
        });
        
        if (boss && rectCollision(beam, boss)) {
            boss.health -= 300;
            
            for (let i = 0; i < 5; i++) {
                createParticle(boss.x + boss.width / 2 + (Math.random() - 0.5) * boss.width, 
                               boss.y + boss.height / 2 + (Math.random() - 0.5) * boss.height, '#a29bfe');
            }
            
            if (boss.health <= 0) {
                boss = null;
                score += 10000;
                checkLevelComplete();
            }
        }
    });
    
    if (!player.invincible) {
        enemyBullets.forEach((bullet, i) => {
            if (rectCollision(bullet, player)) {
                enemyBullets.splice(i, 1);
                playerHit(10);
            }
        });
        
        enemies.forEach((enemy, i) => {
            if (rectCollision(enemy, player)) {
                enemies.splice(i, 1);
                playerHit(30);
            }
        });
    }
}

function rectCollision(a, b) {
    return a.x < b.x + b.width &&
           a.x + (a.width || 6) > b.x &&
           a.y < b.y + b.height &&
           a.y + (a.height || 6) > b.y;
}

function playerHit(damage) {
    player.health -= damage;
    player.invincible = true;
    player.invincibleTime = 1500;
    
    for (let i = 0; i < 20; i++) {
        createParticle(player.x + player.width / 2, player.y + player.height / 2, '#ff4757');
    }
    
    if (player.health <= 0) {
        gameOver();
    }
}

function checkLevelComplete() {
    if (level === 3) {
        if (!boss && enemies.length === 0) {
            levelComplete();
        }
    } else {
        if (killCount >= killTarget) {
            levelComplete();
        }
    }
}

function levelComplete() {
    if (level >= 3) {
        gameState = 'gameover';
        document.getElementById('gameOverTitle').textContent = '恭喜通关!';
    } else {
        gameState = 'levelclear';
    }
    
    document.getElementById('gameOver').style.display = gameState === 'gameover' ? 'flex' : 'none';
    document.getElementById('levelClear').style.display = gameState === 'levelclear' ? 'flex' : 'none';
}

function gameOver() {
    gameState = 'gameover';
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOver').style.display = 'flex';
}

function nextLevel() {
    level++;
    killTarget = level === 2 ? 200 : 0;
    killCount = 0;
    superCharge = 0;
    enemies = [];
    bullets = [];
    enemyBullets = [];
    beams = [];
    miniPlanes = [];
    
    if (level === 3) {
        spawnBoss();
    }
    
    document.getElementById('level').textContent = level;
    document.getElementById('kill-count').textContent = killCount;
    document.getElementById('kill-target').textContent = killTarget || 'Boss';
    document.getElementById('levelClear').style.display = 'none';
    gameState = 'playing';
}

function restartGame() {
    level = 1;
    score = 0;
    killCount = 0;
    killTarget = 100;
    superCharge = 0;
    player.x = canvas.width / 2 - 25;
    player.y = canvas.height - 80;
    player.health = player.maxHealth;
    enemies = [];
    bullets = [];
    enemyBullets = [];
    beams = [];
    particles = [];
    miniPlanes = [];
    boss = null;
    
    document.getElementById('level').textContent = level;
    document.getElementById('score').textContent = score;
    document.getElementById('kill-count').textContent = killCount;
    document.getElementById('kill-target').textContent = killTarget;
    document.getElementById('healthFill').style.width = '100%';
    document.getElementById('gameOver').style.display = 'none';
    gameState = 'playing';
}

function updateUI() {
    document.getElementById('score').textContent = score;
    document.getElementById('kill-count').textContent = killCount;
    const healthPercent = (player.health / player.maxHealth) * 100;
    document.getElementById('healthFill').style.width = `${healthPercent}%`;
}

function gameLoop() {
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#1a1a2e';
    for (let i = 0; i < 50; i++) {
        ctx.beginPath();
        ctx.arc(Math.random() * canvas.width, Math.random() * canvas.height, 1, 0, Math.PI * 2);
        ctx.fill();
    }
    
    if (gameState === 'playing') {
        updatePlayer();
        updateBullets();
        updateEnemyBullets();
        updateEnemies();
        updateBoss();
        updateMiniPlanes();
        updateParticles();
        checkCollisions();
        
        if (level !== 3) {
            spawnEnemy();
        }
        
        updateUI();
        
        drawPlayer();
        miniPlanes.forEach(drawMiniPlane);
        enemies.forEach(drawEnemy);
        drawBoss();
        bullets.forEach(drawBullet);
        enemyBullets.forEach(drawBullet);
        particles.forEach(drawParticle);
    }
    
    requestAnimationFrame(gameLoop);
}

document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key in keys) {
        keys[key] = true;
        
        if (key === 'e') useHeal();
        if (key === 'q') useBeam();
        if (key === 'x') useSuper();
    }
});

document.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (key in keys) {
        keys[key] = false;
    }
});

canvas.addEventListener('mousedown', shootBullet);

canvas.addEventListener('mousemove', () => {
    if (gameState === 'playing') {
        shootBullet();
    }
});

document.getElementById('startBtn').addEventListener('click', () => {
    document.getElementById('startScreen').style.display = 'none';
    gameState = 'playing';
});

document.getElementById('restartBtn').addEventListener('click', restartGame);
document.getElementById('nextLevelBtn').addEventListener('click', nextLevel);

const addMobileControl = (elementId, key, action) => {
    const el = document.getElementById(elementId);
    if (!el) return;
    
    const handleStart = (e) => {
        e.preventDefault();
        keys[key] = true;
        if (action) action();
    };
    
    const handleEnd = (e) => {
        e.preventDefault();
        keys[key] = false;
    };
    
    el.addEventListener('touchstart', handleStart, { passive: false });
    el.addEventListener('touchend', handleEnd, { passive: false });
    el.addEventListener('mousedown', handleStart);
    el.addEventListener('mouseup', handleEnd);
    el.addEventListener('mouseleave', handleEnd);
};

addMobileControl('dpadUp', 'w');
addMobileControl('dpadDown', 's');
addMobileControl('dpadLeft', 'a');
addMobileControl('dpadRight', 'd');

const shootArea = document.getElementById('shootArea');
if (shootArea) {
    let shootInterval = null;
    
    const startShooting = (e) => {
        e.preventDefault();
        if (gameState === 'playing') {
            shootBullet();
            shootInterval = setInterval(() => {
                if (gameState === 'playing') {
                    shootBullet();
                }
            }, 50);
        }
    };
    
    const stopShooting = (e) => {
        e.preventDefault();
        if (shootInterval) {
            clearInterval(shootInterval);
            shootInterval = null;
        }
    };
    
    shootArea.addEventListener('touchstart', startShooting, { passive: false });
    shootArea.addEventListener('touchend', stopShooting, { passive: false });
    shootArea.addEventListener('mousedown', startShooting);
    shootArea.addEventListener('mouseup', stopShooting);
    shootArea.addEventListener('mouseleave', stopShooting);
}

addMobileControl('mobileE', 'e', useHeal);
addMobileControl('mobileQ', 'q', useBeam);
addMobileControl('mobileX', 'x', useSuper);

gameLoop();