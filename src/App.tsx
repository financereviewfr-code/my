import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, Plus, Trash2, Edit2, ArrowUp, ArrowDown, Check, X, 
  Award, Search, Layers, Smartphone, Settings, RefreshCw, 
  Heart, UserPlus, Info, Save, FileSpreadsheet, Copy, CheckSquare, 
  Minimize2, Maximize2, AlertCircle, Sparkles, HelpCircle, ArrowLeftRight
} from 'lucide-react';
import { INITIAL_QUESTIONS, Question } from './questions';

interface Player {
  id: string;
  name: string;
  score: number;
  lives: number;
  active: boolean; // still has lives
  initialLives: number;
}

// Utility to normalize Arabic text for search and answer comparison
const normalizeArabicText = (text: string): string => {
  if (!text) return "";
  return text
    .trim()
    .toLowerCase()
    .replace(/[أإآءئؤ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ًٌٍَُِّْ]/g, '') // remove diacritics
    .replace(/\s+/g, ' '); // collapse double spaces
};

export default function App() {
  // Mobile/APK view states
  const [apkMode, setApkMode] = useState(true);
  const [currentTime, setCurrentTime] = useState("20:47");

  // Questions State (loads the 103 Arabic questions)
  const [questions, setQuestions] = useState<Question[]>(() => {
    const saved = localStorage.getItem('trivia_questions');
    return saved ? JSON.parse(saved) : INITIAL_QUESTIONS;
  });

  // Save questions to localStorage
  useEffect(() => {
    localStorage.setItem('trivia_questions', JSON.stringify(questions));
  }, [questions]);

  // Clock updating
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours().toString().padStart(2, '0');
      let minutes = now.getMinutes().toString().padStart(2, '0');
      setCurrentTime(`${hours}:${minutes}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  // Application Screen routing
  // tabs/screens: "setup" | "game" | "questions" | "bulk_add"
  const [activeTab, setActiveTab] = useState<"setup" | "questions" | "bulk_add" | "game">("setup");

  // Game/Player Configuration state
  const [players, setPlayers] = useState<Player[]>([
    { id: "p1", name: "أحمد", score: 0, lives: 3, active: true, initialLives: 3 },
    { id: "p2", name: "سلوى", score: 0, lives: 3, active: true, initialLives: 3 },
    { id: "p3", name: "يوسف", score: 0, lives: 3, active: true, initialLives: 3 },
  ]);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [startingLives, setStartingLives] = useState(3);
  const [activeLevels, setActiveLevels] = useState<number[]>([1, 2, 3]);

  // Active Game Play States
  const [gameState, setGameState] = useState<"not_started" | "playing" | "ended">("not_started");
  const [currentTurnPlayerIndex, setCurrentTurnPlayerIndex] = useState(0);
  const [usedQuestionIds, setUsedQuestionIds] = useState<number[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  
  // Interactive Turn Feedback
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [writtenAnswer, setWrittenAnswer] = useState("");
  const [answerChecked, setAnswerChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [eventLogs, setEventLogs] = useState<string[]>(["📱 نظام تريفيا APK جاهز للتشغيل!"]);

  // Game Mode Selection: "classic" (Survivor with hearts) OR "world_cup" (Tournament)
  const [playMode, setPlayMode] = useState<"classic" | "world_cup">("world_cup");

  // World Cup states
  const [wcQuestionsCount, setWcQuestionsCount] = useState<number>(5); // default 5 consecutive questions
  const [wcSelectedLevel, setWcSelectedLevel] = useState<number>(1); // 1 = Easy, 2 = Medium, 3 = Hard, 4 = Progressive
  const [wcMatches, setWcMatches] = useState<any[]>([]);
  const [wcRoundIndex, setWcRoundIndex] = useState<number>(0);
  const [wcRoundName, setWcRoundName] = useState<string>("");
  const [wcActiveMatchIdx, setWcActiveMatchIdx] = useState<number>(0);
  
  // World Cup Play details
  const [wcCurrentPlayerTurn, setWcCurrentPlayerTurn] = useState<1 | 2>(1); // 1 for Player 1, 2 for Player 2
  const [wcCurrentQuestionIdx, setWcCurrentQuestionIdx] = useState<number>(0); // 0 to wcQuestionsCount - 1
  const [wcCurrentQuestion, setWcCurrentQuestion] = useState<Question | null>(null);
  const [wcMatchStatus, setWcMatchStatus] = useState<"not_started" | "p1_intro" | "p1_playing" | "p1_finished" | "p2_intro" | "p2_playing" | "p2_finished" | "tiebreaker_intro" | "tiebreaker_p1" | "tiebreaker_p2" | "match_finished" | "tournament_ended">("not_started");
  
  // Tiebreaker sudden death states
  const [wcTiebreakerRound, setWcTiebreakerRound] = useState<number>(1);
  const [wcTiebreakerP1Correct, setWcTiebreakerP1Correct] = useState<boolean | null>(null);
  const [wcTiebreakerP2Correct, setWcTiebreakerP2Correct] = useState<boolean | null>(null);
  const [wcChampion, setWcChampion] = useState<Player | null>(null);

  // Search & Filter Questions admin state
  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<string>("all");

  // Single Question Modal State (Create or Edit)
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [modalType, setModalType] = useState<'MCQ' | 'written'>('MCQ');
  const [modalText, setModalText] = useState('');
  const [modalLevel, setModalLevel] = useState<number>(1);
  const [modalCategory, setModalCategory] = useState('قرآن كريم');
  const [modalOptions, setModalOptions] = useState<string[]>(['', '', '', '']);
  const [modalCorrectIdx, setModalCorrectIdx] = useState<number>(0);
  const [modalWrittenAnswer, setModalWrittenAnswer] = useState('');

  // Bulk Question Adder State
  const [bulkInputText, setBulkInputText] = useState("");
  const [parsedPreview, setParsedPreview] = useState<{
    valid: any[];
    invalid: { lineNum: number; text: string; reason: string }[];
  }>({ valid: [], invalid: [] });

  // Custom logging helper
  const addLog = (message: string) => {
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    setEventLogs(prev => [`[${timeStr}] ${message}`, ...prev.slice(0, 39)]);
  };

  // Pre-configured Random Names for easy adding
  const randomNames = ["فاطمة", "صالح", "إبراهيم", "مريم", "عبدالله", "نورة", "خالد", "زينب", "سعد"];
  const addRandomPlayer = () => {
    const existingNames = players.map(p => p.name);
    const available = randomNames.filter(name => !existingNames.includes(name));
    const nameToAdd = available.length > 0 ? available[Math.floor(Math.random() * available.length)] : `لاعب ${players.length + 1}`;
    
    const newPlayer: Player = {
      id: "p_" + Date.now() + Math.random().toString(36).substr(2, 4),
      name: nameToAdd,
      score: 0,
      lives: startingLives,
      active: true,
      initialLives: startingLives
    };
    setPlayers([...players, newPlayer]);
    addLog(`➕ تم تسجيل اللاعب: ${nameToAdd}`);
  };

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const trimName = newPlayerName.trim();
    if (!trimName) return;
    
    // Prevent duplicate names
    if (players.some(p => p.name.toLowerCase() === trimName.toLowerCase())) {
      alert("هذا الاسم موجود بالفعل، الرجاء كتابة اسم مختلف!");
      return;
    }

    const newPlayer: Player = {
      id: "p_" + Date.now(),
      name: trimName,
      score: 0,
      lives: startingLives,
      active: true,
      initialLives: startingLives
    };
    setPlayers([...players, newPlayer]);
    setNewPlayerName("");
    addLog(`➕ تم تسجيل اللاعب: ${trimName}`);
  };

  const handleDeletePlayer = (id: string, name: string) => {
    setPlayers(players.filter(p => p.id !== id));
    addLog(`🗑️ تم استبعاد اللاعب: ${name}`);
  };

  // Adjust Starting Lives for setup screen
  const handleStartingLivesChange = (val: number) => {
    const newVal = Math.max(1, Math.min(5, val));
    setStartingLives(newVal);
    setPlayers(prev => prev.map(p => ({ ...p, lives: newVal, initialLives: newVal })));
  };

  // Handle Level configuration toggle
  const toggleLevelFilter = (l: number) => {
    if (activeLevels.includes(l)) {
      if (activeLevels.length === 1) return; // keep at least one level active
      setActiveLevels(activeLevels.filter(item => item !== l));
    } else {
      setActiveLevels([...activeLevels, l].sort());
    }
  };

  // Game logic: Start Game
  const handleStartGame = () => {
    if (players.length < 2) {
      alert("يجب إضافة لاعبين اثنين على الأقل لبدء اللعبة!");
      return;
    }
    
    if (playMode === "world_cup") {
      startWorldCup();
      return;
    }
    
    // Reset players state (Classic Mode)
    const resetPlayers = players.map(p => ({
      ...p,
      score: 0,
      lives: startingLives,
      initialLives: startingLives,
      active: true
    }));
    
    setPlayers(resetPlayers);
    setUsedQuestionIds([]);
    setCurrentTurnPlayerIndex(0);
    setGameState("playing");
    setAnswerChecked(false);
    setSelectedOption(null);
    setWrittenAnswer("");
    setIsCorrect(null);
    setEventLogs([]);

    addLog("🎮 بدأت لعبة التقدير والمواجهة!");
    addLog(`👥 عدد المتنافسين: ${resetPlayers.length} لاعبين`);
    addLog(`❤️ عدد القلوب لكل لاعب: ${startingLives}`);
    
    // Pick the first question
    drawQuestionForPlayer(0, [], resetPlayers);
    setActiveTab("game");
  };

  // --- World Cup Helper Functions ---
  const startWorldCup = () => {
    addLog("🏆 تم إقامة قرعة بطولة كأس العالم للأولاد المسلمين!");
    
    const resetPlayers = players.map(p => ({
      ...p,
      score: 0,
      lives: 3,
      active: true,
      initialLives: 3
    }));
    setPlayers(resetPlayers);

    const firstRoundMatches = generateRoundMatches(resetPlayers);
    setWcMatches(firstRoundMatches);
    setWcRoundIndex(1);
    setWcRoundName(getWcRoundName(firstRoundMatches.length));
    setWcActiveMatchIdx(0);
    setWcChampion(null);
    setUsedQuestionIds([]);
    setGameState("playing");

    setAnswerChecked(false);
    setSelectedOption(null);
    setWrittenAnswer("");
    setIsCorrect(null);

    prepareWcMatch(0, firstRoundMatches);
    setActiveTab("game");
  };

  const generateRoundMatches = (activePlayersList: Player[]) => {
    // Shuffle
    const shuffled = [...activePlayersList].sort(() => Math.random() - 0.5);
    const roundMatches: any[] = [];
    
    for (let i = 0; i < shuffled.length; i += 2) {
      if (i + 1 < shuffled.length) {
        roundMatches.push({
          id: `wc_match_${Date.now()}_${i}`,
          player1: shuffled[i],
          player2: shuffled[i + 1],
          score1: 0,
          score2: 0,
          p1_answers: [],
          p2_answers: [],
          status: 'pending',
          winnerId: null,
          isBye: false
        });
      } else {
        // Odd number of players -> Player 1 gets a Bye
        roundMatches.push({
          id: `wc_match_${Date.now()}_${i}`,
          player1: shuffled[i],
          player2: null,
          score1: 0,
          score2: 0,
          p1_answers: [],
          p2_answers: [],
          status: 'completed',
          winnerId: shuffled[i].id,
          isBye: true
        });
        addLog(`🎁 قرعة كأس العالم: تأهل اللاعب الصغير [${shuffled[i].name}] تلقائياً للدور التالي بالقرعة الفردية الفريدة!`);
      }
    }
    return roundMatches;
  };

  const getWcRoundName = (matchesCount: number) => {
    if (matchesCount === 1) return "المباراة النهائية على الكأس الذهبي 🏆";
    if (matchesCount === 2) return "الدور نصف النهائي (دور الأربعة الجبار) ⚽";
    if (matchesCount === 4) return "ربع النهائي (الدور ربع النهائي) 🥅";
    return `التصفيات التمهيدية الأولى (${matchesCount} مباريات كأس) ⚔️`;
  };

  const prepareWcMatch = (matchIdx: number, matchesList = wcMatches) => {
    const match = matchesList[matchIdx];
    if (!match) return;

    setWcActiveMatchIdx(matchIdx);
    
    if (match.isBye) {
      setWcMatchStatus("match_finished");
      return;
    }

    setWcCurrentPlayerTurn(1);
    setWcCurrentQuestionIdx(0);
    setWcMatchStatus("p1_intro");
  };

  const drawWcQuestionSpec = (levelToUse: number) => {
    const pool = questions.filter(q => q.level === levelToUse && !usedQuestionIds.includes(q.id));
    let finalPool = pool;
    if (pool.length === 0) {
      finalPool = questions.filter(q => q.level === levelToUse);
      if (finalPool.length === 0) finalPool = questions;
    }

    const randomIdx = Math.floor(Math.random() * finalPool.length);
    const selectedQ = finalPool[randomIdx];

    setWcCurrentQuestion(selectedQ);
    setSelectedOption(null);
    setWrittenAnswer("");
    setAnswerChecked(false);
    setIsCorrect(null);
    setCurrentQuestion(selectedQ); // also update the legacy hook just in case
  };

  const checkWcAnswer = () => {
    if (!wcCurrentQuestion) return;
    if (wcCurrentQuestion.type === 'MCQ' && selectedOption === null) {
      alert("الرجاء اختيار أحد الخيارات للإجابة!");
      return;
    }
    if (wcCurrentQuestion.type === 'written' && !writtenAnswer.trim()) {
      alert("الرجاء كتابة الإجابة!");
      return;
    }

    let isAnswerCorrect = false;
    if (wcCurrentQuestion.type === 'MCQ') {
      isAnswerCorrect = selectedOption?.toString() === wcCurrentQuestion.correctAnswer;
    } else {
      const userNorm = normalizeArabicText(writtenAnswer);
      const correctNorm = normalizeArabicText(wcCurrentQuestion.correctAnswer);
      isAnswerCorrect = userNorm === correctNorm || 
                        (correctNorm.includes(userNorm) && userNorm.length > 1) ||
                        userNorm.includes(correctNorm);
    }

    setIsCorrect(isAnswerCorrect);
    setAnswerChecked(true);

    const updatedMatches = [...wcMatches];
    const match = updatedMatches[wcActiveMatchIdx];

    if (wcMatchStatus === "tiebreaker_p1" || wcMatchStatus === "tiebreaker_p2") {
      if (wcMatchStatus === "tiebreaker_p1") {
        setWcTiebreakerP1Correct(isAnswerCorrect);
        addLog(`⚽ ركلة ترجيح لـ [${match.player1.name}]: ${isAnswerCorrect ? "هدف قوووول رائع! ✅" : "ضاعت وتصدى لها العارضة! ❌"}`);
      } else {
        setWcTiebreakerP2Correct(isAnswerCorrect);
        addLog(`⚽ ركلة ترجيح لـ [${match.player2.name}]: ${isAnswerCorrect ? "هدف قوووول رائع! ✅" : "ضاعت وتصدى لها العارضة! ❌"}`);
      }
      return;
    }

    // Standard match play
    if (wcCurrentPlayerTurn === 1) {
      match.p1_answers.push(isAnswerCorrect);
      if (isAnswerCorrect) match.score1 += 1;
      addLog(`✨ [${match.player1.name}] سدد السؤال رقم [${wcCurrentQuestionIdx + 1}]: ${isAnswerCorrect ? "هدف دقيق! ⚽" : "تصدت لها العارضة! ❌"}`);
    } else {
      match.p2_answers.push(isAnswerCorrect);
      if (isAnswerCorrect) match.score2 += 1;
      addLog(`✨ [${match.player2.name}] سدد السؤال رقم [${wcCurrentQuestionIdx + 1}]: ${isAnswerCorrect ? "هدف دقيق! ⚽" : "تصدت لها العارضة! ❌"}`);
    }

    setWcMatches(updatedMatches);
    setUsedQuestionIds(prev => [...prev, wcCurrentQuestion.id]);
  };

  const nextWcQuestion = () => {
    // Check if in tiebreaker phase
    if (wcMatchStatus === "tiebreaker_p1") {
      setWcMatchStatus("tiebreaker_p2");
      const currentLevel = wcSelectedLevel === 4 ? 2 : wcSelectedLevel; // Medium-ish details for penalty keys
      drawWcQuestionSpec(currentLevel);
      return;
    }

    if (wcMatchStatus === "tiebreaker_p2") {
      evaluateTiebreakerTurn();
      return;
    }

    const nextIdx = wcCurrentQuestionIdx + 1;
    if (nextIdx < wcQuestionsCount) {
      setWcCurrentQuestionIdx(nextIdx);
      const level = wcSelectedLevel === 4 ? (wcRoundIndex === 1 ? 1 : wcRoundIndex === 2 ? 2 : 3) : wcSelectedLevel;
      drawWcQuestionSpec(level);
    } else {
      if (wcCurrentPlayerTurn === 1) {
        setWcMatchStatus("p1_finished");
      } else {
        evaluateWcMatchOutcome();
      }
    }
  };

  const evaluateWcMatchOutcome = () => {
    const updatedMatches = [...wcMatches];
    const match = updatedMatches[wcActiveMatchIdx];

    if (match.score1 === match.score2) {
      setWcMatchStatus("tiebreaker_intro");
      setWcTiebreakerRound(1);
      setWcTiebreakerP1Correct(null);
      setWcTiebreakerP2Correct(null);
      addLog(`🤝 تعادل حماسي [${match.score1} - ${match.score2}] بين [${match.player1.name}] و [${match.player2.name}]! ننتقل لركلات الترجيح.`);
    } else {
      const winner = match.score1 > match.score2 ? match.player1 : match.player2;
      match.winnerId = winner.id;
      match.status = 'completed';
      setWcMatches(updatedMatches);
      setWcMatchStatus("match_finished");
      addLog(`🏆 نهاية المباراة الإبداعية: تأهل [${winner.name}] بفوزه على خصمه [${match.score1} - ${match.score2}]!`);
    }
  };

  const evaluateTiebreakerTurn = () => {
    const updatedMatches = [...wcMatches];
    const match = updatedMatches[wcActiveMatchIdx];

    const p1_ok = wcTiebreakerP1Correct;
    const p2_ok = wcTiebreakerP2Correct;

    if (p1_ok && !p2_ok) {
      // P1 wins
      match.winnerId = match.player1.id;
      match.status = 'completed';
      match.score1 += 1; // boost score to show win in penalties
      setWcMatches(updatedMatches);
      setWcMatchStatus("match_finished");
      addLog(`👑 فائز بركلات الترجيح المفاجئة: يتأهل [${match.player1.name}] إلى الدور القادم بعد صمود بطولي!`);
    } else if (!p1_ok && p2_ok) {
      // P2 wins
      match.winnerId = match.player2.id;
      match.status = 'completed';
      match.score2 += 1;
      setWcMatches(updatedMatches);
      setWcMatchStatus("match_finished");
      addLog(`👑 فائز بركلات الترجيح المفاجئة: يتأهل [${match.player2.name}] إلى الدور القادم بعد صمود بطولي!`);
    } else {
      // Both got it or both missed!
      setWcTiebreakerRound(prev => prev + 1);
      setWcTiebreakerP1Correct(null);
      setWcTiebreakerP2Correct(null);
      setWcMatchStatus("tiebreaker_intro");
      addLog(`⚡ ما زال التعادل مستمراً! ركلات ترجيح إضافية لتحديد الفائز.`);
    }
  };

  const advanceWcTournament = () => {
    // Check if there is a next match in this round
    const nextMatchIdx = wcActiveMatchIdx + 1;
    if (nextMatchIdx < wcMatches.length) {
      setWcActiveMatchIdx(nextMatchIdx);
      prepareWcMatch(nextMatchIdx);
    } else {
      // All matches in current round are completed! Gather winners.
      const winnersIds = wcMatches.map(m => m.winnerId).filter(Boolean);
      const roundWinners = players.filter(p => winnersIds.includes(p.id));

      if (roundWinners.length === 1) {
        // We have a single champion!
        setWcChampion(roundWinners[0]);
        setWcMatchStatus("tournament_ended");
        setGameState("ended");
        addLog(`👑 البطل المتوج: نبارك للبطل الصاعد [${roundWinners[0].name}] فوزه بكأس صغار المسلمين الدينية! 🏆⚽`);
      } else if (roundWinners.length === 0) {
        // Fallback
        setWcChampion(players[0]);
        setWcMatchStatus("tournament_ended");
        setGameState("ended");
      } else {
        // Create matches for the next round
        const nextRoundMatches = generateRoundMatches(roundWinners);
        setWcMatches(nextRoundMatches);
        setWcRoundIndex(prev => prev + 1);
        setWcRoundName(getWcRoundName(nextRoundMatches.length));
        setWcActiveMatchIdx(0);
        setWcChampion(null);
        prepareWcMatch(0, nextRoundMatches);
        addLog(`📈 الانتقال إلى جولة جديدة [${getWcRoundName(nextRoundMatches.length)}]! عدد المؤهلين: ${roundWinners.length} أبطال.`);
      }
    }
  };

  // Drawing Question with Level Progression (Level 1 first, then 2, then 3)
  const drawQuestionForPlayer = (
    playerIdx: number, 
    usedIds: number[] = usedQuestionIds, 
    currentPlayersList: Player[] = players
  ) => {
    const currentPlayer = currentPlayersList[playerIdx];
    if (!currentPlayer || !currentPlayer.active) return;

    // Filter questions that are in active levels AND have not been used
    const pool = questions.filter(q => activeLevels.includes(q.level) && !usedIds.includes(q.id));

    if (pool.length === 0) {
      // All questions are exhausted for active levels!
      addLog("⚠️ نفذت جميع أسئلة المستويات المحددة! سيتم تحديد الفائز بناءً على النقاط الحالية.");
      endGame(currentPlayersList);
      return;
    }

    // Level Progression Logic: Prioritize lowest active difficulty level
    // Find earliest active level available in the remaining pool
    const availablePoolLevels = Array.from(new Set(pool.map(q => q.level))).sort((a,b) => Number(a) - Number(b));
    const targetLevel = availablePoolLevels[0]; // pick lowest level available (e.g. lvl 1, if empty then 2, if empty then 3)

    const progressivePool = pool.filter(q => q.level === targetLevel);
    
    // Select one randomly
    const randomIdx = Math.floor(Math.random() * progressivePool.length);
    const selectedQ = progressivePool[randomIdx];

    setCurrentQuestion(selectedQ);
    setSelectedOption(null);
    setWrittenAnswer("");
    setAnswerChecked(false);
    setIsCorrect(null);

    addLog(`🎲 دور اللاعب: ${currentPlayer.name} | سؤال صعوبة [${selectedQ.level === 1 ? 'سهل' : selectedQ.level === 2 ? 'متوسط' : 'صعب'}] في التصنيف [${selectedQ.category}]`);
  };

  // Checking MCQ answer
  const handleSelectMCQ = (idx: number) => {
    if (answerChecked) return;
    setSelectedOption(idx);
  };

  const handleCheckAnswer = () => {
    if (!currentQuestion) return;
    if (currentQuestion.type === 'MCQ' && selectedOption === null) {
      alert("الرجاء اختيار أحد الخيارات للإجابة!");
      return;
    }
    if (currentQuestion.type === 'written' && !writtenAnswer.trim()) {
      alert("الرجاء كتابة الإجابة في الحقل المخصص!");
      return;
    }

    let isAnswerCorrect = false;

    if (currentQuestion.type === 'MCQ') {
      isAnswerCorrect = selectedOption?.toString() === currentQuestion.correctAnswer;
    } else {
      // Written answers evaluation with Arabic Normalizations
      const userNorm = normalizeArabicText(writtenAnswer);
      const correctNorm = normalizeArabicText(currentQuestion.correctAnswer);
      
      // Let's check for exact matches, or common parts
      isAnswerCorrect = userNorm === correctNorm || 
                        correctNorm.includes(userNorm) && userNorm.length > 2 ||
                        userNorm.includes(correctNorm);
    }

    const updatedPlayers = [...players];
    const currentPlayer = updatedPlayers[currentTurnPlayerIndex];

    setIsCorrect(isAnswerCorrect);
    setAnswerChecked(true);

    if (isAnswerCorrect) {
      currentPlayer.score += 10;
      addLog(`✨ أحسنت! إجابة صحيحة من [${currentPlayer.name}] 🌟 (+10 نقاط)`);
    } else {
      currentPlayer.lives = Math.max(0, currentPlayer.lives - 1);
      
      let correctHint = "";
      if (currentQuestion.type === 'MCQ') {
        correctHint = currentQuestion.options ? currentQuestion.options[parseInt(currentQuestion.correctAnswer)] : "";
      } else {
        correctHint = currentQuestion.correctAnswer;
      }
      
      addLog(`❌ خطأ من [${currentPlayer.name}] 💔 الإجابة الصحيحة هي: [${correctHint}]`);

      if (currentPlayer.lives === 0) {
        currentPlayer.active = false;
        addLog(`💀 تم إقصاء اللاعب [${currentPlayer.name}] لخسارته جميع الحيوات!`);
      }
    }

    // record used question ID
    setUsedQuestionIds(prev => [...prev, currentQuestion.id]);
    setPlayers(updatedPlayers);

    // Check if the game has ended (only 1 or 0 active players left)
    const activePlayers = updatedPlayers.filter(p => p.active);
    if (activePlayers.length <= 1) {
      // Wait to transition after user clicks "Next Question" or do it safely
    }
  };

  // Next Turn Navigation
  const handleNextTurn = () => {
    // Determine who goes next
    const updatedPlayers = [...players];
    const activePlayers = updatedPlayers.filter(p => p.active);

    if (activePlayers.length <= 1) {
      endGame(updatedPlayers);
      return;
    }

    // Rotate turn to next active player
    let nextPlayerIdx = currentTurnPlayerIndex;
    do {
      nextPlayerIdx = (nextPlayerIdx + 1) % updatedPlayers.length;
    } while (!updatedPlayers[nextPlayerIdx].active);

    setCurrentTurnPlayerIndex(nextPlayerIdx);
    drawQuestionForPlayer(nextPlayerIdx, [...usedQuestionIds, currentQuestion!.id], updatedPlayers);
  };

  const endGame = (playersList: Player[]) => {
    setGameState("ended");
    addLog("🏁 انتهت المواجهة الحماسية!");
    
    // Sort players to rank them: active ones on top, sorted by score. Eliminated players ranked by points too.
    const sortedLeaderboard = [...playersList].sort((a, b) => {
      if (a.active && !b.active) return -1;
      if (!a.active && b.active) return 1;
      return b.score - a.score;
    });

    const finalWinner = sortedLeaderboard.length > 0 ? sortedLeaderboard[0] : null;
    if (finalWinner && finalWinner.active) {
      addLog(`👑 تتويج البطل: الفائز بكأس المواجهة هو [${finalWinner.name}] بنقاط: [${finalWinner.score}]!`);
    } else {
      addLog(`👑 تتويج البطل: انتهت المعركة بتفوق [${sortedLeaderboard[0]?.name}] بنقاط: [${sortedLeaderboard[0]?.score}]!`);
    }
  };

  // Delete single question in Admin
  const handleDeleteQuestion = (id: number) => {
    if (confirm("هل أنت متأكد من حذف هذا السؤال من بنك الأسئلة؟")) {
      setQuestions(prev => prev.filter(q => q.id !== id));
      addLog(`🗑️ تم حذف سؤال بنجاح من البنك.`);
    }
  };

  // Reorder questions up and down ↑↓
  const handleMoveQuestion = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= questions.length) return;

    const reordered = [...questions];
    const temp = reordered[index];
    reordered[index] = reordered[targetIndex];
    reordered[targetIndex] = temp;
    setQuestions(reordered);
  };

  // Open Question builder modal for Edit or Create
  const handleOpenAddModal = () => {
    setEditingQuestion(null);
    setModalType('MCQ');
    setModalText('');
    setModalLevel(1);
    setModalCategory('قرآن كريم');
    setModalOptions(['', '', '', '']);
    setModalCorrectIdx(0);
    setModalWrittenAnswer('');
    setShowQuestionModal(true);
  };

  const handleOpenEditModal = (q: Question) => {
    setEditingQuestion(q);
    setModalType(q.type);
    setModalText(q.text);
    setModalLevel(q.level);
    setModalCategory(q.category);
    if (q.type === 'MCQ' && q.options) {
      setModalOptions([...q.options]);
      setModalCorrectIdx(parseInt(q.correctAnswer) || 0);
    } else {
      setModalOptions(['', '', '', '']);
      setModalCorrectIdx(0);
      setModalWrittenAnswer(q.correctAnswer);
    }
    setShowQuestionModal(true);
  };

  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalText.trim()) {
      alert("الرجاء كتابة نص السؤال!");
      return;
    }

    if (modalType === 'MCQ') {
      if (modalOptions.some(opt => !opt.trim())) {
        alert("الرجاء تعبئة الخيارات الأربعة كاملة لأسئلة الاختيار المتعدد!");
        return;
      }
    } else {
      if (!modalWrittenAnswer.trim()) {
        alert("الرجاء تدوين الإجابة المكتوبة الصحيحة!");
        return;
      }
    }

    const savedQuestion: Question = {
      id: editingQuestion ? editingQuestion.id : Date.now(),
      text: modalText.trim(),
      type: modalType,
      level: Number(modalLevel),
      category: modalCategory,
      options: modalType === 'MCQ' ? modalOptions.map(o => o.trim()) : undefined,
      correctAnswer: modalType === 'MCQ' ? modalCorrectIdx.toString() : modalWrittenAnswer.trim()
    };

    if (editingQuestion) {
      setQuestions(prev => prev.map(q => q.id === editingQuestion.id ? savedQuestion : q));
      addLog(`📝 تم تحديث وتعديل السؤال بنجاح.`);
    } else {
      setQuestions(prev => [savedQuestion, ...prev]);
      addLog(`✨ تم إضافة سؤال جديد بنجاح لبنك الأسئلة.`);
    }

    setShowQuestionModal(false);
  };

  // Bulk Question Importer Parser (Parses text format live)
  useEffect(() => {
    if (!bulkInputText.trim()) {
      setParsedPreview({ valid: [], invalid: [] });
      return;
    }

    const lines = bulkInputText.split('\n');
    const validRows: any[] = [];
    const invalidRows: any[] = [];

    lines.forEach((line, index) => {
      const lineNum = index + 1;
      const cleanLine = line.trim();
      if (!cleanLine) return; // skip empty lines

      const parts = cleanLine.split('|').map(p => p.trim());
      const typeIndicator = parts[0];

      if (typeIndicator === 'اختيار' || typeIndicator === 'MCQ') {
        // Expected format: MCQ | السؤال | الخيار 1 | الخيار 2 | الخيار 3 | الخيار 4 | رقم الإجابة الصحيحة (1-4) | المستوى (1-3) | التصنيف
        if (parts.length < 9) {
          invalidRows.push({
            lineNum,
            text: cleanLine,
            reason: "❌ عناصر غير كافية لنمط الاختيار المتعدد (مطلوب 9 أقسام مفصولة بـ |)"
          });
          return;
        }

        const text = parts[1];
        const options = [parts[2], parts[3], parts[4], parts[5]];
        const correctAnsStr = parts[6];
        const levelStr = parts[7];
        const category = parts[8] || "قرآن كريم";

        const correctNum = parseInt(correctAnsStr);
        if (isNaN(correctNum) || correctNum < 1 || correctNum > 4) {
          invalidRows.push({
            lineNum,
            text: cleanLine,
            reason: "❌ رقم الخيار الصحيح يجب أن يكون بين 1 و 4"
          });
          return;
        }

        const lvl = parseInt(levelStr);
        if (isNaN(lvl) || lvl < 1 || lvl > 3) {
          invalidRows.push({
            lineNum,
            text: cleanLine,
            reason: "❌ مستوى الصعوبة يجب أن يكون صالحة بين (1، 2، 3)"
          });
          return;
        }

        validRows.push({
          text,
          type: 'MCQ',
          options,
          correctAnswer: (correctNum - 1).toString(), // convert to 0-based
          level: lvl,
          category
        });

      } else if (typeIndicator === 'كتابي' || typeIndicator === 'written') {
        // Expected format: كتابي | السؤال | الإجابة الصحيحة | المستوى (1-3) | التصنيف
        if (parts.length < 5) {
          invalidRows.push({
            lineNum,
            text: cleanLine,
            reason: "❌ عناصر غير كافية لنمط السؤال الكتابي (مطلوب 5 أقسام مفصولة بـ |)"
          });
          return;
        }

        const text = parts[1];
        const correctAnswer = parts[2];
        const levelStr = parts[3];
        const category = parts[4] || "قرآن كريم";

        const lvl = parseInt(levelStr);
        if (isNaN(lvl) || lvl < 1 || lvl > 3) {
          invalidRows.push({
            lineNum,
            text: cleanLine,
            reason: "❌ مستوى الصعوبة يجب أن يكون صالحة بين (1، 2، 3)"
          });
          return;
        }

        validRows.push({
          text,
          type: 'written',
          correctAnswer,
          level: lvl,
          category
        });

      } else {
        invalidRows.push({
          lineNum,
          text: cleanLine,
          reason: "❌ نوع غير معروف؛ ابدأ السطر بـ 'اختيار' أو 'كتابي'"
        });
      }
    });

    setParsedPreview({ valid: validRows, invalid: invalidRows });
  }, [bulkInputText]);

  // Load interactive high quality demo questions to bulk area
  const loadBulkDemo = () => {
    const demo = 
`اختيار | من أول من آمن من الرجال ببعثة النبي محمد؟ | أبو بكر الصديق | علي بن أبي طالب | عثمان بن عفان | عمر بن الخطاب | 1 | 1 | صحابة
كتابي | ما هي السورة الملقبة بعروس القرآن الكريم؟ | الرحمن | 2 | قرآن كريم
اختيار | في أي سنة هجرية حدثت غزوة أحد الشهيرة؟ | 2 للهجرة | 3 للهجرة | 4 للهجرة | 5 للهجرة | 2 | 2 | سيرة نبوية
كتابي | ما هو اللقب الشهير للصحابي حمزة بن عبد المطلب؟ | أسد الله | 1 | صحابة`;
    setBulkInputText(demo);
    addLog("📋 تم تعبئة مساحة العمل بأسئلة دينية تجريبية لتجربة الإضافة.");
  };

  const handleImportBulk = () => {
    if (parsedPreview.valid.length === 0) {
      alert("لا توجد أي أسئلة صالحة جاهزة للاستيراد!");
      return;
    }

    const startId = Date.now();
    const importedQuestions: Question[] = parsedPreview.valid.map((q, idx) => ({
      id: startId + idx,
      ...q
    }));

    setQuestions(prev => [...importedQuestions, ...prev]);
    addLog(`⚡ تم بنجاح دمج واستيراد [${importedQuestions.length}] أسئلة جديدة لبنك الأسئلة.`);
    setBulkInputText("");
    setActiveTab("questions");
    alert(`تم استيراد ${importedQuestions.length} أسئلة بنجاح!`);
  };

  // Reset core questions banks to original default
  const handleResetToDefault = () => {
    if (confirm("هل تريد بالتأكيد إعادة بنك الأسئلة بالكامل للأسئلة الافتراضية (103 أسئلة) وحذف التغييرات الخاصة بك؟")) {
      setQuestions(INITIAL_QUESTIONS);
      addLog("🔄 تم إعادة تعيين بنك الأسئلة للقاعدة الافتراضية (103 سؤالاً)");
    }
  };

  // Advanced normal filter for matching search queries in Admin tab
  const filteredQuestions = questions.filter(q => {
    const term = normalizeArabicText(searchQuery);
    const qText = normalizeArabicText(q.text);
    const qCat = normalizeArabicText(q.category);
    const matchesSearch = term === "" || qText.includes(term) || qCat.includes(term);
    const matchesLevel = levelFilter === "all" || q.level.toString() === levelFilter;
    return matchesSearch && matchesLevel;
  });

  return (
    <div className="min-h-screen bg-[#07070a] text-[#e8e8f0] antialiased p-3 md:p-6 flex flex-col items-center justify-start transition-all" dir="rtl">
      {/* Decorative Radial Shadows */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-pink-600/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main Header Controller */}
      <header className="w-full max-w-5xl mb-6 flex flex-col md:flex-row items-center justify-between gap-4 border-b border-gray-800/80 pb-4 z-10">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-tr from-purple-600 to-pink-500 rounded-2xl shadow-lg ring-4 ring-purple-900/40">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-black bg-gradient-to-r from-white via-[#dedbfb] to-[#ffb6c1] bg-clip-text text-transparent">
              تحدي تريفيا الجماعي (APK مكرر)
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">
              لعبة الألغاز متعددة الصعاب للجمعات العائلية والأصدقاء
            </p>
          </div>
        </div>

        {/* Desktop View Switcher */}
        <div className="flex items-center bg-gray-900/95 p-1 rounded-xl border border-gray-800 shadow-inner">
          <button 
            id="apk-mode-btn"
            onClick={() => setApkMode(true)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              apkMode ? 'bg-[#6c63ff] text-white shadow' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            محاكي هاتف APK
          </button>
          <button 
            id="full-width-btn"
            onClick={() => setApkMode(false)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              !apkMode ? 'bg-[#6c63ff] text-white shadow' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            شاشة متجاوبة كاملة
          </button>
        </div>
      </header>

      {/* Sub tabs selectors (Allows easy admin access outside game, or inside simulated APK shell) */}
      <div className="w-full max-w-5xl mb-5 flex gap-1 overflow-x-auto py-1 scrollbar-none z-10">
        <button 
          onClick={() => { setActiveTab("setup"); if (gameState === 'playing') setGameState('not_started'); }}
          className={`px-4 py-2 text-xs md:text-sm rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'setup' ? 'bg-[#6c63ff] text-white shadow' : 'bg-gray-900/60 text-gray-300 hover:bg-gray-900/90'
          }`}
        >
          🎮 الاستعداد والمواجهة
        </button>
        <button 
          onClick={() => setActiveTab("questions")}
          className={`px-4 py-2 text-xs md:text-sm rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'questions' ? 'bg-[#6c63ff] text-white shadow' : 'bg-gray-900/60 text-gray-300 hover:bg-gray-900/90'
          }`}
        >
          🗂️ بنك الأسئلة ({questions.length})
        </button>
        <button 
          onClick={() => setActiveTab("bulk_add")}
          className={`px-4 py-2 text-xs md:text-sm rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'bulk_add' ? 'bg-[#6c63ff] text-white shadow' : 'bg-gray-900/60 text-gray-300 hover:bg-gray-900/90'
          }`}
        >
          📥 إضافة بالجملة (مستورد مريح)
        </button>
        {gameState === 'playing' && (
          <button 
            onClick={() => setActiveTab("game")}
            className="blink px-4 py-2 text-xs md:text-sm rounded-xl font-bold bg-pink-600 hover:bg-pink-700 text-white shadow whitespace-nowrap flex items-center gap-1.5"
          >
            ⚔️ المواجهة جارية...
          </button>
        )}
      </div>

      {/* Primary Layout Engine */}
      <main className="w-full max-w-5xl flex flex-col md:flex-row items-start justify-center gap-6 z-10">
        
        {/* Simulation Sandbox Container */}
        <section className={`w-full transition-all duration-300 shrink-0 flex justify-center ${apkMode ? 'md:w-[430px]' : 'md:w-full'}`}>
          {apkMode ? (
            /* High-Fidelity Phone Frame Box representation */
            <div className="relative w-full max-w-[395px] h-[785px] bg-[#0c0c14] rounded-[52px] border-[10px] border-gray-800 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)] ring-4 ring-gray-900 flex flex-col overflow-hidden select-none select-none-all">
              
              {/* Dynamic Island Capsule & Camera Punch Hole */}
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-32 h-6 bg-black rounded-3xl z-40 flex items-center justify-between px-4">
                <div className="w-3.5 h-3.5 rounded-full bg-slate-900 border border-slate-800/40 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-900/10"></div>
                </div>
                <div className="w-10 h-1 bg-gray-900/50 rounded-full"></div>
                <div className="w-2 h-2 rounded-full bg-zinc-900"></div>
              </div>

              {/* Status bar (RTL Android styled) */}
              <div className="w-full h-11 bg-black text-gray-300 text-xs px-6 pt-5 pb-2 flex justify-between items-center z-30 select-none">
                <span className="font-semibold text-[11px] select-none">{currentTime}</span>
                <div className="flex items-center gap-1.5 text-gray-400 select-none">
                  <span className="text-[10px] text-gray-500 font-bold">LTE</span>
                  <div className="flex items-end gap-0.5 h-2.5 w-3.5">
                    <div className="w-[2px] h-[3px] bg-gray-300 rounded-[1px]"></div>
                    <div className="w-[2px] h-[5px] bg-gray-300 rounded-[1px]"></div>
                    <div className="w-[2px] h-[7px] bg-gray-300 rounded-[1px]"></div>
                    <div className="w-[2px] h-[9px] bg-gray-300 rounded-[1px]"></div>
                  </div>
                  <span>⚙️</span>
                  <span className="text-[10px] text-zinc-300 font-extrabold select-none">🔋 %97</span>
                </div>
              </div>

              {/* Phone Interactive App Canvas Screen */}
              <div id="phone-screen" className="flex-1 overflow-y-auto bg-[#09090f] p-4 flex flex-col scrollbar-thin scrollbar-track-zinc-900/40 scrollbar-thumb-zinc-700/60 relative">
                {renderActiveTabContent()}
              </div>

              {/* Android Soft Nav system buttons */}
              <div className="w-full h-12 bg-black flex justify-around items-center px-8 text-gray-500 border-t border-gray-900/40 z-30">
                {/* Apps switch key */}
                <button 
                  onClick={() => setActiveTab("questions")}
                  className="hover:text-white p-2 text-sm transition-all focus:outline-none cursor-pointer"
                  title="الأسئلة"
                >
                  ■
                </button>
                {/* Home Key */}
                <button 
                  onClick={() => {
                    if (gameState === 'playing' && !confirm("هل تود بالتأكيد إنهاء اللعبة الحالية والرجوع للرئيسية؟")) return;
                    setGameState("not_started");
                    setActiveTab("setup");
                  }}
                  className="text-lg hover:text-white p-2 transition-all focus:outline-none cursor-pointer"
                  title="الرئيسية"
                >
                  ●
                </button>
                {/* Back Key */}
                <button 
                  onClick={() => {
                    if (activeTab === 'bulk_add') setActiveTab('setup');
                    else if (activeTab === 'questions') setActiveTab('setup');
                    else if (activeTab === 'game') {
                      if (confirm("هل تريد مغادرة مباراة التحدي الآن؟")) {
                        setGameState("not_started");
                        setActiveTab("setup");
                      }
                    }
                  }}
                  className="hover:text-white p-2 text-sm transition-all focus:outline-none cursor-pointer"
                  title="عودة للخلف"
                >
                  ◀
                </button>
              </div>

            </div>
          ) : (
            /* Responsive full screen viewport wrapper */
            <div className="w-full bg-[#0c0c15] p-6 rounded-3xl border border-gray-800 shadow-2xl relative">
              {renderActiveTabContent()}
            </div>
          )}
        </section>

        {/* Right Side Info Panels (RTL Event Logs & Trivia Guidance) */}
        <section className="flex-1 w-full space-y-5">
          {/* Helpful Game Information and APK wrapper info */}
          <div className="bg-gray-950 p-5 rounded-2xl border border-gray-800/80 shadow-md">
            <h3 className="text-sm font-black text-[#6c63ff] mb-2 flex items-center gap-1.5">
              <Info className="w-4 h-4" />
              توثيق تطبيق تريفيا APK المدمج
            </h3>
            <p className="text-xs text-gray-300 leading-relaxed">
              هذه النسخة مصممة بتقنيات الويب المستجيبة المخصصة للشاشات الطولية لتلائم التجميع إلى حزم تثبيت أندرويد <strong className="text-white">APK (WebView)</strong> الفورية. يمكنك إضافة الأسئلة يدوياً أو استخدام المستورد المرفق لإضافة مئات الحزم من الأسئلة والأجوبة دفعة واحدة وبسرعة خيالية.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="text-[10px] bg-slate-900 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-md">
                📱 حجم الشاشة: متكيف APK
              </span>
              <span className="text-[10px] bg-purple-950/40 border border-purple-900/60 text-purple-300 px-2.5 py-1 rounded-md">
                🎯 103 أسئلة افتراضية
              </span>
              <span className="text-[10px] bg-pink-950/40 border border-pink-900/60 text-pink-300 px-2.5 py-1 rounded-md">
                ❤️ نظام الحيوات Turn-Based
              </span>
            </div>
          </div>

          {/* Quick Logs Feed component for Multiplayer Engagement */}
          <div className="bg-gray-950 p-5 rounded-2xl border border-gray-800/80 shadow-md flex flex-col h-[400px]">
            <div className="flex justify-between items-center border-b border-gray-800/70 pb-2 mb-3">
              <span className="text-xs font-semibold text-gray-300 flex items-center gap-1">
                💬 سجل أحداث المعركة الحالية
              </span>
              <button 
                onClick={() => setEventLogs(["📱 تم إعادة تنظيف سجل الأحداث."])}
                className="text-[10px] text-gray-500 hover:text-gray-300 flex items-center gap-0.5 cursor-pointer"
              >
                <RefreshCw className="w-2.5 h-2.5" /> مسح
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-2 text-xs font-mono scrollbar-thin select-none">
              {eventLogs.length === 0 ? (
                <div className="text-gray-600 text-center py-8">لا توجد أحداث حالية. ابدأ اللعب للتحديث.</div>
              ) : (
                eventLogs.map((log, index) => (
                  <div 
                    key={index} 
                    className={`p-2 rounded-lg border leading-relaxed ${
                      index === 0 
                        ? 'bg-purple-950/30 border-purple-800/40 text-purple-300 font-bold' 
                        : 'bg-[#101017] border-gray-900 text-gray-400'
                    }`}
                  >
                    {log}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Preset Reset option inside right panel as fallback */}
          <div className="bg-[#120a15] p-4 rounded-xl border border-pink-950/30 flex justify-between items-center flex-wrap gap-2 text-xs">
            <span className="text-gray-300">أضفتَ أسئلة كثيرة وتود استرجاع الأسئلة الأصلية؟</span>
            <button 
              onClick={handleResetToDefault}
              className="bg-transparent text-pink-400 border border-pink-900/60 hover:bg-pink-950/40 px-3 py-1.5 rounded-lg font-bold text-[11px] cursor-pointer"
            >
              🔄 استرجاع 103 أسئلة
            </button>
          </div>
        </section>

      </main>

      {/* QUESTION SAVE/EDIT MODAL POPUP */}
      {showQuestionModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" dir="rtl">
          <div className="bg-gray-950 border border-gray-800 w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl relative">
            <div className="p-5 bg-gradient-to-r from-purple-900/30 to-zinc-900 border-b border-gray-800 flex justify-between items-center">
              <h3 className="font-black text-white text-base">
                {editingQuestion ? "📝 تعديل سؤال قائم" : "✨ كسب وإضافة سؤال جديد"}
              </h3>
              <button 
                onClick={() => setShowQuestionModal(false)}
                className="text-gray-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveQuestion} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5">نوع السؤال</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType('MCQ')}
                    className={`py-2 text-xs rounded-xl font-bold border transition-all cursor-pointer ${
                      modalType === 'MCQ' 
                        ? 'bg-purple-900/40 text-purple-300 border-purple-800' 
                        : 'bg-zinc-900 text-gray-400 border-gray-800 hover:text-white'
                    }`}
                  >
                    MCQ (خيارات متعددة)
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalType('written')}
                    className={`py-2 text-xs rounded-xl font-bold border transition-all cursor-pointer ${
                      modalType === 'written' 
                        ? 'bg-purple-900/40 text-purple-300 border-purple-800' 
                        : 'bg-zinc-900 text-gray-400 border-gray-800 hover:text-white'
                    }`}
                  >
                    كتابة (إجابة حرة)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1.5">نص السؤال التراثي</label>
                <textarea
                  value={modalText}
                  onChange={(e) => setModalText(e.target.value)}
                  placeholder="مثال: ما هي أطول سورة في القرآن الكريم؟"
                  className="w-full px-3 py-2 text-xs bg-[#101017] border border-gray-800 rounded-xl focus:outline-none focus:border-purple-600 text-white min-h-[70px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">مستوى الصعوبة</label>
                  <select
                    value={modalLevel}
                    onChange={(e) => setModalLevel(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-[#101017] border border-gray-800 rounded-xl focus:outline-none text-white focus:border-[#6c63ff]"
                  >
                    <option value={1}>1 - سهل</option>
                    <option value={2}>2 - متوسط</option>
                    <option value={3}>3 - صعب</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">التصنيف</label>
                  <select
                    value={modalCategory}
                    onChange={(e) => setModalCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#101017] border border-gray-800 rounded-xl focus:outline-none text-white focus:border-[#6c63ff]"
                  >
                    <option value="قرآن كريم">قرآن كريم</option>
                    <option value="سيرة نبوية">سيرة نبوية</option>
                    <option value="صحابة">صحابة</option>
                    <option value="أنبياء ورسل">أنبياء ورسل</option>
                    <option value="فقه وعبادات">فقه وعبادات</option>
                    <option value="تاريخ إسلامي">تاريخ إسلامي</option>
                  </select>
                </div>
              </div>

              {modalType === 'MCQ' ? (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-gray-400">الخيارات الأربعة (حدد الإجابة الصحيحة)</label>
                  {modalOptions.map((option, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <input
                        type="radio"
                        name="correct-idx-modal"
                        checked={modalCorrectIdx === idx}
                        onChange={() => setModalCorrectIdx(idx)}
                        className="accent-purple-600 h-4 w-4 shrink-0"
                      />
                      <input
                        type="text"
                        value={option}
                        onChange={(e) => {
                          const updated = [...modalOptions];
                          updated[idx] = e.target.value;
                          setModalOptions(updated);
                        }}
                        placeholder={`الخيار ${idx + 1}`}
                        className="flex-1 px-3 py-1.5 text-xs bg-[#101017] border border-gray-800 rounded-lg text-white text-right focus:outline-none focus:border-purple-600"
                        required
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">الإجابة الصحيحة الدقيقة</label>
                  <input
                    type="text"
                    value={modalWrittenAnswer}
                    onChange={(e) => setModalWrittenAnswer(e.target.value)}
                    placeholder="مثال: المسجد الأقصى"
                    className="w-full px-3 py-2 text-xs bg-[#101017] border border-gray-800 rounded-xl focus:outline-none focus:border-purple-600 text-white"
                    required
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    * اللعبة تدعم فلترة التاء المربوطة والهمزات تلقائياً لتفادي أخطاء الإدخال.
                  </p>
                </div>
              )}

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2 text-xs font-bold rounded-xl bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> حفظ وإغلاق
                </button>
                <button
                  type="button"
                  onClick={() => setShowQuestionModal(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-gray-900 border border-gray-800 hover:bg-gray-800 text-gray-300 cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );

  // Tab router render
  function renderActiveTabContent() {
    switch (activeTab) {
      case "setup":
        return renderSetupScreen();
      case "game":
        return renderGameScreen();
      case "questions":
        return renderQuestionsScreen();
      case "bulk_add":
        return renderBulkAddScreen();
      default:
        return renderSetupScreen();
    }
  }

  // SCREEN 1: Game Pregame Settings and Players Registrations
  function renderSetupScreen() {
    return (
      <div className="space-y-5 animate-fade-in">
        <div className="text-center bg-gray-950/40 p-4 rounded-2xl border border-gray-800/60 shadow-inner">
          <span className="text-[10px] font-bold text-yellow-400 tracking-wider bg-yellow-950/40 border border-yellow-900/60 px-3 py-0.5 rounded-full">
            🏆 مسابقات البواسل للأطفال
          </span>
          <h2 className="text-lg font-extrabold text-white mt-2">إعداد تحدي الأسئلة الدينية</h2>
          <p className="text-[11px] text-gray-400 mt-1">أضف الأطفال المتحدين، اختر نمط اللعب وابدأ المتعة!</p>
        </div>

        {/* Play Mode Selection Cards */}
        <div className="grid grid-cols-2 gap-2 pb-1">
          <button
            onClick={() => setPlayMode("world_cup")}
            className={`p-3 rounded-2xl border text-right transition-all cursor-pointer relative overflow-hidden ${
              playMode === "world_cup"
                ? "bg-gradient-to-br from-amber-950/30 to-[#1e1510] border-amber-500/80 shadow-md shadow-amber-900/10 ring-1 ring-amber-500/25"
                : "bg-gray-950/60 border-gray-900/60 opacity-60 hover:opacity-90"
            }`}
          >
            {playMode === "world_cup" && (
              <span className="absolute top-1 left-2 text-[8px] font-black text-yellow-400 tracking-wider bg-yellow-950/60 border border-yellow-800/40 px-1.5 py-0.2 rounded-full uppercase select-none">
                الافتراضي ⚽
              </span>
            )}
            <span className="text-xl block select-none">🏆</span>
            <span className="text-xs font-black text-amber-200 block mt-1">تصفيات كأس العالم</span>
            <span className="text-[9px] text-gray-500 block mt-0.5 leading-tight">أسئلة متتالية، ركلات ترجيح شيقة ورائعة</span>
          </button>

          <button
            onClick={() => setPlayMode("classic")}
            className={`p-3 rounded-2xl border text-right transition-all cursor-pointer relative overflow-hidden ${
              playMode === "classic"
                ? "bg-gradient-to-br from-purple-950/20 to-pink-950/20 border-purple-500/80 shadow-md shadow-purple-900/10 ring-1 ring-purple-500/25"
                : "bg-gray-950/60 border-gray-900/60 opacity-60 hover:opacity-90"
            }`}
          >
            <span className="text-xl block select-none">❤️</span>
            <span className="text-xs font-black text-purple-200 block mt-1">المعركة وبقاء الصامد</span>
            <span className="text-[9px] text-gray-500 block mt-0.5 leading-tight">كل شخص يجيب بالدور، الخاسر يفقد قلوبه بالترتيب</span>
          </button>
        </div>

        {/* Adjust settings conditionally */}
        {playMode === "world_cup" ? (
          <div className="bg-[#101017] p-3 rounded-xl border border-gray-900 space-y-3">
            <span className="text-xs font-bold text-amber-300 block border-b border-gray-800/40 pb-1">⚙️ إعدادات بطولة كأس العالم للأولاد</span>
            <div className="grid grid-cols-2 gap-3 items-center">
              {/* Questions count selector */}
              <div>
                <span className="text-[11px] text-gray-400 block mb-1">الأسئلة المتتالية لكل لاعب</span>
                <div className="flex items-center gap-1">
                  <button 
                    onClick={() => setWcQuestionsCount(prev => Math.max(3, prev - 1))}
                    className="px-2.5 py-1 select-none bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-2.5 text-xs font-extrabold text-amber-400 min-w-[20px] text-center">
                    {wcQuestionsCount} ⚽
                  </span>
                  <button 
                    onClick={() => setWcQuestionsCount(prev => Math.min(10, prev + 1))}
                    className="px-2.5 py-1 select-none bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Level selector */}
              <div>
                <span className="text-[11px] text-gray-400 block mb-1">مستوى الصعوبة الدينية</span>
                <select
                  value={wcSelectedLevel}
                  onChange={(e) => setWcSelectedLevel(Number(e.target.value))}
                  className="w-full bg-gray-950 border border-gray-800 text-gray-300 text-[11px] px-1.5 py-1 rounded-lg focus:outline-none focus:border-amber-500"
                >
                  <option value={1}>مستوى 1: سهل جداً (تحت 7 سنوات)</option>
                  <option value={2}>مستوى 2: سهل (7-10 سنوات)</option>
                  <option value={3}>مستوى 3: متوسط (متحدي الأبطال)</option>
                  <option value={4}>تصاعدي (يزداد مع كل دور للنهائي)</option>
                </select>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-[#101017] p-3 rounded-xl border border-gray-900 space-y-3">
            <span className="text-xs font-bold text-gray-300 block border-b border-gray-800/40 pb-1">⚙️ الإعدادات العامة لنمط النجاة</span>
            <div className="grid grid-cols-2 gap-3 items-center">
              {/* Lives count changer */}
              <div>
                <span className="text-[11px] text-gray-400 block mb-1">الحيوات لكل لاعب</span>
                <div className="flex items-center gap-1">
                  <button 
                    onClick={() => handleStartingLivesChange(startingLives - 1)}
                    className="px-2.5 py-1 select-none bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-2.5 text-xs font-extrabold text-pink-400 min-w-[20px] text-center">
                    {startingLives} ❤️
                  </span>
                  <button 
                    onClick={() => handleStartingLivesChange(startingLives + 1)}
                    className="px-2.5 py-1 select-none bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* active difficulty levels checklist */}
              <div>
                <span className="text-[11px] text-gray-400 block mb-1">المستويات النشطة</span>
                <div className="flex gap-2">
                  {[1, 2, 3].map(lvl => (
                    <button
                      key={lvl}
                      onClick={() => toggleLevelFilter(lvl)}
                      className={`w-7 h-7 rounded-lg text-xs font-black transition-all cursor-pointer ${
                        activeLevels.includes(lvl) 
                          ? 'bg-[#6c63ff] text-white' 
                          : 'bg-gray-800 text-gray-500'
                      }`}
                      title={`المستوى ${lvl}`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Players Add Form */}
        <div className="bg-[#101017] p-3 rounded-xl border border-gray-900 space-y-2">
          <span className="text-xs font-bold text-gray-300 block mb-1">👥 البواسل المسجلين للجولة</span>
          
          <form onSubmit={handleAddPlayer} className="flex gap-1">
            <input
              type="text"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              placeholder="اسم الطفل الجديد..."
              className="flex-1 px-3 py-1.5 text-xs bg-[#09090f] border border-gray-800 rounded-lg text-white focus:outline-none focus:border-purple-600 text-right"
              maxLength={15}
            />
            <button 
              type="submit"
              className="bg-purple-600 hover:bg-purple-700 text-white p-1.5 rounded-lg font-bold text-xs flex items-center justify-center cursor-pointer"
              title="إضافة لاعب محدد"
            >
              <UserPlus className="w-4 h-4" />
            </button>
            <button 
              type="button"
              onClick={addRandomPlayer}
              className="bg-gray-800 border border-gray-700 hover:bg-gray-700 hover:text-white text-zinc-300 px-2 py-1.5 rounded-lg font-bold text-[10px] cursor-pointer"
              title="إضافة لاعب تلقائي"
            >
              لاعب عشوائي
            </button>
          </form>

          {/* List of active gamers */}
          <div className="max-h-[220px] overflow-y-auto space-y-2 mt-2 scrollbar-none">
            {players.length === 0 ? (
              <div className="text-center py-6 text-[11px] text-gray-600">
                لا يوجد أي لاعب مسجل لتطبيق APK حالياً! الرجاء إدخال المتحدين
              </div>
            ) : (
              players.map((p, index) => (
                <div key={p.id} className="flex items-center justify-between p-2 rounded-xl bg-gray-950 border border-gray-900 hover:border-gray-800/80 transition-all">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-purple-850 to-pink-500 text-white text-[10px] flex items-center justify-center font-bold">
                      {index + 1}
                    </span>
                    <span className="text-xs font-bold text-white leading-none">{p.name}</span>
                    {playMode === "classic" && (
                      <span className="text-[10px] text-pink-400 font-bold ml-1">({p.lives} حيوات ❤️)</span>
                    )}
                    {playMode === "world_cup" && (
                      <span className="text-[10px] text-yellow-500 font-bold ml-1">🏆 متسابق كأس العالم</span>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeletePlayer(p.id, p.name)}
                    className="text-gray-500 hover:text-red-400 p-1 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Big Start APK game button */}
        <div className="pt-2">
          {players.length < 2 && (
            <div className="bg-amber-950/40 border border-amber-900/60 p-2.5 rounded-xl text-[11px] text-amber-300 flex items-center gap-1 mb-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              ملاحظة: اللعبة تتطلب لاعبين اثنين على الأقل لبدء تصفيات كأس العالم.
            </div>
          )}
          <button
            onClick={handleStartGame}
            disabled={players.length < 2}
            className={`w-full py-3.5 rounded-2xl font-black text-xs text-white uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg hover:shadow-purple-500/25 ${
              players.length >= 2 
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:scale-[1.02]' 
                : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-900'
            }`}
          >
            <Play className="w-4 h-4 fill-white" />
            {playMode === "world_cup" ? "انطلق ببطولة كأس العالم 🏆" : "ابدأ معركة الأسئلة الدينية 🚀"}
          </button>
        </div>
      </div>
    );
  }

  // --- World Cup UI Renderers ---
  function renderWorldCupChampionScreen() {
    return (
      <div className="space-y-5 text-center animate-fade-in">
        {/* Championship Golden Board */}
        <div className="py-6 select-none relative flex flex-col items-center">
          <div className="w-24 h-24 bg-gradient-to-tr from-yellow-400 via-amber-300 to-yellow-500 rounded-full flex items-center justify-center shadow-2xl ring-4 ring-yellow-800 text-5xl animate-bounce">
            🏆⚽
          </div>
          
          <h2 className="text-xl font-black text-yellow-400 mt-5 leading-none">بطل كأس العالم للأسئلة الدينية!</h2>
          <p className="text-xs text-gray-400 mt-1">تغلّب على الكل في التصفيات وحمل الكأس الذهبية!</p>
          
          {wcChampion && (
            <div className="bg-yellow-950/45 border-2 border-yellow-500 px-6 py-3.5 rounded-2xl text-[15px] font-black text-yellow-300 mt-5 shadow-inner">
              👑 البطل المتوج هو: [{wcChampion.name}] 🎉
            </div>
          )}
        </div>

        {/* List of players sorted by their score */}
        <div className="bg-gray-950/60 border border-gray-900 rounded-2xl p-4 text-right space-y-3">
          <span className="text-xs font-bold text-gray-400 mb-1 block border-b border-gray-900 pb-1">📊 لوحة شرف البطولة للأطفال</span>
          <div className="space-y-2">
            {[...players].sort((a,b) => b.score - a.score).map((p, idx) => (
              <div 
                key={p.id} 
                className={`p-2.5 rounded-xl border flex justify-between items-center text-xs ${
                  p.id === wcChampion?.id 
                    ? 'bg-yellow-950/20 border-yellow-800/60 text-yellow-300 font-bold' 
                    : 'bg-[#101017] border-gray-900/60 text-zinc-400'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-black/40 text-[10px] flex items-center justify-center font-bold">
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                  </span>
                  <span>{p.name}</span>
                </div>
                <div className="font-mono font-bold text-zinc-500">
                  {p.score} ركلة هدف صحيحة
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Global actions */}
        <div className="pt-2">
          <button
            onClick={() => {
              setWcChampion(null);
              setGameState("not_started");
              setWcMatchStatus("not_started");
              setActiveTab("setup");
            }}
            className="w-full py-3.5 bg-gradient-to-r from-yellow-500 to-amber-600 text-black font-extrabold text-xs rounded-2xl cursor-pointer hover:scale-[1.01] transition-all shadow-md shadow-yellow-900/10"
          >
            🔄 بدء بطولة جديدة وصنع قرعة أخرى
          </button>
        </div>
      </div>
    );
  }

  function renderWcGameScreen() {
    if (wcChampion) {
      return renderWorldCupChampionScreen();
    }

    const match = wcMatches[wcActiveMatchIdx];
    if (!match) {
      return (
        <div className="text-center py-10 space-y-4">
          <p className="text-zinc-400 text-xs text-center">جاري تحضير مباريات الكأس...</p>
        </div>
      );
    }

    // Header displaying Tournament Bracket Progress
    const renderWcHeader = () => {
      const activeP1 = wcCurrentPlayerTurn === 1 && (wcMatchStatus === "p1_playing" || wcMatchStatus === "tiebreaker_p1");
      const activeP2 = wcCurrentPlayerTurn === 2 && (wcMatchStatus === "p2_playing" || wcMatchStatus === "tiebreaker_p2");

      return (
        <div className="bg-gradient-to-r from-amber-950/20 to-zinc-950/40 p-4 rounded-2xl border border-amber-900/40 shadow-inner space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-black tracking-wider text-amber-400 bg-amber-950/50 border border-amber-800/60 px-2.5 py-0.5 rounded-full select-none uppercase">
              {wcRoundName}
            </span>
            <span className="text-[10px] text-zinc-400 font-bold select-none">
              المواجهة {wcActiveMatchIdx + 1} من {wcMatches.length}
            </span>
          </div>

          {!match.isBye ? (
            <div className="flex items-center justify-between text-xs font-black pt-1">
              <span className={`px-2 py-1 rounded-lg ${activeP1 ? 'bg-amber-950 border border-amber-500/50 text-amber-300' : 'text-zinc-400'}`}>
                {match.player1?.name}
              </span>
              <span className="text-[11px] text-zinc-600 font-mono">VS</span>
              <span className={`px-2 py-1 rounded-lg ${activeP2 ? 'bg-amber-950 border border-amber-500/50 text-amber-300' : 'text-zinc-400'}`}>
                {match.player2?.name}
              </span>
            </div>
          ) : (
            <div className="text-center text-xs font-bold text-yellow-400 py-1">
              تأهل تلقائي (Bye) لـ [{match.player1?.name}] 🎁
            </div>
          )}
        </div>
      );
    };

    // Render 1: Player Intro (Faceoff)
    if (wcMatchStatus === "p1_intro" || wcMatchStatus === "p2_intro") {
      const isP1 = wcMatchStatus === "p1_intro";

      return (
        <div className="space-y-4 animate-fade-in text-center">
          {renderWcHeader()}

          <div className="bg-[#101017] border border-gray-900 rounded-3xl p-6 space-y-6">
            <div className="flex items-center justify-center gap-4 py-3">
              {/* Card P1 */}
              <div className={`w-20 h-20 rounded-2xl flex flex-col items-center justify-center border shadow-lg ${isP1 ? 'bg-amber-950/40 border-amber-500/60' : 'bg-gray-950/60 border-gray-900/60 opacity-50'}`}>
                <span className="text-3xl select-none">👦</span>
                <span className="text-[11px] font-black text-amber-200 mt-1 truncate max-w-[70px]">{match.player1?.name}</span>
              </div>

              {/* VS */}
              <div className="w-10 h-10 rounded-full bg-red-600/25 border border-red-500/40 flex items-center justify-center font-black text-xs text-red-400 select-none animate-pulse">
                ضد
              </div>

              {/* Card P2 */}
              <div className={`w-20 h-20 rounded-2xl flex flex-col items-center justify-center border shadow-lg ${!isP1 ? 'bg-amber-950/40 border-amber-500/60' : 'bg-gray-950/60 border-gray-900/60 opacity-50'}`}>
                <span className="text-3xl select-none">👧</span>
                <span className="text-[11px] font-black text-amber-200 mt-1 truncate max-w-[70px]">{match.player2?.name}</span>
              </div>
            </div>

            <div className="p-3 bg-zinc-950/50 border border-zinc-900 rounded-xl">
              {isP1 ? (
                <p className="text-[12px] text-zinc-300 font-bold leading-relaxed">
                  المسدد الأول <span className="text-amber-300 font-extrabold">[{match.player1?.name}]</span>، استعد لتسديد <span className="text-yellow-400 font-extrabold">{wcQuestionsCount} ركلات أسئلة متتالية</span> في الشباك! هل أنت مستعد للبطولة؟ 🥅⚽
                </p>
              ) : (
                <p className="text-[12px] text-zinc-300 font-bold leading-relaxed">
                  المسدد الثاني <span className="text-amber-300 font-extrabold">[{match.player2?.name}]</span>، دورك الآن لتسديد ركلات الكأس وتخطي نتيجة خصمك البالغة <span className="text-yellow-400 font-extrabold">{match.score1} أهداف</span>! أظهر لنا قوتك الدينية! ⭐
                </p>
              )}
            </div>

            <button
              onClick={() => {
                const turnNum = isP1 ? 1 : 2;
                setWcCurrentPlayerTurn(turnNum);
                setWcCurrentQuestionIdx(0);
                setWcMatchStatus(isP1 ? "p1_playing" : "p2_playing");
                const level = wcSelectedLevel === 4 ? (wcRoundIndex === 1 ? 1 : wcRoundIndex === 2 ? 2 : 3) : wcSelectedLevel;
                drawWcQuestionSpec(level);
              }}
              className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-yellow-600 text-black font-black text-xs rounded-2xl shadow-lg transition-all hover:scale-[1.02] cursor-pointer"
            >
              جاهز ومستعد، ابدأ الأسئلة! 🚀⚽
            </button>
          </div>
        </div>
      );
    }

    // Render 2: Active Question Playing
    if (wcMatchStatus === "p1_playing" || wcMatchStatus === "p2_playing") {
      const activePlayer = wcMatchStatus === "p1_playing" ? match.player1 : match.player2;
      const progressAnswers = wcMatchStatus === "p1_playing" ? match.p1_answers : match.p2_answers;

      return (
        <div className="space-y-4 animate-fade-in">
          {renderWcHeader()}

          {/* Active Shooter Status bar */}
          <div className="bg-amber-950/20 border border-amber-900/40 p-3 rounded-2xl flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-xl">⚽</span>
              <div>
                <span className="text-[9px] text-zinc-500 block">اللاعب الذي يسدد الآن</span>
                <span className="text-xs font-black text-amber-300 leading-none">{activePlayer?.name}</span>
              </div>
            </div>
            <div className="text-left">
              <span className="text-[9px] text-zinc-500 block">الأهداف المسجلة</span>
              <span className="text-xs font-black text-yellow-400 leading-none">⚽ {wcCurrentPlayerTurn === 1 ? match.score1 : match.score2} / {wcQuestionsCount}</span>
            </div>
          </div>

          {/* Shoots track visuals */}
          <div className="bg-gray-950/60 border border-gray-900 p-3 rounded-xl space-y-1">
            <span className="text-[9px] text-zinc-500 block text-right font-bold">مسار ركلات الجزاء (الإجابات)</span>
            <div className="flex justify-center gap-2 py-1">
              {Array.from({ length: wcQuestionsCount }).map((_, i) => {
                const answer = progressAnswers[i];
                let ballSymbol = "⚪";
                let ballColor = "text-zinc-700";

                if (i === wcCurrentQuestionIdx) {
                  ballSymbol = "⚽";
                  ballColor = "text-yellow-400 animate-pulse font-extrabold scale-110";
                } else if (answer === true) {
                  ballSymbol = "🟢"; 
                } else if (answer === false) {
                  ballSymbol = "🔴";
                }

                return (
                  <span key={i} className={`text-sm ${ballColor}`} title={`الركلة ${i + 1}`}>
                    {ballSymbol}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Question Display Card */}
          <div className="bg-[#0f0f18] p-4 rounded-3xl border border-gray-800/80 relative space-y-4 min-h-[220px]">
            {/* Top metadata */}
            <div className="flex justify-between items-center">
              <span className="text-[9px] text-yellow-500 font-extrabold bg-yellow-950/40 px-2 py-0.5 rounded border border-yellow-900/40">
                {wcCurrentQuestion?.category}
              </span>
              <span className="text-[9px] text-zinc-400 font-bold">
                الركلة {wcCurrentQuestionIdx + 1} من {wcQuestionsCount}
              </span>
            </div>

            {/* Question Text */}
            <div className="py-2 text-right">
              <h2 className="text-sm font-black text-white leading-relaxed select-text">
                {wcCurrentQuestion?.text}
              </h2>
            </div>

            {/* MCQ Options */}
            {wcCurrentQuestion?.type === 'MCQ' ? (
              <div className="space-y-2 mt-2">
                {wcCurrentQuestion.options?.map((option, idx) => {
                  let optStyle = "bg-zinc-950/60 border-zinc-900 text-zinc-300 hover:border-zinc-800";
                  
                  if (answerChecked) {
                    if (idx.toString() === wcCurrentQuestion.correctAnswer) {
                      optStyle = "bg-green-950/40 border-green-700 text-green-300 font-extrabold";
                    } else if (selectedOption === idx) {
                      optStyle = "bg-rose-950/40 border-rose-850 text-rose-300 line-through opacity-70";
                    } else {
                      optStyle = "bg-zinc-950/20 border-zinc-950 text-zinc-600 opacity-40";
                    }
                  } else if (selectedOption === idx) {
                    optStyle = "bg-amber-950/40 border-amber-500/80 text-amber-300 font-extrabold shadow-md";
                  }

                  return (
                    <button
                      key={idx}
                      disabled={answerChecked}
                      onClick={() => setSelectedOption(idx)}
                      className={`w-full p-2.5 rounded-xl border text-right text-xs transition-all flex items-center justify-between cursor-pointer ${optStyle}`}
                    >
                      <span className="leading-tight">{option}</span>
                      <span className="font-mono text-[10px] text-zinc-500">[{idx + 1}]</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Written text answer field */
              <div className="space-y-3 mt-2 text-right">
                <input
                  type="text"
                  disabled={answerChecked}
                  value={writtenAnswer}
                  onChange={(e) => setWrittenAnswer(e.target.value)}
                  placeholder="اكتب الإجابة باللغة العربية بوضوح..."
                  className="w-full p-2.5 text-xs bg-zinc-950 border border-zinc-900 rounded-xl text-white focus:outline-none focus:border-amber-500 text-center"
                />
                
                {answerChecked && (
                  <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-900 text-center text-xs">
                    <span className="text-zinc-500 block text-[9px]">الإجابة النموذجية المبرمجة:</span>
                    <span className="text-amber-400 font-black mt-0.5 block">[{wcCurrentQuestion?.correctAnswer}]</span>
                  </div>
                )}
              </div>
            )}

            {/* Check / Next action button footer */}
            <div className="pt-2">
              {!answerChecked ? (
                <button
                  onClick={checkWcAnswer}
                  className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 text-black font-extrabold text-xs rounded-2xl shadow-lg transition-all hover:scale-[1.01] cursor-pointer"
                >
                  تأكيد ضربة الإجابة ⚡⚽
                </button>
              ) : (
                <div className="space-y-2">
                  <div className={`p-3 rounded-xl border text-xs text-center font-bold ${
                    isCorrect 
                      ? 'bg-green-950/40 border-green-900 text-green-300' 
                      : 'bg-rose-950/40 border-rose-900/50 text-rose-300'
                  }`}>
                    {isCorrect ? "🎉 هدف رائع قوووول! أصبت الإجابة الصحيحة لتبقى الكأس قريبة!" : "❌ تصدت لها العارضة! إجابة غير صحيحة، حاول التركيز بالضربة القادمة."}
                  </div>
                  <button
                    onClick={nextWcQuestion}
                    className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-xs rounded-2xl shadow-lg transition-all hover:scale-[1.01] cursor-pointer"
                  >
                    انتقال للضربة التالية ⏭️⚽
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Render 3: Player 1 Finished Turn transitional screen
    if (wcMatchStatus === "p1_finished") {
      return (
        <div className="space-y-4 animate-fade-in text-center">
          {renderWcHeader()}

          <div className="bg-[#101017] border border-gray-900 rounded-3xl p-6 space-y-6">
            <div className="w-16 h-16 bg-gradient-to-tr from-amber-500 to-yellow-400 rounded-full flex items-center justify-center text-2xl mx-auto shadow-md shadow-yellow-900/10">
              👏
            </div>

            <div className="space-y-2">
              <h2 className="text-sm font-black text-white">انتهى دور البطل المسدد [ {match.player1?.name} ]</h2>
              <p className="text-xs text-zinc-400">لقد سدد كافة كراته الدينية في البطولة</p>
            </div>

            <div className="p-4 bg-zinc-950/60 border border-zinc-900 rounded-2xl text-center">
              <span className="text-[10px] text-zinc-500 block font-bold leading-none mb-1">النتيجة المسجلة</span>
              <span className="text-xl font-black text-yellow-400">⚽ {match.score1} هدف صحيح!</span>
            </div>

            <div className="p-3.5 bg-amber-950/15 border border-amber-900/30 rounded-xl">
              <p className="text-xs text-zinc-300 leading-relaxed font-semibold">
                والآن، حان دور البطل المنافس <span className="text-yellow-400 font-black">[{match.player2?.name}]</span> ليتقدم إلى الملعب ويسدد كراته لتخطي نتيجة خصمك!
              </p>
            </div>

            <button
              onClick={() => {
                setWcCurrentPlayerTurn(2);
                setWcCurrentQuestionIdx(0);
                setWcMatchStatus("p2_intro");
              }}
              className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 text-black font-black text-xs rounded-2xl shadow-lg transition-all hover:scale-[1.02] cursor-pointer"
            >
              تجهيز الجوال لـ [{match.player2?.name}] ⏭️
            </button>
          </div>
        </div>
      );
    }

    // Render 4: Tiebreaker Intro
    if (wcMatchStatus === "tiebreaker_intro") {
      return (
        <div className="space-y-4 animate-fade-in text-center">
          {renderWcHeader()}

          <div className="bg-[#101017] border border-gray-900 rounded-3xl p-6 space-y-6">
            <div className="w-16 h-16 bg-red-600/10 border border-red-500/20 rounded-full flex items-center justify-center text-3xl mx-auto animate-pulse">
              ⚡🥅
            </div>

            <div className="space-y-2">
              <h2 className="text-sm font-black text-white text-red-400">ركلات الترجيح الحاسمة (الموت المفاجئ)!</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                انتهى الوقت الأصلي بتعادل حماسي للغاية <span className="text-yellow-400 font-extrabold">{match.score1} - {match.score2}</span>!
              </p>
            </div>

            <div className="p-3.5 bg-zinc-950/60 border border-zinc-900 rounded-xl space-y-1 text-xs">
              <span className="text-amber-300 font-extrabold block">ركلة رقم: {wcTiebreakerRound}</span>
              <p className="text-zinc-400 text-[11px] leading-tight mt-1">
                يسدد كل لاعب سؤالاً واحداً على التوالي. إذا نجح أحدهما وأخفق الآخر، يفوز الناجح فوراً!
              </p>
            </div>

            <button
              onClick={() => {
                setWcMatchStatus("tiebreaker_p1");
                const currentLevel = wcSelectedLevel === 4 ? 2 : wcSelectedLevel; 
                drawWcQuestionSpec(currentLevel);
              }}
              className="w-full py-3.5 bg-gradient-to-r from-red-600 to-amber-600 text-white font-black text-xs rounded-2xl shadow-lg transition-all hover:scale-[1.02] cursor-pointer"
            >
              البدء بركلة [ {match.player1?.name} ] الأولى 🚀
            </button>
          </div>
        </div>
      );
    }

    // Render 5: Tiebreaker Active Shots (p1/p2 shootout)
    if (wcMatchStatus === "tiebreaker_p1" || wcMatchStatus === "tiebreaker_p2") {
      const isP1 = wcMatchStatus === "tiebreaker_p1";
      const shooter = isP1 ? match.player1 : match.player2;

      return (
        <div className="space-y-4 animate-fade-in">
          {renderWcHeader()}

          <div className="bg-red-950/20 border border-red-900/40 p-3 rounded-2xl flex items-center gap-2">
            <span className="text-base">🧤</span>
            <div>
              <span className="text-[9px] text-red-400 block font-bold">⚽ ركلة جزاء حاسمة (الموت المفاجئ)</span>
              <span className="text-xs font-black text-zinc-200">اللاعب الحالي: [{shooter?.name}]</span>
            </div>
          </div>

          <div className="bg-[#0f0f18] p-4 rounded-3xl border border-gray-800/80 relative space-y-4 min-h-[220px]">
            <div className="flex justify-between items-center">
              <span className="text-[9px] text-red-500 font-extrabold bg-red-950/40 px-2 py-0.5 rounded border border-red-900/30">
                ركلات الترجيح الحاسمة
              </span>
              <span className="text-[9px] text-zinc-400 font-bold">
                الجولة {wcTiebreakerRound}
              </span>
            </div>

            <div className="py-2 text-right">
              <h2 className="text-sm font-black text-white leading-relaxed">
                {wcCurrentQuestion?.text}
              </h2>
            </div>

            {wcCurrentQuestion?.type === 'MCQ' ? (
              <div className="space-y-2 mt-2">
                {wcCurrentQuestion.options?.map((option, idx) => {
                  let optStyle = "bg-zinc-950/60 border-zinc-900 text-zinc-300 hover:border-zinc-800";
                  if (answerChecked) {
                    if (idx.toString() === wcCurrentQuestion.correctAnswer) {
                      optStyle = "bg-green-950/40 border-green-700 text-green-300 font-extrabold";
                    } else if (selectedOption === idx) {
                      optStyle = "bg-rose-950/40 border-rose-850 text-rose-300 line-through opacity-70";
                    } else {
                      optStyle = "bg-zinc-950/20 border-zinc-950 text-zinc-600 opacity-40";
                    }
                  } else if (selectedOption === idx) {
                    optStyle = "bg-red-950/40 border-red-500/80 text-red-300 font-extrabold shadow-md";
                  }

                  return (
                    <button
                      key={idx}
                      disabled={answerChecked}
                      onClick={() => setSelectedOption(idx)}
                      className={`w-full p-2.5 rounded-xl border text-right text-xs transition-all flex items-center justify-between cursor-pointer ${optStyle}`}
                    >
                      <span>{option}</span>
                      <span className="font-mono text-[10px] text-zinc-500">[{idx + 1}]</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3 mt-2 text-right">
                <input
                  type="text"
                  disabled={answerChecked}
                  value={writtenAnswer}
                  onChange={(e) => setWrittenAnswer(e.target.value)}
                  placeholder="اكتب الإجابة باللغة العربية بوضوح..."
                  className="w-full p-2.5 text-xs bg-zinc-950 border border-zinc-900 rounded-xl text-white focus:outline-none focus:border-red-500 text-center"
                />
                {answerChecked && (
                  <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-900 text-center text-xs">
                    <span className="text-zinc-500 block text-[9px]">الإجابة الدقيقة:</span>
                    <span className="text-amber-400 font-black mt-0.5 block">[{wcCurrentQuestion?.correctAnswer}]</span>
                  </div>
                )}
              </div>
            )}

            <div className="pt-2">
              {!answerChecked ? (
                <button
                  onClick={checkWcAnswer}
                  className="w-full py-3 bg-gradient-to-r from-red-600 to-red-700 text-white font-extrabold text-xs rounded-2xl shadow-lg transition-all hover:scale-[1.01] cursor-pointer"
                >
                  تسديد ركلة الترجيح ⚡🥅
                </button>
              ) : (
                <div className="space-y-2">
                  <div className={`p-3 rounded-xl border text-xs text-center font-bold ${
                    isCorrect 
                      ? 'bg-green-950/40 border-green-905 text-green-300' 
                      : 'bg-rose-950/40 border-rose-900/50 text-rose-300'
                  }`}>
                    {isCorrect ? "🎉 هدف رائع قوووول! ركلة ناجحة وضغط كبير على المقابل!" : "❌ تصدت العارضة والمدرجات تشتعل! الركلة ضائعة!"}
                  </div>
                  <button
                    onClick={nextWcQuestion}
                    className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-xs rounded-2xl shadow-lg transition-all hover:scale-[1.01] cursor-pointer"
                  >
                    {isP1 ? `الانتقال لركلة [ ${match.player2?.name} ]` : "إظهار نتيجة الضربات الحاسمة ⏭️"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Render 6: Match Finished
    if (wcMatchStatus === "match_finished") {
      const p1Winner = match.winnerId === match.player1?.id;
      const winnerName = p1Winner ? match.player1?.name : match.player2?.name;

      return (
        <div className="space-y-4 animate-fade-in text-center">
          {renderWcHeader()}

          <div className="bg-[#101017] border border-gray-900 rounded-3xl p-6 space-y-6">
            <div className="w-16 h-16 bg-gradient-to-tr from-yellow-500 to-amber-400 rounded-full flex items-center justify-center text-3xl mx-auto select-none animate-bounce">
              🏆
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-bold text-yellow-400 bg-yellow-950/40 border border-yellow-900/40 px-3 py-0.5 rounded-full">
                انتهاء المواجهة الرسمية
              </span>
              <h2 className="text-base font-black text-white mt-1">تأهل البطل الديني للدور التالي!</h2>
            </div>

            {/* Electronic Scoreboard Grid */}
            <div className="bg-[#09090f] border border-gray-900 p-4 rounded-2xl grid grid-cols-3 items-center">
              <div>
                <span className="text-xl block leading-none select-none">👦</span>
                <span className={`text-[11px] font-black mt-1.5 block truncate max-w-[65px] ${p1Winner ? 'text-amber-300' : 'text-zinc-500'}`}>{match.player1?.name}</span>
              </div>
              <div className="text-center font-mono font-black text-2xl text-yellow-400 tracking-wide bg-zinc-950 py-1.5 rounded-xl border border-zinc-900">
                {match.score1} - {match.score2}
              </div>
              <div>
                {match.player2 ? (
                  <>
                    <span className="text-xl block leading-none select-none">👧</span>
                    <span className={`text-[11px] font-black mt-1.5 block truncate max-w-[65px] ${!p1Winner ? 'text-amber-300' : 'text-zinc-500'}`}>{match.player2?.name}</span>
                  </>
                ) : (
                  <>
                    <span className="text-xl block leading-none opacity-20 select-none">🤖</span>
                    <span className="text-[10px] text-zinc-700 mt-1.5 block">فارغ</span>
                  </>
                )}
              </div>
            </div>

            <div className="p-3 bg-zinc-950/60 border border-zinc-950 rounded-xl">
              <p className="text-xs text-zinc-300 leading-normal font-semibold">
                ⭐️ نبارك للبطل المحتد والذكي <span className="text-yellow-400 font-extrabold">[{winnerName}]</span> تأهله اللائق والمستحق للدور التالي من المسابقة وصعوده على خط الكأس المعظم!
              </p>
            </div>

            <button
              onClick={advanceWcTournament}
              className="w-full py-4 bg-gradient-to-r from-yellow-500 to-amber-600 text-black font-extrabold text-xs rounded-2xl shadow-lg transition-all hover:scale-[1.02] cursor-pointer"
            >
              متابعة البطولة والانتقال للمباراة التالية ⏭️⚽
            </button>
          </div>
        </div>
      );
    }

    return null;
  }

  // SCREEN 2: ACTIVE TRIVIA GAMEPLAY
  function renderGameScreen() {
    if (playMode === "world_cup") {
      return renderWcGameScreen();
    }

    if (gameState === 'ended' || players.filter(p => p.active).length <= 1) {
      return renderVictoryLeaderboardScreen();
    }

    if (!currentQuestion) {
      return (
        <div className="space-y-4 text-center py-10">
          <p className="text-gray-400 text-xs">جاري سحب سؤال ملائم وصحي للخصم...</p>
          <button 
            onClick={() => drawQuestionForPlayer(currentTurnPlayerIndex)}
            className="px-4 py-2 bg-[#6c63ff] text-white text-xs font-bold rounded-xl"
          >
            جرب إعادة سحب سؤال 🗳️
          </button>
        </div>
      );
    }

    const activeTurnPlayer = players[currentTurnPlayerIndex];

    return (
      <div className="space-y-4">
        {/* Active Header spotlight */}
        <div className="bg-[#101017] p-3 rounded-2xl border border-gray-900 flex justify-between items-center">
          <div className="flex items-center gap-2">
            {/* Round Initial badge with pulsing aura */}
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#6c63ff] to-[#ff6584] text-white flex items-center justify-center font-black relative overflow-hidden ring-2 ring-purple-900/50">
              <span className="text-base">{activeTurnPlayer?.name.charAt(0)}</span>
              <div className="absolute inset-0 bg-white/20 animate-pulse pointer-events-none"></div>
            </div>
            <div>
              <span className="text-[10px] text-gray-500 block">الدور الحالي للعب</span>
              <h3 className="text-base font-black text-white leading-none mt-1">{activeTurnPlayer?.name}</h3>
            </div>
          </div>
          <div className="text-left">
            <span className="text-[10px] text-gray-500 block">رصيد النقاط</span>
            <span className="text-sm font-black text-yellow-400 mt-1 block">⭐ {activeTurnPlayer?.score} نقطة</span>
          </div>
        </div>

        {/* Lives visual container */}
        <div className="bg-gray-950/60 border border-gray-900/60 p-2.5 rounded-xl flex items-center justify-between text-xs">
          <span className="text-gray-400">الحيوات المتبقية:</span>
          <div className="flex gap-1">
            {Array.from({ length: activeTurnPlayer?.initialLives || 3 }).map((_, i) => (
              <span key={i} className="transition-all duration-300">
                {i < (activeTurnPlayer?.lives || 0) ? (
                  <Heart className="w-5 h-5 text-red-500 fill-red-500 animate-pulse" />
                ) : (
                  <Heart className="w-5 h-5 text-zinc-700" />
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Question Panel */}
        <div className="bg-[#0f0f18] p-4 rounded-3xl border border-gray-800/80 relative space-y-4 min-h-[220px]">
          {/* Metadata indicators */}
          <div className="flex justify-between items-center">
            <span className="text-[9px] font-black uppercase text-purple-400 bg-purple-950/60 border border-purple-900/60 px-2.5 py-0.5 rounded-full">
              🧭 {currentQuestion.category}
            </span>
            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
              currentQuestion.level === 1 ? 'bg-green-950/40 text-green-400 border border-green-900/60' :
              currentQuestion.level === 2 ? 'bg-amber-950/40 text-amber-400 border border-amber-900/60' :
              'bg-rose-950/40 text-rose-400 border border-rose-900/60'
            }`}>
              مستوى {currentQuestion.level === 1 ? 'سهل' : currentQuestion.level === 2 ? 'متوسط' : 'صعب'}
            </span>
          </div>

          {/* Question Sentence */}
          <h4 className="text-sm md:text-base font-black text-[#e8e8f0] leading-relaxed text-right pt-1 selection:bg-purple-900">
            {currentQuestion.text}
          </h4>

          {/* ANSWERS CONTAINER (MCQ choice VS Written Free Input text area) */}
          <div className="pt-2">
            {currentQuestion.type === 'MCQ' ? (
              // Choices layout grid (4 option buttons/blocks)
              <div className="grid grid-cols-1 gap-2">
                {currentQuestion.options && currentQuestion.options.map((opt, idx) => {
                  let optStyle = "bg-zinc-950 border-gray-900 text-gray-300 hover:bg-zinc-900 hover:border-gray-800";
                  
                  if (answerChecked) {
                    if (idx.toString() === currentQuestion.correctAnswer) {
                      optStyle = "bg-green-950/40 border-green-500 text-green-300 ring-2 ring-green-900";
                    } else if (selectedOption === idx) {
                      optStyle = "bg-rose-950/40 border-rose-500 text-rose-300";
                    } else {
                      optStyle = "bg-zinc-950/10 border-zinc-900 text-zinc-500 opacity-60";
                    }
                  } else if (selectedOption === idx) {
                    optStyle = "bg-[#6c63ff]/20 border-[#6c63ff] text-white font-bold shadow-md shadow-[#6c63ff]/10";
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectMCQ(idx)}
                      disabled={answerChecked}
                      className={`w-full p-3 text-xs rounded-xl border text-right transition-all cursor-pointer font-bold select-none ${optStyle}`}
                    >
                      <div className="flex justify-between items-center gap-2">
                        <span>{opt}</span>
                        <span className="text-[10px] font-mono text-zinc-500 select-none bg-black/40 w-5 h-5 rounded-md flex items-center justify-center">
                          {idx === 0 ? 'أ' : idx === 1 ? 'ب' : idx === 2 ? 'ج' : 'د'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              // Written answer input field
              <div className="space-y-2">
                <input
                  type="text"
                  value={writtenAnswer}
                  onChange={(e) => { if (!answerChecked) setWrittenAnswer(e.target.value); }}
                  placeholder="اكتب الإجابة المفترضة باللغة العربية..."
                  className={`w-full p-3 text-xs bg-zinc-950 border rounded-xl text-white text-right focus:outline-none focus:border-[#6c63ff] tracking-wide ${
                    answerChecked 
                      ? isCorrect 
                        ? 'bg-green-950/40 border-green-500 text-green-200' 
                        : 'bg-rose-950/40 border-rose-500 text-rose-200'
                      : 'border-gray-900'
                  }`}
                  disabled={answerChecked}
                />
                
                {answerChecked && !isCorrect && (
                  <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800 text-[11px] text-zinc-300">
                    💡 الإجابة الصحيحة المحددة: <strong className="text-white">[{currentQuestion.correctAnswer}]</strong>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Action Button feedback bar (Submit OR Next Question turn changer) */}
        {!answerChecked ? (
          <button
            onClick={handleCheckAnswer}
            className="w-full py-3 bg-[#6c63ff] hover:bg-[#5b52e6] text-white font-extrabold text-xs rounded-2xl shadow transition-all cursor-pointer"
          >
            تأكيد الإجابة وإرسالها ⚡
          </button>
        ) : (
          <div className="space-y-2">
            {/* Visual alert message card */}
            <div className={`p-3 rounded-xl border text-xs text-center font-bold ${
              isCorrect 
                ? 'bg-green-950/40 border-green-900 text-green-300' 
                : 'bg-rose-950/40 border-rose-900/50 text-rose-300'
            }`}>
              {isCorrect ? "🎉 أحسنت! إجابة دقيقة وحصلت على +10 نقاط!" : "💔 إجابة جانبها الصواب بالخطأ ونقص حيواتك!"}
            </div>

            <button
              onClick={handleNextTurn}
              className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-[#128a50] text-white font-black text-xs rounded-2xl shadow-lg transition-all hover:scale-[1.01] cursor-pointer"
            >
              انتقال للسؤال والخصم التالي ⏭️
            </button>
          </div>
        )}
      </div>
    );
  }

  // SCREEN 3: END SCREEN & FINAL VICTORY LEADERBOARD TABLE
  function renderVictoryLeaderboardScreen() {
    const activePlayers = players.filter(p => p.active);
    const sorted = [...players].sort((a,b) => {
      if (a.active && !b.active) return -1;
      if (!a.active && b.active) return 1;
      return b.score - a.score;
    });

    const trueWinner = sorted[0];

    return (
      <div className="space-y-5 text-center">
        {/* Animated sparkling crown wrapper */}
        <div className="py-6 select-none relative flex flex-col items-center">
          <div className="w-20 h-20 bg-gradient-to-tr from-yellow-500 to-amber-300 rounded-full flex items-center justify-center shadow-lg ring-4 ring-yellow-900/60 text-4xl animate-bounce">
            👑
          </div>
          <h2 className="text-xl font-black text-yellow-400 mt-4 leading-none">تتويج البطل الفائز!</h2>
          <p className="text-xs text-gray-400 mt-1">تغلبت على كافة الصعاب وخرجت منتصراً</p>
          
          {trueWinner && (
            <div className="bg-yellow-950/30 border border-yellow-800/40 px-5 py-2.5 rounded-full text-sm font-black text-yellow-300 mt-3 shadow-inner">
              🏆 الغالب هو: [{trueWinner.name}] بسكور {trueWinner.score} نقطة!
            </div>
          )}
        </div>

        {/* Global Leaderboard listing */}
        <div className="bg-gray-950/60 border border-gray-900 rounded-2xl p-3 text-right">
          <span className="text-xs font-bold text-gray-400 mb-2 block border-b border-gray-900 pb-1">📊 ترتيب المتنافسين</span>
          <div className="space-y-2 max-h-[220px] overflow-y-auto scrollbar-none">
            {sorted.map((p, idx) => (
              <div 
                key={p.id} 
                className={`p-2.5 rounded-xl border flex justify-between items-center text-xs ${
                  p.id === trueWinner?.id 
                    ? 'bg-yellow-950/20 border-yellow-800/40 text-yellow-300 font-bold' 
                    : p.active 
                      ? 'bg-zinc-900/70 border-zinc-800 text-zinc-300' 
                      : 'bg-[#101017] border-gray-900 text-gray-500 opacity-60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-black/50 text-[10px] flex items-center justify-center font-bold">
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                  </span>
                  <span>{p.name}</span>
                  {!p.active && <span className="text-[9px] bg-red-950/60 border border-red-900/60 text-red-400 px-1.5 py-0.2 rounded">تم إقصاؤه</span>}
                </div>
                <div className="text-left font-mono font-bold">
                  {p.score} نقطة
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Replay controller */}
        <div className="pt-2">
          <button
            onClick={() => {
              setGameState("not_started");
              setActiveTab("setup");
            }}
            className="w-full py-3 h bg-[#6c63ff] hover:bg-[#574ee0] text-white font-extrabold text-xs rounded-xl cursor-pointer"
          >
            🔄 جولة جديدة بنفس المدعوين
          </button>
        </div>
      </div>
    );
  }

  // SCREEN 3: QUESTIONS ADMIN (CRUD & REORDERING)
  function renderQuestionsScreen() {
    return (
      <div className="space-y-4">
        {/* Top filter controller */}
        <div className="bg-[#101017] p-3 rounded-xl border border-gray-900 space-y-2">
          <div className="flex justify-between items-center border-b border-gray-900 pb-2">
            <span className="text-xs font-bold text-gray-300">⚙️ لوحة الأسئلة ({filteredQuestions.length} سؤال مصفى)</span>
            <button
              onClick={handleOpenAddModal}
              className="bg-purple-600 hover:bg-purple-700 text-white px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer"
            >
              ➕ س / ج جديد
            </button>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            {/* text query field */}
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالنص أو التصنيف..."
                className="w-full pl-3 pr-8 py-1.5 text-xs bg-[#09090f] border border-gray-800 rounded-lg text-white text-right focus:outline-none"
              />
              <Search className="w-3.5 h-3.5 text-gray-500 absolute top-2.5 right-2.5" />
            </div>

            {/* Selector level filter */}
            <div className="flex gap-1">
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs bg-[#09090f] border border-gray-800 rounded-lg text-white text-right focus:outline-none"
              >
                <option value="all">كل الصعوبات</option>
                <option value="1">المستوى 1 (سهل)</option>
                <option value="2">المستوى 2 (متوسط)</option>
                <option value="3">المستوى 3 (صعب)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table representation - Compact cards flow for mobile WebView suitability */}
        <div className="max-h-[385px] overflow-y-auto space-y-2.5 pr-1 scrollbar-thin">
          {filteredQuestions.length === 0 ? (
            <div className="text-center py-12 text-xs text-gray-500">
              لا توجد أسئلة بمطابقة البحث المكتوب.
            </div>
          ) : (
            filteredQuestions.map((q, index) => {
              // we locate original index in state array to handle moving reorder correctly
              const originalIdx = questions.findIndex(item => item.id === q.id);
              
              return (
                <div key={q.id} className="bg-gray-950 p-2.5 rounded-xl border border-gray-900/60 text-right space-y-1.5 relative overflow-hidden group hover:border-gray-800 transition-all">
                  
                  {/* Category level tags */}
                  <div className="flex justify-between items-center text-[9px]">
                    <span className="text-purple-400 font-bold bg-purple-950/30 px-2 py-0.2 rounded-full font-mono select-none">
                      #{index + 1} | 🧭 {q.category}
                    </span>
                    <span className={`px-2 py-0.2 rounded-full font-bold select-none ${
                        q.level === 1 ? 'bg-green-950/50 text-green-400' :
                        q.level === 2 ? 'bg-amber-950/50 text-amber-400' :
                        'bg-rose-950/50 text-rose-400'
                    }`}>
                      {q.level === 1 ? 'سهل' : q.level === 2 ? 'متوسط' : 'صعب'}
                    </span>
                    <span className="text-slate-400 font-mono text-[9px]">{q.type === 'MCQ' ? 'MCQ 🗂️' : 'كتابة ✏️'}</span>
                  </div>

                  {/* text core question */}
                  <p className="text-xs font-bold text-white leading-relaxed">{q.text}</p>

                  {/* options indicator */}
                  {q.type === 'MCQ' && q.options && (
                    <div className="grid grid-cols-2 gap-1 text-[9px] text-gray-400">
                      {q.options.map((opt, oIdx) => (
                        <div 
                          key={oIdx} 
                          className={`p-1 rounded truncate ${
                            oIdx.toString() === q.correctAnswer 
                              ? 'bg-green-950/20 border border-green-900/40 text-green-300 font-bold' 
                              : 'bg-zinc-900/30 text-gray-500'
                          }`}
                        >
                          * {opt}
                        </div>
                      ))}
                    </div>
                  )}

                  {q.type === 'written' && (
                    <p className="text-[10px] text-green-400 bg-green-950/10 p-1.5 rounded inline-block">
                      الحل الصحيح: <span className="font-extrabold">{q.correctAnswer}</span>
                    </p>
                  )}

                  {/* Move Up/Down and Edit/Delete bar */}
                  <div className="flex justify-between items-center pt-2 border-t border-gray-900 text-xs">
                    {/* Reordering indicators */}
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleMoveQuestion(originalIdx, 'up')}
                        disabled={originalIdx === 0}
                        className={`p-1.5 rounded-lg border cursor-pointer ${
                          originalIdx === 0 
                            ? 'text-gray-700 border-zinc-900 bg-zinc-950 cursor-not-allowed' 
                            : 'text-gray-400 border-zinc-805 hover:text-white bg-zinc-900/60'
                        }`}
                        title="تحريك لأعلى"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      
                      <button
                        onClick={() => handleMoveQuestion(originalIdx, 'down')}
                        disabled={originalIdx === questions.length - 1}
                        className={`p-1.5 rounded-lg border cursor-pointer ${
                          originalIdx === questions.length - 1 
                            ? 'text-gray-700 border-zinc-900 bg-zinc-950 cursor-not-allowed' 
                            : 'text-gray-400 border-zinc-805 hover:text-white bg-zinc-900/60'
                        }`}
                        title="تحريك لأسفل"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Edit/Delete control keys */}
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleOpenEditModal(q)}
                        className="p-1 px-2.5 rounded-lg border border-indigo-900 text-indigo-400 hover:bg-slate-900 text-[10px] font-bold cursor-pointer transition-colors"
                      >
                        تعديل
                      </button>
                      <button
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-1 px-2 text-red-400 border border-red-950 bg-red-950/10 hover:bg-red-950/40 rounded-lg text-[10px] cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  </div>

                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // SCREEN 4: BULK ADD SYSTEM (IMPORT RAPID DELIMITED FILE)
  function renderBulkAddScreen() {
    return (
      <div className="space-y-4">
        {/* Formatted Guide with highlights */}
        <div className="bg-[#101017] p-3 rounded-xl border border-gray-900 space-y-2 text-right">
          <span className="text-xs font-black text-[#ff6584] block border-b border-[#ff6584]/20 pb-1 flex items-center gap-1">
            <Info className="w-4 h-4 text-pink-400" />
            شرح طريقة ودليل الإضافة بالجملة
          </span>
          <p className="text-[11px] text-gray-300 leading-relaxed">
            اكتب أو الصق عدة أسئلة دفعة واحدة. يجب أن يتكون كل سؤال من سطر مستقل مفصول بعلامة الشاقول التعبيرية <strong className="text-pink-400 font-extrabold font-mono">"|"</strong>.
          </p>

          {/* Interactive Highlight example frame code */}
          <div className="bg-[#0c0c14] border border-zinc-800 rounded-lg p-2 text-[10px] space-y-2 select-all font-mono leading-relaxed">
            {/* Format 1 highlight panel */}
            <div>
              <span className="bg-amber-950/50 text-amber-400 font-bold px-1 rounded inline-block mb-1 font-bold">صيغة MCQ (اختيار المتعدد):</span>
              <p className="text-gray-400 text-[9.5px]">
                <span className="text-purple-400 font-extrabold">اختيار</span> | السؤال | خيار1 | خيار2 | خيار3 | خيار4 | <span className="text-amber-400 font-extrabold">رقم الإجابة (1-4)</span> | المستوى | التصنيف
              </p>
            </div>
            {/* Format 2 written highlight info */}
            <div>
              <span className="bg-green-950/50 text-green-400 font-bold px-1 rounded inline-block mb-1 font-bold">صيغة مكتوبة (إجابة حرة):</span>
              <p className="text-gray-400 text-[9.5px]">
                <span className="text-purple-400 font-extrabold">كتابي</span> | السؤال | <span className="text-green-400 font-extrabold">الإجابة الدقيقة</span> | المستوى | التصنيف
              </p>
            </div>
          </div>

          <div className="flex gap-2 justify-start pt-1">
            <button
              onClick={loadBulkDemo}
              className="bg-purple-950/30 text-purple-300 border border-purple-900/60 hover:bg-purple-950/60 font-bold px-3 py-1.5 rounded-lg text-[10px] flex items-center gap-1 cursor-pointer"
            >
              📋 تعبئة سطر تجريبي
            </button>
          </div>
        </div>

        {/* Input Text Area block */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-gray-300 block">الصق الأسطر هنا في مساحة العمل:</label>
          <textarea
            value={bulkInputText}
            onChange={(e) => setBulkInputText(e.target.value)}
            placeholder={`مثال:\nاختيار | من هو رفيق الرسول في الهجرة؟ | أبو بكر الصديق | عمر بن الخطاب | علي بن أبي طالب | عثمان بن عفان | 1 | 1 | سيرة نبوية`}
            className="w-full px-3 py-2 text-xs bg-[#09090f] border border-gray-800 rounded-xl focus:outline-none focus:border-pink-600 text-white min-h-[140px] text-right font-mono"
          />
        </div>

        {/* Live parsed Dry-run validation boxes */}
        {bulkInputText.trim() && (
          <div className="bg-[#0e0e16] p-3 rounded-xl border border-gray-900 space-y-2">
            <span className="text-[11px] font-bold text-gray-400 block border-b border-gray-900 pb-1">🔍 معالج ومفحص الأسطر بالوقت الحقيقي:</span>

            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div className="bg-green-950/20 p-2 rounded-lg border border-green-900/40 text-green-300">
                ✅ أسئلة سليمة جاهزة: <strong className="text-white text-xs">{parsedPreview.valid.length}</strong>
              </div>
              <div className="bg-rose-950/20 p-2 rounded-lg border border-rose-900/40 text-rose-300">
                ❌ أسطر بها أخطاء: <strong className="text-white text-xs">{parsedPreview.invalid.length}</strong>
              </div>
            </div>

            {/* Invalid error reports slider check */}
            {parsedPreview.invalid.length > 0 && (
              <div className="max-h-[90px] overflow-y-auto space-y-1 bg-black/40 p-1.5 rounded-lg">
                {parsedPreview.invalid.map((inv, idx) => (
                  <p key={idx} className="text-[9px] text-red-400 leading-relaxed">
                    سطر {inv.lineNum}: {inv.reason}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Import confirmation action button */}
        <div>
          <button
            onClick={handleImportBulk}
            disabled={parsedPreview.valid.length === 0}
            className={`w-full py-3 rounded-2xl font-black text-xs text-center text-white flex items-center justify-center gap-1 cursor-pointer transition-all ${
              parsedPreview.valid.length > 0
                ? 'bg-gradient-to-r from-pink-600 to-purple-600 hover:scale-[1.01] shadow-lg shadow-pink-900/20'
                : 'bg-zinc-800 border-zinc-900 text-zinc-500 cursor-not-allowed'
            }`}
          >
            ⚡ استيراد ودمج الأسئلة المتاحة للبنك ({parsedPreview.valid.length})
          </button>
        </div>
      </div>
    );
  }
}
