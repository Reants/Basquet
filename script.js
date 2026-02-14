// ============================================================
//  GRAND LINE BASKETBALL CHALLENGE — script.js
// ============================================================

// ----------- CONFIG -----------
const TOTAL_BALLS   = 10;   // cuántos hay que atrapar
const FALL_SPEED_MIN = 3000; // ms — más alto = más lento
const FALL_SPEED_MAX = 5500;
const SPAWN_DELAY    = 1200; // ms entre cada balón
const BALL_SIZE      = 64;   // px

// ----------- ESTADO -----------
let score       = 0;
let ballInGame  = false;
let gameRunning = false;
let spawnTimer  = null;

// ----------- REFERENCIAS DOM -----------
const sceneMenu   = document.getElementById('scene-menu');
const sceneGame   = document.getElementById('scene-game');
const sceneLetter = document.getElementById('scene-letter');

const btnStart    = document.getElementById('btn-start');
const ballsContainer = document.getElementById('balls-container');
const progressBar    = document.getElementById('progress-bar');
const scoreCount     = document.getElementById('score-count');
const missMsg        = document.getElementById('miss-message');

const letterButtons  = document.getElementById('letter-buttons');
const btnYes         = document.getElementById('btn-yes');
const btnNo          = document.getElementById('btn-no');
const responseYes    = document.getElementById('response-yes');
const responseNo     = document.getElementById('response-no');
const yesFallback    = document.getElementById('yes-fallback');
const noFallback     = document.getElementById('no-fallback');
const yesCharImg     = document.getElementById('yes-char-img');
const noCharImg      = document.getElementById('no-char-img');

// ----------- UTILS -----------
function rand(min, max) {
    return Math.random() * (max - min) + min;
}

function showScene(fromScene, toScene) {
    fromScene.style.opacity = '0';
    setTimeout(() => {
        fromScene.classList.remove('active');
        fromScene.style.display = 'none';
        fromScene.style.opacity = '';

        toScene.style.display = 'flex';
        toScene.classList.add('active');

        // trigger reflow para la transición
        void toScene.offsetWidth;
        toScene.style.opacity = '1';
    }, 400);
}

// ----------- AUDIO -----------
const bgMusic  = document.getElementById('bg-music');
const musicBtn = document.getElementById('music-btn');
let musicEnabled = false;

function playMusic() {
    if (!bgMusic) return;
    bgMusic.volume = 0.4;
    const promise = bgMusic.play();
    if (promise !== undefined) {
        promise.then(() => {
            musicEnabled = true;
            musicBtn.style.display = 'none'; // sonó bien, ocultamos el botón
        }).catch(() => {
            // el navegador bloqueó — mostramos el botón como rescate
            musicEnabled = false;
            musicBtn.textContent = '🔇 Activar música';
            musicBtn.classList.remove('playing');
            musicBtn.style.display = 'flex';
        });
    }
}

function toggleMusic() {
    if (!bgMusic) return;
    if (bgMusic.paused) {
        bgMusic.play().then(() => {
            musicEnabled = true;
            musicBtn.textContent = '🔊 Música';
            musicBtn.classList.add('playing');
        }).catch(err => console.warn('Audio bloqueado:', err));
    } else {
        bgMusic.pause();
        musicEnabled = false;
        musicBtn.textContent = '🔇 Música';
        musicBtn.classList.remove('playing');
    }
}

musicBtn.addEventListener('click', toggleMusic);

// ----------- ESCENA 1 → 2 -----------
btnStart.addEventListener('click', () => {
    playMusic(); // primer intento de reproducir al hacer clic
    showScene(sceneMenu, sceneGame);
    setTimeout(startGame, 700);
});

// ----------- JUEGO -----------
function startGame() {
    score      = 0;
    gameRunning = true;
    updateHUD();
    spawnNextBall();
}

function updateHUD() {
    scoreCount.textContent = `${score} / ${TOTAL_BALLS}`;
    const pct = (score / TOTAL_BALLS) * 100;
    progressBar.style.width = pct + '%';

    // iluminar bolitas del progreso
    const dots = document.querySelectorAll('.progress-balls span');
    dots.forEach((dot, i) => {
        dot.style.filter = i < score
            ? 'grayscale(0) opacity(1)'
            : 'grayscale(1) opacity(0.35)';
    });
}

function spawnNextBall() {
    if (!gameRunning) return;
    if (score >= TOTAL_BALLS) return;

    // espera un poco entre balones
    spawnTimer = setTimeout(() => {
        if (!gameRunning) return;
        createFallingBall();
    }, SPAWN_DELAY);
}

function createFallingBall() {
    if (!gameRunning) return;

    const ball = document.createElement('div');
    ball.className = 'falling-ball';
    ball.textContent = '🏀';

    const gameArea   = document.getElementById('game-area');
    const areaWidth  = gameArea.clientWidth;
    const areaHeight = gameArea.clientHeight;

    // posición horizontal aleatoria
    const xPos  = rand(20, areaWidth - BALL_SIZE - 20);
    const speed = rand(FALL_SPEED_MIN, FALL_SPEED_MAX);

    ball.style.left = xPos + 'px';
    ball.style.top  = '-80px';

    // duración de caída
    ball.style.animationDuration = speed + 'ms';
    ball.style.animation = `fallDown ${speed}ms linear forwards`;

    ballsContainer.appendChild(ball);
    ballInGame = true;

    // ------ click: atrapar ------
    ball.addEventListener('click', () => {
        if (!gameRunning) return;
        ball.classList.add('caught');

        score++;
        spawnCatchParticles(
            parseFloat(ball.style.left) + BALL_SIZE / 2,
            parseFloat(ball.getBoundingClientRect().top - gameArea.getBoundingClientRect().top) + BALL_SIZE / 2
        );

        setTimeout(() => ball.remove(), 400);
        updateHUD();

        if (score >= TOTAL_BALLS) {
            endGame();
        } else {
            spawnNextBall();
        }
    });

    // ------ timeout: se escapó ------
    const fallTimer = setTimeout(() => {
        if (!gameRunning) return;
        if (ball.parentNode) {
            ball.classList.add('missed');
            setTimeout(() => ball.remove(), 300);
            showMissMessage();
            spawnNextBall(); // el siguiente balón aparece aunque se haya escapado
        }
    }, speed);

    // si el jugador lo atrapa, cancelamos el timer
    ball.dataset.fallTimer = fallTimer;
}

function showMissMessage() {
    missMsg.classList.remove('show');
    void missMsg.offsetWidth; // reflow
    missMsg.classList.add('show');
    setTimeout(() => missMsg.classList.remove('show'), 1000);
}

function spawnCatchParticles(x, y) {
    const gameArea = document.getElementById('game-area');
    const emojis = ['✨', '⭐', '🌟', '💫', '🔥'];

    for (let i = 0; i < 6; i++) {
        const p = document.createElement('div');
        p.className = 'catch-particle';
        p.textContent = emojis[Math.floor(Math.random() * emojis.length)];

        const angle  = rand(0, 360);
        const dist   = rand(50, 100);
        const tx = Math.cos(angle * Math.PI / 180) * dist;
        const ty = Math.sin(angle * Math.PI / 180) * dist;

        p.style.left = x + 'px';
        p.style.top  = y + 'px';
        p.style.setProperty('--tx', tx + 'px');
        p.style.setProperty('--ty', ty + 'px');
        p.style.animationDelay = rand(0, 0.15) + 's';

        gameArea.appendChild(p);
        setTimeout(() => p.remove(), 800);
    }
}

function endGame() {
    gameRunning = false;
    clearTimeout(spawnTimer);

    // pequeña pausa dramática y luego muestra la carta
    setTimeout(() => {
        showScene(sceneGame, sceneLetter);
    }, 800);
}

// ----------- ESCENA 3: BOTONES -----------

btnYes.addEventListener('click', () => {
    letterButtons.classList.add('hidden');
    responseYes.classList.remove('hidden');

    // Si tiene imagen configurada la muestra, si no la del fallback
    if (yesCharImg.src && yesCharImg.src !== window.location.href) {
        yesCharImg.classList.remove('hidden');
        yesFallback.classList.add('hidden');
    } else {
        yesCharImg.classList.add('hidden');
        yesFallback.classList.remove('hidden');
    }

    launchCelebration();
});

btnNo.addEventListener('click', () => {
    letterButtons.classList.add('hidden');
    responseNo.classList.remove('hidden');

    if (noCharImg.src && noCharImg.src !== window.location.href) {
        noCharImg.classList.remove('hidden');
        noFallback.classList.add('hidden');
    } else {
        noCharImg.classList.add('hidden');
        noFallback.classList.remove('hidden');
    }
});

// Confeti de celebración para el Sí
function launchCelebration() {
    const container = document.querySelector('#scene-letter');
    const celebEmojis = ['🏴‍☠️', '⭐', '🌊', '⚓', '💛', '🌟', '🏀'];

    for (let i = 0; i < 18; i++) {
        setTimeout(() => {
            const el = document.createElement('div');
            el.textContent = celebEmojis[Math.floor(Math.random() * celebEmojis.length)];
            el.style.cssText = `
                position: fixed;
                font-size: ${rand(1.2, 2.5)}rem;
                left: ${rand(5, 95)}%;
                top: -3rem;
                z-index: 9999;
                pointer-events: none;
                animation: celebFall ${rand(1.5, 3)}s linear forwards;
                animation-delay: 0s;
            `;

            // Inyectar keyframe dinámico si no existe
            if (!document.getElementById('celebKeyframe')) {
                const style = document.createElement('style');
                style.id = 'celebKeyframe';
                style.textContent = `
                    @keyframes celebFall {
                        from { transform: translateY(0) rotate(0deg); opacity: 1; }
                        to   { transform: translateY(110vh) rotate(720deg); opacity: 0; }
                    }
                `;
                document.head.appendChild(style);
            }

            container.appendChild(el);
            setTimeout(() => el.remove(), 3500);
        }, i * 120);
    }
}

// ----------- GESTIÓN DE IMÁGENES -----------
// Detecta si el src de los <img> es válido para mostrarlos
window.addEventListener('load', () => {
    checkCharacterImage();
});

function checkCharacterImage() {
    const charImg = document.getElementById('character-img');
    const charPlaceholderInner = document.querySelector('.placeholder-inner');

    if (charImg && charImg.src && charImg.src !== window.location.href) {
        charImg.classList.remove('hidden');
        if (charPlaceholderInner) charPlaceholderInner.style.display = 'none';

        charImg.addEventListener('error', () => {
            charImg.classList.add('hidden');
            if (charPlaceholderInner) charPlaceholderInner.style.display = '';
        });
    }
}