const DOM = {
    app: document.getElementById('app')
};

// Aliasing I18N for convenience
const t = (key, vars) => I18N.t(key, vars);

// --- Game State ---
const State = {
    players: [],
    totalRounds: 1,
    storyTime: 60,
    interrogationTime: 120,
    maxPasses: 1,
    currentRound: 1,
    currentPlayerIndex: 0,
    currentTopic: '',
    currentRole: '', // 'TRUTH' or 'LIE'
    
    // Voting phase state
    votingQueue: [],
    currentVoterIndex: 0,
    roundVotes: [], // { voterId, vote: 'TRUTH' | 'LIE' }
    
    // Timer instances
    activeTimer: null
};

// --- Core Engine ---
function navigate(renderFn) {
    if (State.activeTimer) {
        clearInterval(State.activeTimer);
        State.activeTimer = null;
    }
    DOM.app.innerHTML = '';
    const view = renderFn();
    view.classList.add('view-animate');
    DOM.app.appendChild(view);
}

function createElement(html) {
    const div = document.createElement('div');
    div.innerHTML = html.trim();
    return div.firstChild;
}

// --- Logic Helpers ---
function getRandomTopic() {
    const topics = I18N.getTopics();
    return topics[Math.floor(Math.random() * topics.length)];
}

function getRandomRole() {
    return Math.random() > 0.5 ? 'TRUTH' : 'LIE';
}

function getActivePlayer() {
    return State.players[State.currentPlayerIndex];
}

function getActiveVoter() {
    return State.votingQueue[State.currentVoterIndex];
}

function getEndGameBtn() {
    return `<button class="quit-btn" onclick="abortGame()">${t('endGameBtn')}</button>`;
}

window.abortGame = () => {
    navigate(renderGameOver);
};

// --- App Initialization ---
function init() {
    navigate(renderSetup);
}

// --- Views ---

function renderSetup() {
    const view = createElement(`
        <div class="center-content">
            <img src="${I18N.lang === 'tr' ? 'logo.png' : 'logo_eng.png'}" alt="Sana Yalan Borcum Mu Var?" style="max-width: 90%; height: auto; margin: 0 auto 24px auto; display: block;" />
            
            <div class="text-center mb-4" style="display:flex; justify-content:center; gap:8px;">
                <button id="howToPlayBtn" class="btn secondary" style="padding:10px 16px; font-size:0.9rem; width:auto; margin:0;">${t('howToPlay')}</button>
                <select id="langSelect" class="btn secondary" style="padding:10px 16px; font-size:0.9rem; width:auto; margin:0; text-align:center; outline:none; cursor:pointer; text-transform:none;">
                    <option value="tr" style="background-color: #000; color: #fff;" ${I18N.lang === 'tr' ? 'selected' : ''}>Türkçe</option>
                    <option value="en" style="background-color: #000; color: #fff;" ${I18N.lang === 'en' ? 'selected' : ''}>English</option>
                </select>
            </div>
            
            <!-- Fullscreen Hidden Modal -->
            <div id="howToPlayModal" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%; z-index:50; background:var(--bg-gradient); padding:20px; overflow-y:auto; overflow-x:hidden; flex-direction:column; justify-content:flex-start;">
                <div class="glass-card" style="margin:20px auto 40px auto; width:100%; max-width:440px; text-align:left; font-size:0.95rem; display:block;">
                    <h3 style="color:var(--primary); font-size:1.3rem; margin-bottom:16px; text-align:center;">${t('howToPlayTitle')}</h3>
                    <p style="text-align:left; margin-bottom:12px; font-style:italic;">${t('howToDesc1')}</p>
                    
                    <p style="text-align:left; margin-bottom:10px;">${t('howToRule1')}</p>
                    <p style="text-align:left; margin-bottom:10px;">${t('howToRule2')}</p>
                    <p style="text-align:left; margin-bottom:10px;">${t('howToRule3')}</p>
                    <p style="text-align:left; margin-bottom:10px;">${t('howToRule4')}</p>
                    <p style="text-align:left; margin-bottom:10px;">${t('howToRule5')}</p>
                    
                    <p style="text-align:center; color:var(--accent); font-weight:800; margin-bottom:0; font-size:1.05rem; margin-top:20px;">${t('howToEnding')}</p>
                    <button id="closeHowToBtn" class="btn mt-4">${t('close')}</button>
                </div>
            </div>

            <div class="glass-card mb-4" style="text-align:center;">
                <p>${t('setupSubtitle')}</p>
                <div class="input-group">
                    <input type="text" id="playerName" placeholder="${t('playerName')}" maxlength="15" autocomplete="off">
                    <button class="btn" id="addPlayerBtn" style="width:auto; margin:0;">${t('add')}</button>
                </div>
                <ul id="playerList" class="player-list mt-4"></ul>
            </div>
            
            <div class="glass-card mb-4">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                    <h3 style="color:var(--text-light); font-weight:600; font-size:1rem;">${t('roundCount')}</h3>
                    <select id="roundCount" style="background:rgba(0,0,0,0.5); color:white; border:none; padding:8px 12px; border-radius:8px; font-size:0.9rem; outline:none;">
                        <option value="1">${t('roundN', {N: 1})}</option>
                        <option value="2" selected>${t('roundN', {N: 2})}</option>
                        <option value="3">${t('roundN', {N: 3})}</option>
                        <option value="4">${t('roundN', {N: 4})}</option>
                        <option value="5">${t('roundN', {N: 5})}</option>
                    </select>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                    <h3 style="color:var(--text-light); font-weight:600; font-size:1rem;">${t('passCount')}</h3>
                    <select id="passCount" style="background:rgba(0,0,0,0.5); color:white; border:none; padding:8px 12px; border-radius:8px; font-size:0.9rem; outline:none;">
                        <option value="1">${t('passN', {N: 1})}</option>
                        <option value="2">${t('passN', {N: 2})}</option>
                        <option value="3" selected>${t('passN', {N: 3})}</option>
                        <option value="4">${t('passN', {N: 4})}</option>
                        <option value="5">${t('passN', {N: 5})}</option>
                    </select>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                    <h3 style="color:var(--text-light); font-weight:600; font-size:1rem;">${t('storyTime')}</h3>
                    <select id="storyTime" style="background:rgba(0,0,0,0.5); color:white; border:none; padding:8px 12px; border-radius:8px; font-size:0.9rem; outline:none;">
                        <option value="60">${t('minN', {N: 1})}</option>
                        <option value="120">${t('minN', {N: 2})}</option>
                        <option value="180" selected>${t('minN', {N: 3})}</option>
                        <option value="240">${t('minN', {N: 4})}</option>
                        <option value="300">${t('minN', {N: 5})}</option>
                    </select>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <h3 style="color:var(--text-light); font-weight:600; font-size:1rem;">${t('interrogationTime')}</h3>
                    <select id="interrogationTime" style="background:rgba(0,0,0,0.5); color:white; border:none; padding:8px 12px; border-radius:8px; font-size:0.9rem; outline:none;">
                        <option value="60">${t('minN', {N: 1})}</option>
                        <option value="120" selected>${t('minN', {N: 2})}</option>
                        <option value="180">${t('minN', {N: 3})}</option>
                    </select>
                </div>
            </div>

            <div class="spacer"></div>
            <button id="startGameBtn" class="btn primary-pulse">${t('startGame')}</button>
        </div>
    `);

    const input = view.querySelector('#playerName');
    const addBtn = view.querySelector('#addPlayerBtn');
    const startBtn = view.querySelector('#startGameBtn');
    const playerList = view.querySelector('#playerList');
    const roundSelect = view.querySelector('#roundCount');
    const passSelect = view.querySelector('#passCount');
    const storySelect = view.querySelector('#storyTime');
    const interrogationSelect = view.querySelector('#interrogationTime');
    const langSelect = view.querySelector('#langSelect');
    langSelect.value = I18N.lang; // Force synchronization
    
    // Language select
    langSelect.addEventListener('change', (e) => {
        I18N.setLang(e.target.value);
        navigate(renderSetup);
    });

    // How to play modal
    const howToPlayBtn = view.querySelector('#howToPlayBtn');
    const howToPlayModal = view.querySelector('#howToPlayModal');
    const closeHowToBtn = view.querySelector('#closeHowToBtn');

    howToPlayBtn.addEventListener('click', () => {
        howToPlayModal.style.display = 'flex';
    });

    closeHowToBtn.addEventListener('click', () => {
        howToPlayModal.style.display = 'none';
    });

    function updateList() {
        playerList.innerHTML = State.players.map((p, i) => `
            <li class="player-item">
                <span>👤 ${p.name}</span>
                <span style="color:var(--lie-accent); cursor:pointer; font-size:1.2rem;" onclick="removePlayer(${i})">×</span>
            </li>
        `).join('');
        playerList.style.display = State.players.length ? '' : 'none';
    }

    addBtn.addEventListener('click', () => {
        const name = input.value.trim();
        if (name && State.players.length < 10) {
            State.players.push({ id: Date.now(), name, score: 0, passesUsed: 0 });
            input.value = '';
            input.focus();
            updateList();
        }
    });

    input.addEventListener('keypress', (e) => {
        if(e.key === 'Enter') addBtn.click();
    });

    window.removePlayer = (idx) => {
        State.players.splice(idx, 1);
        updateList();
    };

    startBtn.addEventListener('click', () => {
        if (State.players.length < 2) {
            alert(t('minPlayersAlert'));
            return;
        }
        State.totalRounds = parseInt(roundSelect.value);
        State.maxPasses = parseInt(passSelect.value);
        State.storyTime = parseInt(storySelect.value);
        State.interrogationTime = parseInt(interrogationSelect.value);
        State.currentRound = 1;
        State.currentPlayerIndex = 0;
        startTurn();
    });

    updateList();
    return view;
}

function startTurn() {
    State.currentTopic = getRandomTopic();
    State.currentRole = getRandomRole(); // TRUTH or LIE
    State.roundVotes = [];
    navigate(renderPassPhone);
}

function renderPassPhone() {
    const player = getActivePlayer();
    const view = createElement(`
        <div class="center-content text-center">
            <h2 style="color:var(--text-muted); font-size:1.2rem;">${t('roundOutOf', {CURRENT: State.currentRound, TOTAL: State.totalRounds})}</h2>
            <div class="glass-card mb-4" style="margin-top:20px;">
                <div style="font-size:3rem; margin-bottom:16px;">📱</div>
                <h2>${t('turnOf', {PLAYER: player.name})}</h2>
                <p>${t('passPhoneTo', {PLAYER: player.name})}</p>
            </div>
            
            <div class="spacer"></div>
            <button id="readyBtn" class="btn primary-pulse">${t('imReady', {PLAYER: player.name})}</button>
            <div class="text-center">${getEndGameBtn()}</div>
        </div>
    `);

    view.querySelector('#readyBtn').addEventListener('click', () => navigate(renderSecretRole));
    return view;
}

function renderSecretRole() {
    const player = getActivePlayer();
    const remainingPasses = State.maxPasses - (player.passesUsed || 0);

    const passBtnHtml = remainingPasses > 0 
        ? `<button id="passTopicBtn" class="btn secondary mb-4" style="background:rgba(255,255,255,0.05); border:1px solid var(--accent); color:#fff; text-transform:none;">${t('passTopicBtn', {N: remainingPasses})}</button>`
        : '';

    const roleName = State.currentRole === 'TRUTH' ? t('truth') : t('lie');
    const roleDesc = State.currentRole === 'TRUTH' ? t('truthDesc') : t('lieDesc');

    const view = createElement(`
        <div class="center-content">
            <h2>${t('yourTask')}</h2>
            <div class="glass-card topic-box">
                <div style="color:var(--text-muted); font-size:0.9rem; text-transform:uppercase; letter-spacing:1px; margin-bottom:8px;">${t('topicLabel')}</div>
                <div class="topic-text">${State.currentTopic}</div>
            </div>
            
            <div class="glass-card text-center mb-4">
                <p style="margin:0;">${t('storyMustBe')}</p>
                <div class="role-reveal ${State.currentRole === 'TRUTH' ? 'role-truth' : 'role-lie'}">${roleName}</div>
                <p style="margin:0; font-size:0.95rem; color:white;">
                    ${roleDesc}
                </p>
            </div>
            
            <div class="big-timer" id="prepTimer">60</div>
            
            <div class="spacer"></div>
            ${passBtnHtml}
            <button id="startStoryBtn" class="btn">${t('startStoryBtn')}</button>
            <div class="text-center">${getEndGameBtn()}</div>
        </div>
    `);

    let timeLeft = 60;
    const timerEl = view.querySelector('#prepTimer');
    
    State.activeTimer = setInterval(() => {
        timeLeft--;
        timerEl.innerText = timeLeft.toString().padStart(2, '0');
        if (timeLeft <= 0) {
            clearInterval(State.activeTimer);
            navigate(renderStorytelling);
        }
    }, 1000);

    if (remainingPasses > 0) {
        view.querySelector('#passTopicBtn').addEventListener('click', () => {
            player.passesUsed = (player.passesUsed || 0) + 1;
            State.currentTopic = getRandomTopic();
            State.currentRole = getRandomRole(); 
            navigate(renderSecretRole); 
        });
    }

    view.querySelector('#startStoryBtn').addEventListener('click', () => navigate(renderStorytelling));
    return view;
}

function renderStorytelling() {
    const view = createElement(`
        <div class="center-content">
            <h2>${t('phase1')}</h2>
            <div class="glass-card text-center mb-4">
                <p style="margin-bottom:8px;">${t('phoneOnTable')}</p>
                <div style="color:var(--accent); font-weight:800; font-size:1.2rem; margin-bottom:16px;">${t('topicLabel')}: ${State.currentTopic}</div>
                <p style="font-size:0.9rem;">${t('narratorOnly')}</p>
            </div>
            
            <div class="glass-card" style="display:flex; justify-content:center; align-items:center; padding:32px;">
                 <div class="big-timer" id="storyTimer" style="margin:0;">0:00</div>
            </div>
           
            <div class="spacer"></div>
            <button id="endStoryBtn" class="btn secondary">${t('goInterrogationBtn')}</button>
            <div class="text-center">${getEndGameBtn()}</div>
        </div>
    `);

    let timeLeft = State.storyTime; 
    const timerEl = view.querySelector('#storyTimer');
    
    const updateTime = (time) => {
        const mins = Math.floor(time / 60);
        const secs = time % 60;
        timerEl.innerText = `${mins}:${secs.toString().padStart(2, '0')}`;
    };
    updateTime(timeLeft);
    
    State.activeTimer = setInterval(() => {
        timeLeft--;
        updateTime(timeLeft);
        if (timeLeft <= 0) {
            clearInterval(State.activeTimer);
            navigate(renderInterrogation);
        }
    }, 1000);

    view.querySelector('#endStoryBtn').addEventListener('click', () => navigate(renderInterrogation));
    return view;
}

function renderInterrogation() {
    const view = createElement(`
        <div class="center-content">
            <h2>${t('phase2')}</h2>
            <div class="glass-card text-center mb-4">
                <div style="color:var(--accent); font-weight:800; font-size:1.2rem; margin-bottom:16px;">${t('topicLabel')}: ${State.currentTopic}</div>
                <p style="font-size:0.9rem;">${t('rainQuestions')}</p>
            </div>
            
            <div class="glass-card" style="display:flex; justify-content:center; align-items:center; padding:32px;">
                 <div class="big-timer" id="interrogationTimer" style="margin:0;">0:00</div>
            </div>
           
            <div class="spacer"></div>
            <button id="endInterrogationBtn" class="btn secondary">${t('goVotingBtn')}</button>
            <div class="text-center">${getEndGameBtn()}</div>
        </div>
    `);

    let timeLeft = State.interrogationTime;
    const timerEl = view.querySelector('#interrogationTimer');
    
    const updateTime = (time) => {
        const mins = Math.floor(time / 60);
        const secs = time % 60;
        timerEl.innerText = `${mins}:${secs.toString().padStart(2, '0')}`;
    };
    updateTime(timeLeft);
    
    State.activeTimer = setInterval(() => {
        timeLeft--;
        updateTime(timeLeft);
        if (timeLeft <= 0) {
            clearInterval(State.activeTimer);
            startVotingPhase();
        }
    }, 1000);

    view.querySelector('#endInterrogationBtn').addEventListener('click', startVotingPhase);
    return view;
}

function startVotingPhase() {
    const activePlayer = getActivePlayer();
    State.votingQueue = State.players.filter(p => p.id !== activePlayer.id);
    State.currentVoterIndex = 0;
    navigate(renderVotingPass);
}

function renderVotingPass() {
    if (State.currentVoterIndex >= State.votingQueue.length) {
        return resolveRound();
    }

    const voter = getActiveVoter();
    const view = createElement(`
        <div class="center-content text-center">
            <h2>${t('secretVoting')}</h2>
            <div class="glass-card mb-4" style="margin-top:20px;">
                <div style="font-size:3rem; margin-bottom:16px;">🤫</div>
                <h2>${t('turnOf', {PLAYER: voter.name})}</h2>
                <p>${t('passToVoter', {PLAYER: voter.name})}</p>
            </div>
            
            <div class="spacer"></div>
            <button id="voterReadyBtn" class="btn primary-pulse">${t('areWeAlone', {PLAYER: voter.name})}</button>
            <div class="text-center">${getEndGameBtn()}</div>
        </div>
    `);

    view.querySelector('#voterReadyBtn').addEventListener('click', () => navigate(renderVoting));
    return view;
}

function renderVoting() {
    const voter = getActiveVoter();
    const activePlayer = getActivePlayer();
    
    const view = createElement(`
        <div class="center-content">
            <h2>${t('decisionTime')}</h2>
            <div class="glass-card text-center mb-4">
                <p>${t('doYouThink', {PLAYER: activePlayer.name})}</p>
            </div>
            
            <button id="voteTruthBtn" class="btn truth" style="padding: 24px;">${t('votedTruth')}</button>
            <button id="voteLieBtn" class="btn lie" style="padding: 24px;">${t('votedLie')}</button>
            
            <div class="spacer"></div>
            <div class="text-center">${getEndGameBtn()}</div>
        </div>
    `);

    function recordVote(voteValue) {
        State.roundVotes.push({ voterId: voter.id, vote: voteValue });
        State.currentVoterIndex++;
        navigate(renderVotingPass);
    }

    view.querySelector('#voteTruthBtn').addEventListener('click', () => recordVote('TRUTH'));
    view.querySelector('#voteLieBtn').addEventListener('click', () => recordVote('LIE'));
    
    return view;
}

function resolveRound() {
    const narrator = getActivePlayer();
    const actualRole = State.currentRole; 
    
    let narratorPoints = 0;
    let resultsHtml = '';
    
    State.roundVotes.forEach(v => {
        const voter = State.players.find(p => p.id === v.voterId);
        let guessedCorrect = (v.vote === actualRole);
        
        if (guessedCorrect) {
             voter.score += 1;
             resultsHtml += `<div class="player-item" style="border-left: 4px solid var(--truth-accent)">
                <span>🕵️ ${voter.name}</span> <span style="font-size:0.85rem; color:var(--text-muted);">${t('guessedCorrectly')}</span>
             </div>`;
        } else {
             narratorPoints += 1;
             resultsHtml += `<div class="player-item" style="border-left: 4px solid var(--lie-accent)">
                <span>🤡 ${voter.name}</span> <span style="font-size:0.85rem; color:var(--text-muted);">${t('fooled')}</span>
             </div>`;
        }
    });

    narrator.score += narratorPoints;

    navigate(() => renderRoundResult(narrator, actualRole, narratorPoints, resultsHtml));
}

function renderRoundResult(narrator, actualRole, narratorPoints, resultsHtml) {
    const isRoundOver = (State.currentPlayerIndex === State.players.length - 1);
    const roleText = actualRole === 'TRUTH' ? t('saidTruth') : t('saidLie');
    
    const view = createElement(`
        <div class="center-content">
            <h2>${t('theTruth')}</h2>
            <div class="glass-card text-center mb-4">
                <p style="margin:0">${t('actually', {PLAYER: narrator.name})}</p>
                <div class="role-reveal ${actualRole === 'TRUTH' ? 'role-truth' : 'role-lie'}">${roleText}</div>
                <div style="color:var(--accent); font-weight:800; font-size:1.5rem;">${t('pointsGained', {N: narratorPoints})}</div>
                <p style="font-size:0.9rem; margin-top:8px;">${t('trickedCount')}</p>
            </div>
            
            <h3 style="margin-bottom:12px;">${t('players')}</h3>
            <div style="max-height: 250px; overflow-y:auto; margin-bottom:24px;">
                ${resultsHtml}
            </div>
            
            <div class="spacer"></div>
            <button id="nextBtn" class="btn primary-pulse">${isRoundOver ? t('seeRoundEnd') : t('nextPlayer')}</button>
            <div class="text-center">${getEndGameBtn()}</div>
        </div>
    `);

    view.querySelector('#nextBtn').addEventListener('click', () => {
        State.currentPlayerIndex++;
        
        if (State.currentPlayerIndex >= State.players.length) {
            State.currentRound++;
            if (State.currentRound > State.totalRounds) {
                navigate(renderGameOver);
            } else {
                State.currentPlayerIndex = 0;
                startTurn();
            }
        } else {
            startTurn();
        }
    });
    
    return view;
}

function renderGameOver() {
    const sorted = [...State.players].sort((a, b) => b.score - a.score);
    const winner = sorted[0];
    const winnerName = winner ? winner.name : t('none');
    
    const playersHtml = sorted.map((p, i) => `
        <div class="player-item" style="${i===0 && p.score > 0 ? 'border: 2px solid var(--primary); background:rgba(139,92,246,0.2);' : ''}">
            <span>${i===0 && p.score > 0 ? '👑 ' : ''} ${i+1}. ${p.name}</span>
            <span class="player-score">${t('points', {N: p.score})}</span>
        </div>
    `).join('');

    const view = createElement(`
        <div class="center-content">
            <h1>${t('gameOver')}</h1>
            <div class="glass-card text-center mb-4">
                <h2 style="color:var(--primary); font-size:2rem; margin-bottom:8px;">${winnerName}</h2>
                <p>${t('allSecretsRevealed')}</p>
            </div>
            
            <h3>${t('scoreboard')}</h3>
            <div class="mb-4">
                ${playersHtml}
            </div>
            
            <div class="spacer"></div>
            <button id="restartBtn" class="btn">${t('newGame')}</button>
        </div>
    `);

    view.querySelector('#restartBtn').addEventListener('click', () => {
        State.players.forEach(p => { p.score = 0; p.passesUsed = 0; });
        State.currentRound = 1;
        State.currentPlayerIndex = 0;
        navigate(renderSetup);
    });
    
    return view;
}

// Start app
init();
