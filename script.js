// zen-commander - リズムタクティカルゲーム

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let animationId;

// ゲーム状態
const game = {
    state: 'start', // start, playing, battle, result
    bpm: 120,
    beatTime: 0,
    lastBeat: 0,
    beatCount: 0,
    input: [],
    pattern: [],
    accuracy: 100,
    combo: 0,
    score: 0,
    stage: 1,
    maxStages: 3,
    units: [],
    enemies: []
};

// コマンド定義
const COMMANDS = {
    attack: { pattern: ['○','○','○','○'], power: 10 },
    defend: { pattern: ['△','△','△','△'], defense: 15 },
    special: { pattern: ['○','○','△','△'], power: 25 }
};

// 初期化
function init() {
    resize();
    window.addEventListener('resize', resize);
    
    document.getElementById('start-btn').addEventListener('click', startGame);
    document.getElementById('retry-btn').addEventListener('click', () => {
        game.state = 'start';
        document.getElementById('result-screen').classList.remove('active');
        document.getElementById('start-screen').classList.add('active');
    });
    document.getElementById('share-btn').addEventListener('click', shareResult);
    
    // タッチ/クリック入力
    canvas.addEventListener('touchstart', handleInput, {passive: false});
    canvas.addEventListener('mousedown', handleInput);
    document.addEventListener('keydown', handleKeyInput);
    
    initUnits();
}

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

// ユニット初期化
function initUnits() {
    game.units = [
        { x: 100, y: canvas.height * 0.6, hp: 100, maxHp: 100, action: null },
        { x: 150, y: canvas.height * 0.55, hp: 100, maxHp: 100, action: null },
        { x: 200, y: canvas.height * 0.6, hp: 100, maxHp: 100, action: null }
    ];
    initEnemies();
}

function initEnemies() {
    const enemyCount = game.stage === 1 ? 2 : game.stage === 2 ? 3 : 4;
    game.enemies = [];
    for (let i = 0; i < enemyCount; i++) {
        game.enemies.push({
            x: canvas.width - 100 - i * 50,
            y: canvas.height * 0.5 + (i % 2) * 80,
            hp: 50 + game.stage * 20,
            maxHp: 50 + game.stage * 20,
            action: null
        });
    }
}

// ゲーム開始
function startGame() {
    game.state = 'playing';
    document.getElementById('start-screen').classList.remove('active');
    game.accuracy = 100;
    game.combo = 0;
    game.score = 0;
    game.beatTime = 0;
    game.lastBeat = performance.now();
    game.input = [];
    initUnits();
    gameLoop();
}

// ゲームループ
function gameLoop(timestamp) {
    if (game.state !== 'playing' && game.state !== 'battle') return;
    
    const now = performance.now();
    const beatDuration = 60000 / game.bpm;
    
    // ビート更新
    if (now - game.lastBeat >= beatDuration) {
        game.lastBeat += beatDuration;
        game.beatTime = (now - game.lastBeat) / beatDuration;
        game.beatCount = (game.beatCount + 1) % 4;
        onBeat(game.beatCount);
    } else {
        game.beatTime = (now - game.lastBeat) / beatDuration;
    }
    
    // UI更新
    updateRhythmCircles();
    
    // 描画
    draw();
    
    animationId = requestAnimationFrame(gameLoop);
}

// ビート処理
function onBeat(beatIndex) {
    // 4拍目で入力確定
    if (beatIndex === 0 && game.input.length >= 4) {
        processCommand();
    }
    
    // サウンドエフェクト（爽快な和太鼓風）
    playBeatSound(beatIndex === 0 ? 600 : 400);
}

// 入力処理（タップ/クリック）
function handleInput(e) {
    if (game.state !== 'playing') return;
    e.preventDefault();
    
    const isLong = e.type === 'touchstart' && e.touches[0].force > 0.5;
    const input = isLong ? '△' : '○';
    
    addInput(input);
}

// キーボード入力
function handleKeyInput(e) {
    if (game.state !== 'playing') return;
    
    if (e.code === 'Space' || e.code === 'ArrowDown') {
        addInput('○');
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'ArrowUp') {
        addInput('△');
    }
}

// 入力追加
function addInput(input) {
    if (game.input.length >= 4) return;
    
    game.input.push(input);
    updatePatternDisplay();
    
    // 入力タイミング判定
    const timingAccuracy = Math.abs(game.beatTime - 0.25);
    if (timingAccuracy < 0.1) {
        game.accuracy = Math.min(100, game.accuracy + 1);
        document.querySelector(`#c${game.input.length}`).classList.add('hit');
    } else {
        game.accuracy = Math.max(80, game.accuracy - 2);
    }
}

// パターン表示更新
function updatePatternDisplay() {
    const container = document.getElementById('input-pattern');
    container.innerHTML = '';
    
    game.input.forEach((icon, i) => {
        const div = document.createElement('div');
        div.className = 'input-icon filled';
        div.textContent = icon;
        container.appendChild(div);
    });
    
    // 残り枠
    for (let i = game.input.length; i < 4; i++) {
        const div = document.createElement('div');
        div.className = 'input-icon';
        container.appendChild(div);
    }
}

// リズムサークル更新
function updateRhythmCircles() {
    const circles = document.querySelectorAll('.circle');
    circles.forEach((c, i) => {
        c.classList.remove('active');
        if (i === game.beatCount) {
            c.classList.add('active');
        }
    });
}

// コマンド処理
function processCommand() {
    const pattern = game.input.join('');
    let command = null;
    
    if (pattern === '○○○○') command = 'attack';
    else if (pattern === '△△△△') command = 'defend';
    else if (pattern === '○○△△') command = 'special';
    
    if (command) {
        executeCommand(command);
        game.combo++;
    } else {
        game.combo = 0;
        game.accuracy = Math.max(80, game.accuracy - 5);
    }
    
    document.getElementById('combo').textContent = `コンボ: ${game.combo}`;
    document.getElementById('accuracy').textContent = `精度: ${Math.round(game.accuracy)}%`;
    
    game.input = [];
    updatePatternDisplay();
    document.querySelectorAll('.circle').forEach(c => c.classList.remove('hit'));
}

// コマンド実行
function executeCommand(command) {
    game.state = 'battle';
    
    // 部隊に命令
    game.units.forEach(u => {
        u.action = command;
        u.animFrame = 0;
    });
    
    // 自動戦闘開始
    setTimeout(() => {
        battlePhase(command);
    }, 500);
}

// 戦闘フェーズ
function battlePhase(command) {
    const cmd = COMMANDS[command];
    
    // ダメージ計算
    game.units.forEach(unit => {
        if (command === 'attack' || command === 'special') {
            // 敵に攻撃
            game.enemies.forEach(enemy => {
                enemy.hp -= cmd.power * (game.accuracy / 100);
            });
        }
    });
    
    // 敵の反撃
    if (command !== 'defend') {
        game.units.forEach(unit => {
            if (!game.enemies.every(e => e.hp <= 0)) {
                unit.hp -= 5;
            }
        });
    }
    
    // 勝利判定
    if (game.enemies.every(e => e.hp <= 0)) {
        game.stage++;
        if (game.stage > game.maxStages) {
            showResult();
        } else {
            initEnemies();
            game.state = 'playing';
        }
    } else if (game.units.every(u => u.hp <= 0)) {
        showResult(false);
    } else {
        setTimeout(() => {
            game.state = 'playing';
        }, 1000);
    }
    
    game.score += Math.round(cmd.power * game.accuracy);
}

// 描画
function draw() {
    ctx.fillStyle = '#0f0f23';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 背景エフェクト
    drawBackground();
    
    // 味方ユニット描画
    game.units.forEach((unit, i) => {
        drawUnit(unit, i, 'ally');
    });
    
    // 敵描画
    game.enemies.forEach((enemy, i) => {
        if (enemy.hp > 0) drawUnit(enemy, i, 'enemy');
    });
    
    // HPバー
    drawHpBars();
}

// 背景描
// 背景描画
function drawBackground() {
    // 禅をイメージした円
    ctx.strokeStyle = 'rgba(0, 212, 170, 0.1)';
    ctx.lineWidth = 2;
    
    for (let i = 1; i <= 5; i++) {
        ctx.beginPath();
        ctx.arc(canvas.width / 2, canvas.height * 0.7, i * 30, 0, Math.PI * 2);
        ctx.stroke();
    }
}

// ユニット描画
function drawUnit(unit, index, type) {
    const size = 40;
    
    ctx.save();
    ctx.translate(unit.x, unit.y);
    
    // ユニット本体
    ctx.fillStyle = type === 'ally' ? '#00d4aa' : '#ff6b6b';
    ctx.fillRect(-size/2, -size/2, size, size);
    
    // アクションエフェクト
    if (unit.action) {
        const alpha = 1 - (unit.animFrame || 0) / 30;
        ctx.strokeStyle = `rgba(255, 215, 0, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.strokeRect(-size/2 - 5, -size/2 - 5, size + 10, size + 10);
        unit.animFrame = (unit.animFrame || 0) + 1;
    }
    
    // 武器描画
    ctx.fillStyle = '#ffd700';
    if (type === 'ally') {
        ctx.fillRect(-size/2 - 10, -5, 10, 10); // 槍
    } else {
        ctx.fillRect(size/2, -5, 10, 10); // 武器
    }
    
    ctx.restore();
}

// HPバー描画
function drawHpBars() {
    // 味方HP
    game.units.forEach(unit => {
        const hpRatio = unit.hp / unit.maxHp;
        ctx.fillStyle = '#333';
        ctx.fillRect(unit.x - 20, unit.y - 35, 40, 6);
        ctx.fillStyle = hpRatio > 0.5 ? '#00d4aa' : '#ff6b6b';
        ctx.fillRect(unit.x - 20, unit.y - 35, 40 * hpRatio, 6);
    });
    
    // 敵HP
    game.enemies.forEach(enemy => {
        if (enemy.hp <= 0) return;
        const hpRatio = enemy.hp / enemy.maxHp;
        ctx.fillStyle = '#333';
        ctx.fillRect(enemy.x - 20, enemy.y - 35, 40, 6);
        ctx.fillStyle = hpRatio > 0.5 ? '#ff6b6b' : '#ffd700';
        ctx.fillRect(enemy.x - 20, enemy.y - 35, 40 * hpRatio, 6);
    });
}

// サウンド（Web Audio API）
function playBeatSound(frequency) {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.1);
    } catch (e) {
        // オーディオ非対応環境
    }
}

// リザルト表示
function showResult(cleared = true) {
    game.state = 'result';
    cancelAnimationFrame(animationId);
    
    if (cleared) {
        document.getElementById('final-accuracy').textContent = Math.round(game.accuracy) + '%';
        document.getElementById('final-score').textContent = game.score;
    } else {
        document.getElementById('final-accuracy').textContent = '失敗';
        document.getElementById('final-score').textContent = game.score;
    }
    
    document.getElementById('result-screen').classList.add('active');
}

// SNSシェア
function shareResult() {
    const text = `zen-commanderでスコア${game.score}点獲得！精度${Math.round(game.accuracy)}% #zencommander`;
    
    if (navigator.share) {
        navigator.share({
            title: 'zen-commander',
            text: text
        });
    } else {
        // Twitter/Xでシェア
        const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
    }
}

// 初期化実行
document.addEventListener('DOMContentLoaded', init);
