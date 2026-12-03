import React, { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { BookOpenCheck, Sparkles, Award, Zap, CheckCircle2, XCircle, ArrowRight, RotateCcw, Lightbulb, Play } from 'lucide-react';
import { triggerHaptic } from '../services/nativeUX';

export default function SkillLearnAIStory() {
  const {
    storyModules,
    storyProgress,
    fetchStoryModules,
    interactStory
  } = useStore();

  const [selectedModuleId, setSelectedModuleId] = useState(null);
  const [customTopic, setCustomTopic] = useState('');
  const [activeAdventure, setActiveAdventure] = useState(null);
  const [currentChapterNum, setCurrentChapterNum] = useState(1);
  const [selectedChoiceId, setSelectedChoiceId] = useState(null);
  const [selectedQuizOpt, setSelectedQuizOpt] = useState(null);
  const [choiceResult, setChoiceResult] = useState(null);
  const [quizResult, setQuizResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStoryModules();
  }, [fetchStoryModules]);

  const handleStartAdventure = async (modId, topic = '') => {
    triggerHaptic('heavy');
    setLoading(true);
    try {
      const res = await interactStory({
        moduleId: modId,
        customTopic: topic,
        chapterNumber: 1
      });
      setActiveAdventure(res);
      setSelectedModuleId(modId || 'custom');
      setCurrentChapterNum(1);
      setSelectedChoiceId(null);
      setSelectedQuizOpt(null);
      setChoiceResult(null);
      setQuizResult(null);
    } catch (err) {
      alert(err.message || 'Failed to launch AI Story adventure');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectChoice = async (choice) => {
    if (choiceResult) return; // Choice already evaluated
    triggerHaptic('medium');
    setSelectedChoiceId(choice.id);
    setLoading(true);
    try {
      const res = await interactStory({
        moduleId: activeAdventure?.module?.id,
        chapterNumber: currentChapterNum,
        choiceId: choice.id
      });
      setChoiceResult(res.choiceFeedback);
    } catch (err) {
      alert(err.message || 'Failed to submit decision choice');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitQuiz = async (optIdx) => {
    if (quizResult !== null) return;
    triggerHaptic('medium');
    setSelectedQuizOpt(optIdx);
    setLoading(true);
    try {
      const res = await interactStory({
        moduleId: activeAdventure?.module?.id,
        chapterNumber: currentChapterNum,
        quizAnswerIndex: optIdx
      });
      setQuizResult(res.quizFeedback);
    } catch (err) {
      alert(err.message || 'Failed to submit quiz answer');
    } finally {
      setLoading(false);
    }
  };

  const handleNextChapter = async () => {
    triggerHaptic('medium');
    const nextNum = currentChapterNum + 1;
    setLoading(true);
    try {
      const res = await interactStory({
        moduleId: activeAdventure?.module?.id,
        chapterNumber: nextNum
      });
      setActiveAdventure(res);
      setCurrentChapterNum(nextNum);
      setSelectedChoiceId(null);
      setSelectedQuizOpt(null);
      setChoiceResult(null);
      setQuizResult(null);
    } catch (err) {
      alert(err.message || 'Failed to load next chapter');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setActiveAdventure(null);
    setSelectedModuleId(null);
    setCustomTopic('');
    setSelectedChoiceId(null);
    setSelectedQuizOpt(null);
    setChoiceResult(null);
    setQuizResult(null);
  };

  return (
    <div className="space-y-6">
      {/* Top XP & Badges Stats Header */}
      <div className="bg-gradient-to-r from-purple-900 to-indigo-900 text-white p-5 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-btn bg-amber-400 text-on-surface flex items-center justify-center font-extrabold border-2 border-on-surface shadow-[2px_2px_0px_#1b1b1b]">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-headline font-extrabold text-xl tracking-tight text-white flex items-center gap-2">
              AI Storytelling Tutor
              <Sparkles className="w-4 h-4 text-amber-400 animate-bounce" />
            </h2>
            <p className="text-xs text-purple-200 font-body">
              Master complex skills through immersive interactive stories, branching decision quests & quizzes.
            </p>
          </div>
        </div>

        {/* User Progress Stats */}
        <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md p-2.5 rounded-btn border border-white/20">
          <div className="flex items-center gap-1.5 px-2">
            <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
            <div>
              <span className="block text-[9px] font-label text-purple-200 uppercase">Story XP</span>
              <span className="font-headline font-bold text-sm text-white">{storyProgress.xp || 0} XP</span>
            </div>
          </div>
          <div className="h-6 w-px bg-white/20" />
          <div className="flex items-center gap-1.5 px-2">
            <Award className="w-4 h-4 text-emerald-400" />
            <div>
              <span className="block text-[9px] font-label text-purple-200 uppercase">Badges</span>
              <span className="font-headline font-bold text-sm text-white">{storyProgress.badgesEarned?.length || 0} Badges</span>
            </div>
          </div>
        </div>
      </div>

      {/* VIEW 1: SELECT ADVENTURE OR CUSTOM TOPIC */}
      {!activeAdventure ? (
        <div className="space-y-6">
          {/* Custom Topic Generator Card */}
          <div className="bg-white dark:bg-[#2c2c2c] p-5 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b]">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <h3 className="font-headline font-bold text-base text-on-surface">
                Generate Custom AI Story Quest
              </h3>
            </div>
            <div className="mb-4">
              <p className="text-xs text-secondary font-body mb-2">
                Type any skill topic or click an example below to launch an instant AI-guided storytelling adventure:
              </p>
              <div className="flex flex-wrap gap-2">
                {['Generative AI', 'Python Automation', 'Digital Marketing', 'Cybersecurity', 'Financial Literacy', 'Public Speaking', 'Data Science', 'Video Editing'].map(skill => (
                  <button
                    key={skill}
                    onClick={() => setCustomTopic(skill)}
                    className="px-2.5 py-1 text-[10px] font-label font-bold rounded-full bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 transition-colors"
                  >
                    {skill}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter any skill title to learn..."
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                className="flex-1 bg-surface-container-low px-3 py-2 text-xs font-body border border-on-surface/30 rounded-btn focus:outline-none focus:border-purple-600"
              />
              <button
                onClick={() => customTopic.trim() && handleStartAdventure(null, customTopic.trim())}
                disabled={!customTopic.trim() || loading}
                className="btn-primary px-4 py-2 text-xs font-label font-bold flex items-center gap-1.5 bg-purple-700 hover:bg-purple-800 text-white"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Launch Story</span>
              </button>
            </div>
          </div>

          {/* Preset Story Modules Grid */}
          <div>
            <h3 className="font-headline font-bold text-base text-on-surface mb-3 flex items-center gap-2">
              <span>Featured Story Quests</span>
              <span className="text-xs text-secondary font-body font-normal">(Pick a skill narrative)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {storyModules.map((mod) => {
                const isCompleted = storyProgress.completedModuleIds?.includes(mod.id);
                return (
                  <div
                    key={mod.id}
                    className="card-level-1 p-5 rounded-container bg-white dark:bg-[#2c2c2c] flex flex-col justify-between hover:border-purple-600 transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-label font-extrabold uppercase bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-300">
                          {mod.category}
                        </span>
                        {isCompleted && (
                          <span className="flex items-center gap-1 text-[10px] font-label font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded border border-emerald-300">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Completed
                          </span>
                        )}
                      </div>

                      <h4 className="font-headline font-bold text-base text-on-surface mb-1">
                        {mod.title}
                      </h4>

                      <p className="text-xs text-secondary line-clamp-2 mb-3 bg-surface-container-low p-2 rounded">
                        "{mod.description || mod.synopsis}"
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-secondary mb-4">
                        <span className="flex items-center gap-1 text-purple-600 font-bold">
                          <Zap className="w-3.5 h-3.5 fill-purple-600" /> +{mod.xpReward} XP
                        </span>
                        <span>📖 {mod.totalChapters || 4} chapters</span>
                        <span>🏆 {mod.badgeOnComplete}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleStartAdventure(mod.id)}
                      disabled={loading}
                      className="btn-primary w-full py-2 text-xs font-label font-bold flex items-center justify-center gap-1.5 bg-purple-700 hover:bg-purple-800 text-white"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>{isCompleted ? 'Replay Quest' : 'Start Story Quest'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* VIEW 2: ACTIVE STORY CHAPTER VIEWER & INTERACTION STUDIO */
        <div className="space-y-6">
          {/* Chapter Navigation Bar */}
          <div className="bg-white dark:bg-[#2c2c2c] p-4 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] flex items-center justify-between">
            <div>
              <span className="text-[10px] font-label font-bold text-purple-600 uppercase tracking-widest block">
                {activeAdventure.module?.title}
              </span>
              <h3 className="font-headline font-bold text-base text-on-surface">
                Chapter {currentChapterNum} of {activeAdventure.module?.totalChapters || 4}: {activeAdventure.chapter?.title}
              </h3>
            </div>

            <button
              onClick={handleReset}
              className="btn-secondary px-3 py-1.5 text-xs font-label font-bold flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Quests</span>
            </button>
          </div>

          {/* Narrative Story Card */}
          <div className="bg-white dark:bg-[#2c2c2c] p-6 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b]">
            <div className="prose dark:prose-invert max-w-none text-sm font-body leading-relaxed text-on-surface mb-6 bg-purple-50/50 dark:bg-purple-950/20 p-4 rounded-btn border-l-4 border-purple-600">
              {activeAdventure.chapter?.narrative}
            </div>

            {/* Concept Breakdown Card */}
            {activeAdventure.chapter?.conceptCard && (
              <div className="mb-6 bg-amber-50 dark:bg-amber-950/40 p-4 rounded-btn border-2 border-amber-300 shadow-sm">
                <div className="flex items-center gap-2 mb-1.5">
                  <Lightbulb className="w-4 h-4 text-amber-600 fill-amber-400" />
                  <h4 className="font-headline font-bold text-xs uppercase tracking-wider text-amber-900 dark:text-amber-200">
                    Skill Concept Takeaway: {activeAdventure.chapter.conceptCard.headline}
                  </h4>
                </div>
                <p className="text-xs text-amber-950 dark:text-amber-100 font-body leading-normal">
                  {activeAdventure.chapter.conceptCard.explanation}
                </p>
              </div>
            )}

            {/* Interactive Decision Point */}
            <div className="space-y-3 mb-6">
              <h4 className="font-headline font-bold text-xs uppercase tracking-wider text-primary">
                Make Your Story Decision Choice:
              </h4>

              <div className="space-y-2">
                {activeAdventure.chapter?.choices?.map((choice) => {
                  const isSelected = selectedChoiceId === choice.id;
                  return (
                    <button
                      key={choice.id}
                      onClick={() => handleSelectChoice(choice)}
                      disabled={loading || choiceResult !== null}
                      className={`
                        w-full p-3 text-left text-xs font-body rounded-btn border-2 transition-all flex items-start justify-between gap-3
                        ${isSelected
                          ? choiceResult?.isCorrect
                            ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-500 text-emerald-900 dark:text-emerald-100 font-bold'
                            : 'bg-rose-50 dark:bg-rose-950 border-rose-500 text-rose-900 dark:text-rose-100 font-bold'
                          : 'bg-surface hover:border-purple-600 text-on-surface border-gray-200 dark:border-gray-700'
                        }
                      `}
                    >
                      <span>{choice.text}</span>
                      {isSelected && choiceResult && (
                        choiceResult.isCorrect ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Choice Feedback Alert */}
              {choiceResult && (
                <div className={`p-3 rounded-btn border text-xs font-body leading-normal ${choiceResult.isCorrect ? 'bg-emerald-100 text-emerald-900 border-emerald-300' : 'bg-rose-100 text-rose-900 border-rose-300'}`}>
                  <strong>{choiceResult.isCorrect ? '✓ Excellent Decision! (+50 XP)' : '✕ Not Quite:'}</strong> {choiceResult.feedback}
                </div>
              )}
            </div>

            {/* Interactive Chapter Quiz */}
            {activeAdventure.chapter?.quiz && (
              <div className="p-4 bg-surface-container-low rounded-btn border-2 border-gray-200 dark:border-gray-700 space-y-3 mb-6">
                <h4 className="font-headline font-bold text-xs uppercase tracking-wider text-purple-700 dark:text-purple-300">
                  Chapter Practical Quiz:
                </h4>

                <p className="text-xs font-bold text-on-surface">
                  {activeAdventure.chapter.quiz.question}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeAdventure.chapter.quiz.options?.map((opt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSubmitQuiz(idx)}
                      disabled={loading || quizResult !== null}
                      className={`
                        p-2.5 text-xs font-body text-left rounded border-2 transition-all
                        ${selectedQuizOpt === idx
                          ? quizResult?.isCorrect
                            ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-500 text-emerald-900 font-bold'
                            : 'bg-rose-50 dark:bg-rose-950 border-rose-500 text-rose-900 font-bold'
                          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-on-surface hover:border-purple-500'
                        }
                      `}
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                {quizResult && (
                  <div className={`p-2.5 rounded border text-xs font-body ${quizResult.isCorrect ? 'bg-emerald-100 text-emerald-900 border-emerald-300' : 'bg-amber-100 text-amber-900 border-amber-300'}`}>
                    <strong>{quizResult.isCorrect ? 'Correct! (+100 XP)' : 'Explanation:'}</strong> {quizResult.explanation}
                  </div>
                )}
              </div>
            )}

            {/* Next Chapter / Completion Action */}
            <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
              {currentChapterNum < (activeAdventure.module?.totalChapters || 4) ? (
                <button
                  onClick={handleNextChapter}
                  disabled={loading}
                  className="btn-primary px-5 py-2.5 text-xs font-label font-bold flex items-center gap-1.5 bg-purple-700 hover:bg-purple-800 text-white"
                >
                  <span>Next Chapter</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  onClick={handleReset}
                  className="btn-primary px-6 py-2.5 text-xs font-label font-bold flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-[3px_3px_0px_#1b1b1b]"
                >
                  <Award className="w-4 h-4" />
                  <span>Complete Adventure & Claim Rewards!</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
