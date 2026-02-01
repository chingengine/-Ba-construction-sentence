import React, { useState, useEffect, useCallback } from 'react';
import { Difficulty, GameState, SentenceData } from '../types';
import { generateBaSentence, generateEvaluation } from '../services/geminiService';
import { Block } from './Block';

// Icons
const CheckIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

const XIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const Spinner = () => (
  <div className="flex justify-center items-center space-x-2 animate-pulse">
    <div className="w-3 h-3 bg-red-600 rounded-full"></div>
    <div className="w-3 h-3 bg-red-600 rounded-full"></div>
    <div className="w-3 h-3 bg-red-600 rounded-full"></div>
  </div>
);

export const Quiz: React.FC = () => {
  // State
  const [gameState, setGameState] = useState<GameState>({
    currentQuestionIndex: 0,
    totalQuestions: 10,
    score: 0,
    difficulty: Difficulty.MEDIUM,
    history: [],
    isFinished: false,
  });

  const [loading, setLoading] = useState(true);
  const [sentenceData, setSentenceData] = useState<SentenceData | null>(null);
  const [currentBlocks, setCurrentBlocks] = useState<{ id: string; text: string; color: string }[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  
  // Evaluation State
  const [evaluating, setEvaluating] = useState(false);
  const [evaluationText, setEvaluationText] = useState<string>("");

  // Fetch Question
  const loadQuestion = useCallback(async (diff: Difficulty) => {
    setLoading(true);
    setFeedback(null);
    try {
      const data = await generateBaSentence(diff);
      setSentenceData(data);
      setCurrentBlocks(data.scrambledParts);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial Load
  useEffect(() => {
    loadQuestion(gameState.difficulty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drag Handlers
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault(); 
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === dropIndex) return;

    const newBlocks = [...currentBlocks];
    const [draggedItem] = newBlocks.splice(draggedIndex, 1);
    newBlocks.splice(dropIndex, 0, draggedItem);

    setCurrentBlocks(newBlocks);
    setDraggedIndex(null);
  };

  // Check Answer
  const checkAnswer = () => {
    if (!sentenceData) return;

    // Construct user sentence from blocks
    const userSentence = currentBlocks.map(b => b.text).join('');
    const correctSentence = sentenceData.parts.join('');

    const isCorrect = userSentence === correctSentence;

    setFeedback(isCorrect ? 'correct' : 'incorrect');
    
    setGameState(prev => ({
      ...prev,
      score: isCorrect ? prev.score + 1 : prev.score,
      history: [...prev.history, { question: prev.currentQuestionIndex + 1, correct: isCorrect }]
    }));
  };

  // Next Question / Finish Logic
  const handleNext = async () => {
    const isCorrect = feedback === 'correct';
    const nextIndex = gameState.currentQuestionIndex + 1;

    if (nextIndex >= gameState.totalQuestions) {
      // Finish Game
      setEvaluating(true);
      setGameState(prev => ({ ...prev, isFinished: true })); // Set finished first to switch view
      try {
        const text = await generateEvaluation(gameState.score + (isCorrect ? 0 : 0), gameState.totalQuestions);
        setEvaluationText(text);
      } catch (e) {
        setEvaluationText("Practice complete! Great effort during this festive season!");
      } finally {
        setEvaluating(false);
      }
      return;
    }

    // Adaptive Logic
    let nextDifficulty = gameState.difficulty;
    if (isCorrect) {
        if (gameState.difficulty === Difficulty.EASY) nextDifficulty = Difficulty.MEDIUM;
        else if (gameState.difficulty === Difficulty.MEDIUM) nextDifficulty = Difficulty.HARD;
    } else {
        if (gameState.difficulty === Difficulty.HARD) nextDifficulty = Difficulty.MEDIUM;
        else if (gameState.difficulty === Difficulty.MEDIUM) nextDifficulty = Difficulty.EASY;
    }

    setGameState(prev => ({
      ...prev,
      currentQuestionIndex: nextIndex,
      difficulty: nextDifficulty
    }));

    loadQuestion(nextDifficulty);
  };

  // Reset Game
  const resetGame = () => {
    setGameState({
      currentQuestionIndex: 0,
      totalQuestions: 10,
      score: 0,
      difficulty: Difficulty.MEDIUM,
      history: [],
      isFinished: false,
    });
    setEvaluationText("");
    loadQuestion(Difficulty.MEDIUM);
  };

  // --- RENDER HELPERS ---

  // Calculate Object Position based on Target Position
  const getPositionStyles = (pos: string) => {
    switch(pos) {
      case 'door': return 'top-8 right-8';
      case 'window': return 'top-8 left-8';
      case 'cabinet': return 'top-1/3 right-4';
      case 'table': return 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2';
      case 'wall': return 'top-4 left-1/2 -translate-x-1/2';
      case 'floor': return 'bottom-4 right-1/2 translate-x-1/2';
      default: return 'top-8 right-8';
    }
  };

  // UI: Finished Screen
  if (gameState.isFinished) {
    return (
      <div className="max-w-2xl mx-auto p-8 bg-white rounded-3xl shadow-xl text-center border-t-8 border-red-600 animate-in zoom-in duration-300">
        <h2 className="text-4xl font-bold text-red-800 mb-6">除夕大扫除完成！</h2>
        <div className="text-6xl mb-8 animate-bounce">🎊</div>
        
        {evaluating ? (
           <div className="flex flex-col items-center justify-center space-y-4 py-8">
             <Spinner />
             <p className="text-stone-500">老师正在生成评价报告...</p>
           </div>
        ) : (
          <>
            <p className="text-xl text-stone-600 mb-8">
              Score: <span className="font-bold text-red-600 text-3xl">{gameState.score}</span> / {gameState.totalQuestions}
            </p>
            
            <div className="bg-red-50 rounded-xl p-8 mb-8 text-left border border-red-100 relative overflow-hidden">
               <div className="absolute top-0 right-0 -mt-2 -mr-2 text-red-100 opacity-50">
                  <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6z" /></svg>
               </div>
               <h3 className="font-bold text-red-800 mb-4 text-sm tracking-wider flex items-center">
                 <span className="mr-2">📝</span> 老师评语 (Teacher's Feedback)
               </h3>
               <p className="text-stone-800 text-lg leading-relaxed whitespace-pre-line font-medium">
                 {evaluationText}
               </p>
            </div>

            <button 
              onClick={resetGame}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-8 rounded-full transition-colors shadow-lg shadow-red-200"
            >
              再试一次 (Play Again)
            </button>
          </>
        )}
      </div>
    );
  }

  // UI: Loading Question
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="text-red-600 font-bold text-xl">布置房间中...</div>
        <div className="text-stone-500 text-sm">Designing realistic props with AI...</div>
        <Spinner />
      </div>
    );
  }

  // UI: Game
  return (
    <div className="max-w-4xl mx-auto">
      {/* Header Info */}
      <div className="flex justify-between items-center mb-6 px-4">
        <div className="text-stone-500 font-medium">
          任务 {gameState.currentQuestionIndex + 1} / {gameState.totalQuestions}
        </div>
        <div className="flex items-center space-x-2">
           <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide border
             ${gameState.difficulty === Difficulty.EASY ? 'bg-green-50 text-green-700 border-green-200' : 
               gameState.difficulty === Difficulty.MEDIUM ? 'bg-yellow-50 text-yellow-700 border-yellow-200' : 
               'bg-red-50 text-red-700 border-red-200'}`}>
             Level: {gameState.difficulty}
           </span>
        </div>
      </div>

      {/* Main Game Card */}
      <div className="bg-white rounded-3xl shadow-xl border-t-8 border-red-500 overflow-hidden">
        
        {/* VISUAL FEEDBACK LAB (The "Room") */}
        {sentenceData && (
            <div className="relative h-[500px] bg-stone-100 border-b border-stone-200 overflow-hidden">
                {/* Background Decor */}
                <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(#ef4444 1px, transparent 1px)', backgroundSize: '20px 20px'}}></div>
                
                {/* Target Zone */}
                <div className={`absolute transition-all duration-500 ${getPositionStyles(sentenceData.visualData.targetPosition)}`}>
                    <div className="relative group">
                      {sentenceData.visualData.targetImage ? (
                        <img 
                          src={sentenceData.visualData.targetImage} 
                          alt="target" 
                          className="w-72 h-72 object-contain mix-blend-multiply filter drop-shadow-md transition-transform group-hover:scale-105"
                        />
                      ) : (
                        <div className="text-9xl filter drop-shadow-md">{sentenceData.visualData.targetEmoji}</div>
                      )}
                    </div>
                </div>

                {/* Object - The thing being moved */}
                <div 
                    className={`absolute transition-all duration-1000 ease-in-out z-10
                        ${feedback === 'correct' 
                            ? `${getPositionStyles(sentenceData.visualData.targetPosition)} scale-75` // Success: Move to target
                            : 'bottom-4 left-1/2 -translate-x-1/2' // Default: On the floor (messy)
                        }
                        ${feedback === 'incorrect' ? 'animate-shake' : ''} // Error: Shake
                    `}
                >
                    <div className="cursor-pointer hover:scale-110 transition-transform">
                      {sentenceData.visualData.objectImage ? (
                        <img 
                          src={sentenceData.visualData.objectImage} 
                          alt="object" 
                          className="w-56 h-56 object-contain mix-blend-multiply filter drop-shadow-lg"
                        />
                      ) : (
                        <div className="text-8xl filter drop-shadow-lg">{sentenceData.visualData.objectEmoji}</div>
                      )}
                    </div>
                </div>
                
                {/* Hint Text */}
                <div className="absolute bottom-2 right-2 text-stone-300 text-xs font-mono">
                    Scene: {sentenceData.visualData.targetPosition}
                </div>
            </div>
        )}

        <div className="p-6 md:p-10">
          <p className="text-center text-stone-500 mb-8">
            Arrange the blocks to clean up the room!
          </p>

          {/* Draggable Area */}
          <div className="flex flex-wrap justify-center gap-3 mb-10 min-h-[80px]">
            {currentBlocks.map((block, index) => (
              <Block
                key={block.id}
                index={index}
                {...block}
                colorClass={block.color}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                disabled={feedback !== null}
              />
            ))}
          </div>

          {/* Feedback Section */}
          <div className="min-h-[140px]">
          {feedback && (
            <div className={`rounded-xl p-6 animate-in fade-in slide-in-from-bottom-4 duration-500
              ${feedback === 'correct' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
              
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 mt-1">
                  {feedback === 'correct' ? <CheckIcon /> : <XIcon />}
                </div>
                <div className="flex-grow">
                  <h3 className={`text-lg font-bold mb-1 ${feedback === 'correct' ? 'text-green-800' : 'text-red-800'}`}>
                    {feedback === 'correct' ? 'Success! (位移成功)' : 'Oops! (结构错误)'}
                  </h3>
                  <p className="text-stone-700 mb-2">
                    {feedback === 'correct' 
                      ? "The object has been successfully moved/disposed!" 
                      : "Remember the structure: Subject + 把 + Object + Verb + Result"}
                  </p>
                  <div className="bg-white/60 rounded-lg p-3 mt-3 border border-white/50">
                    <p className="text-lg text-stone-800 font-medium">{sentenceData?.parts.join('')}</p>
                    <p className="text-stone-600 italic mt-1 text-sm">{sentenceData?.translation}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center pt-4">
            {!feedback ? (
              <button
                onClick={checkAnswer}
                className="bg-red-600 hover:bg-red-700 text-white text-lg font-bold py-3 px-12 rounded-full shadow-lg transition-transform transform hover:scale-105 active:scale-95 flex items-center"
              >
                <span>Clean Up!</span>
                <span className="ml-2">✨</span>
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="bg-stone-800 hover:bg-black text-white text-lg font-bold py-3 px-12 rounded-full shadow-lg transition-transform transform hover:scale-105 active:scale-95"
              >
                {gameState.currentQuestionIndex === gameState.totalQuestions - 1 ? "Finish & Evaluate" : "Next Task →"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
