// State
let currentLevel = 2;
let questions = [];
let currentQuestionIndex = 0;
let score = 0;
let isAnimating = false;

// DOM Elements
const screens = {
  home: document.getElementById('home-screen'),
  quiz: document.getElementById('quiz-screen'),
  result: document.getElementById('result-screen')
};

const levelGrid = document.getElementById('level-grid');
const questionText = document.getElementById('question-text');
const answersGrid = document.getElementById('answers-grid');
const progressBar = document.getElementById('progress-bar');
const currentScoreElement = document.getElementById('current-score');
const feedbackOverlay = document.getElementById('feedback-overlay');
const finalScoreElement = document.getElementById('final-score');
const rewardArea = document.getElementById('reward-area');

// Audio (Synthesized)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  
  if (type === 'correct') {
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
    oscillator.frequency.exponentialRampToValueAtTime(1046.50, audioCtx.currentTime + 0.1); // C6
    gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.3);
  } else if (type === 'wrong') {
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(200, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.2);
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.3);
  } else if (type === 'tada') {
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
    oscillator.frequency.setValueAtTime(554.37, audioCtx.currentTime + 0.1);
    oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.2);
    gainNode.gain.setValueAtTime(0.4, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 1);
  }
}

// Generate Home Screen Levels
function initHome() {
  levelGrid.innerHTML = '';
  for (let i = 2; i <= 9; i++) {
    const btn = document.createElement('button');
    btn.className = `level-btn color-${i-2}`;
    btn.innerHTML = `${i}단`;
    btn.onclick = () => startQuiz(i);
    levelGrid.appendChild(btn);
  }
}

function switchScreen(screenName) {
  Object.values(screens).forEach(screen => {
    screen.classList.remove('active');
    setTimeout(() => {
      if(!screen.classList.contains('active')) {
        screen.classList.add('hidden');
      }
    }, 500); // Wait for transition
  });

  setTimeout(() => {
    screens[screenName].classList.remove('hidden');
    // small delay to allow display:block to apply before transition
    setTimeout(() => screens[screenName].classList.add('active'), 50);
  }, 500);
}

// Quiz Logic
function startQuiz(level) {
  currentLevel = level;
  score = 0;
  currentQuestionIndex = 0;
  questions = generateQuestions(level);
  
  currentScoreElement.innerText = '0';
  progressBar.style.width = '0%';
  
  switchScreen('quiz');
  loadQuestion();
}

function generateQuestions(level) {
  const q = [];
  // 10 random questions for this level
  for (let i = 0; i < 10; i++) {
    const multiplier = Math.floor(Math.random() * 9) + 1; // 1 to 9
    const answer = level * multiplier;
    
    // Generate 3 wrong answers
    let wrongAnswers = [];
    while (wrongAnswers.length < 3) {
      let wrongOffset = Math.floor(Math.random() * 5) + 1;
      let wrongAns = (Math.random() > 0.5) ? answer + wrongOffset : answer - wrongOffset;
      if (wrongAns <= 0) wrongAns = answer + wrongOffset + 2;
      
      if (wrongAns !== answer && !wrongAnswers.includes(wrongAns)) {
        wrongAnswers.push(wrongAns);
      }
    }
    
    const choices = [answer, ...wrongAnswers];
    // Shuffle choices
    choices.sort(() => Math.random() - 0.5);
    
    q.push({
      text: `${level} x ${multiplier} = ?`,
      answer: answer,
      choices: choices
    });
  }
  return q;
}

function loadQuestion() {
  isAnimating = false;
  const q = questions[currentQuestionIndex];
  
  // Re-trigger pop animation
  questionText.classList.remove('pop-in');
  void questionText.offsetWidth; // trigger reflow
  questionText.innerText = q.text;
  questionText.classList.add('pop-in');
  
  progressBar.style.width = `${(currentQuestionIndex / 10) * 100}%`;
  
  answersGrid.innerHTML = '';
  q.choices.forEach(choice => {
    const btn = document.createElement('button');
    btn.className = 'answer-btn';
    btn.innerText = choice;
    btn.onclick = () => handleAnswer(choice, btn);
    answersGrid.appendChild(btn);
  });
}

function handleAnswer(selectedChoice, btn) {
  if (isAnimating) return;
  isAnimating = true;
  
  const q = questions[currentQuestionIndex];
  const isCorrect = selectedChoice === q.answer;
  
  if (isCorrect) {
    playSound('correct');
    score += 10;
    currentScoreElement.innerText = score;
    btn.classList.add('correct');
    showFeedback('O');
  } else {
    playSound('wrong');
    btn.classList.add('wrong');
    
    // highlight correct answer
    Array.from(answersGrid.children).forEach(b => {
      if (parseInt(b.innerText) === q.answer) {
        b.classList.add('correct');
      }
    });

    showFeedback('X');
  }
  
  setTimeout(() => {
    currentQuestionIndex++;
    if (currentQuestionIndex < questions.length) {
      loadQuestion();
    } else {
      endQuiz();
    }
  }, 1000);
}

function showFeedback(type) {
  feedbackOverlay.innerHTML = '';
  feedbackOverlay.className = ''; 
  const el = document.createElement('div');
  el.className = `feedback-mark mark-${type.toLowerCase()}`;
  el.innerText = type;
  feedbackOverlay.appendChild(el);
}

function endQuiz() {
  progressBar.style.width = '100%';
  setTimeout(() => {
    finalScoreElement.innerText = `${score}점`;
    rewardArea.innerHTML = '';
    
    let numStars = Math.floor(score / 20); // max 5 stars
    for(let i=0; i<numStars; i++) {
        setTimeout(() => {
            const star = document.createElement('div');
            star.className = 'reward-star';
            star.innerText = '⭐';
            rewardArea.appendChild(star);
        }, i * 200);
    }

    if(score >= 80) playSound('tada');

    if (score === 100) {
      shootConfetti();
    }
    
    switchScreen('result');
  }, 500);
}

document.getElementById('btn-back').onclick = () => {
    switchScreen('home');
};

document.getElementById('btn-restart').onclick = () => {
    initHome();
    switchScreen('home');
};

// Simple Confetti effect
function shootConfetti() {
  const colors = ['#ff6b6b', '#feca57', '#1dd1a1', '#48dbfb', '#ff9ff3'];
  for (let i = 0; i < 50; i++) {
    const confetti = document.createElement('div');
    confetti.className = 'confetti';
    confetti.style.left = Math.random() * 100 + 'vw';
    confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    document.body.appendChild(confetti);
    
    const animation = confetti.animate([
      { transform: `translate3d(0,0,0) rotate(0deg)`, opacity: 1 },
      { transform: `translate3d(${Math.random()*200 - 100}px, ${window.innerHeight}px, 0) rotate(${Math.random()*720}deg)`, opacity: 0 }
    ], {
      duration: Math.random() * 2000 + 1000,
      easing: 'cubic-bezier(.37,0,.63,1)'
    });
    
    animation.onfinish = () => confetti.remove();
  }
}

// Start
initHome();
switchScreen('home');
