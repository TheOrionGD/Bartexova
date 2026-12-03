import React, { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { Search, ExternalLink, Bookmark, Star, Clock, Award, ShieldCheck, BookOpen, Filter, Sparkles } from 'lucide-react';
import { triggerHaptic } from '../services/nativeUX';

export default function SkillLearnPlatforms() {
  const {
    platformCourses,
    platformCategories,
    platformProviders,
    fetchPlatformCourses,
    userProfile,
    toggleBookmarkCourse,
    loading
  } = useStore();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedPlatform, setSelectedPlatform] = useState('All');
  const [isFreeOnly, setIsFreeOnly] = useState(false);
  const [activeCourseModal, setActiveCourseModal] = useState(null);
  const [aiSummary, setAiSummary] = useState('');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  useEffect(() => {
    if (activeCourseModal) {
      setIsGeneratingAI(true);
      setAiSummary('');
      const t = setTimeout(() => {
        const skillsText = Array.isArray(activeCourseModal.skillsLearned) 
          ? activeCourseModal.skillsLearned.slice(0, 3).join(', ') 
          : 'core concepts';
        
        setAiSummary(`This ${activeCourseModal.level} course from ${activeCourseModal.provider} is a top-rated choice for mastering ${activeCourseModal.category}. With a ${activeCourseModal.rating} rating from ${activeCourseModal.reviewsCount?.toLocaleString()} learners, you will spend approximately ${activeCourseModal.duration} building expertise in ${skillsText}. It is highly recommended to complete this to boost your skill-trading value on Bartexova.`);
        setIsGeneratingAI(false);
      }, 1200);
      return () => clearTimeout(t);
    }
  }, [activeCourseModal]);

  useEffect(() => {
    fetchPlatformCourses({
      search,
      category: selectedCategory,
      platform: selectedPlatform,
      isFree: isFreeOnly ? 'true' : ''
    });
  }, [search, selectedCategory, selectedPlatform, isFreeOnly, fetchPlatformCourses]);

  const savedCourses = userProfile?.savedCourses || [];

  const handleBookmark = (courseId, e) => {
    e.stopPropagation();
    triggerHaptic('medium');
    toggleBookmarkCourse(courseId);
  };

  return (
    <div className="space-y-6">
      {/* Header Info Banner */}
      <div className="bg-white dark:bg-[#2c2c2c] p-5 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b]">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-btn bg-emerald-500 text-white flex items-center justify-center font-bold border border-on-surface shadow-[2px_2px_0px_#1b1b1b]">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-headline font-extrabold text-xl text-on-surface">
              Online Platform Course Hub
            </h2>
            <p className="text-xs text-secondary font-body">
              Discover top-rated online courses from Coursera, Great Learning, HP LIFE, edX, Khan Academy & more.
            </p>
          </div>
        </div>

        {/* Search & Category / Provider Filters */}
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Keyword Search */}
            <div className="sm:col-span-2 relative">
              <Search className="w-4 h-4 text-secondary absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search Python, AI, Business, HP LIFE, Coursera..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-surface-container-low pl-9 pr-3 py-2 text-xs font-body border border-on-surface/30 rounded-btn focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Category Select */}
            <div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-surface-container-low px-3 py-2 text-xs font-label font-bold border border-on-surface/30 rounded-btn"
              >
                <option value="All">All Categories</option>
                {platformCategories.filter(c => c !== 'All').map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Platform Pills Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <span className="text-[10px] font-label font-bold text-secondary uppercase tracking-wider shrink-0 mr-1">
              Provider:
            </span>
            {(platformProviders.length > 0 ? platformProviders : ['All', 'Coursera', 'Great Learning', 'HP LIFE', 'Udemy', 'edX', 'freeCodeCamp']).map(p => (
              <button
                key={p}
                onClick={() => setSelectedPlatform(p)}
                className={`
                  px-2.5 py-1 rounded-btn text-[11px] font-label font-bold whitespace-nowrap transition-all border
                  ${selectedPlatform === p
                    ? 'bg-emerald-600 text-white border-on-surface shadow-[2px_2px_0px_#1b1b1b]'
                    : 'bg-surface text-secondary border-gray-300 hover:border-gray-500'
                  }
                `}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Free Only Toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFreeOnly}
                onChange={(e) => setIsFreeOnly(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded border-gray-300 accent-emerald-600"
              />
              <span className="font-label text-xs font-bold text-on-surface flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Free Courses / Free Audit Options Only
              </span>
            </label>

            <span className="text-[11px] font-label text-secondary">
              Showing <strong className="text-on-surface">{platformCourses.length}</strong> courses
            </span>
          </div>
        </div>
      </div>

      {/* Courses Grid */}
      <div className="relative min-h-[200px]">
        {loading && (
          <div className="absolute inset-0 z-10 bg-white/50 dark:bg-[#050a15]/50 backdrop-blur-[2px] flex items-center justify-center rounded-container">
            <div className="flex flex-col items-center gap-2 bg-surface p-4 rounded-card border-2 border-primary shadow-[4px_4px_0px_#1b1b1b]">
              <div className="w-6 h-6 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              <span className="font-label text-xs font-bold text-on-surface">Fetching Courses...</span>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {platformCourses.length === 0 && !loading ? (
            <div className="col-span-full bg-white dark:bg-[#2c2c2c] p-8 rounded-container border-2 border-gray-200 text-center">
              <Filter className="w-8 h-8 text-secondary mx-auto mb-2 opacity-50" />
              <p className="font-headline font-bold text-sm text-on-surface">No platform courses match your current filter</p>
              <p className="text-xs text-secondary mt-1">Try clearing search terms or selecting 'All' providers.</p>
            </div>
          ) : (
          platformCourses.map(course => {
            const isBookmarked = savedCourses.includes(course.id);
            return (
              <div
                key={course.id}
                className="card-level-1 p-5 rounded-container bg-white dark:bg-[#2c2c2c] flex flex-col justify-between hover:border-emerald-500 transition-colors"
              >
                <div>
                  {/* Top Bar: Provider & Bookmark */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-label font-extrabold uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
                        {course.provider}
                      </span>
                      {course.partnerUniversity && (
                        <span className="text-[10px] font-label text-secondary truncate max-w-[160px]">
                          {course.partnerUniversity}
                        </span>
                      )}
                    </div>

                    <button
                      onClick={(e) => handleBookmark(course.id, e)}
                      title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Course'}
                      className={`p-1.5 rounded-btn border transition-all ${isBookmarked ? 'bg-amber-400 text-on-surface border-on-surface shadow-[1.5px_1.5px_0px_#1b1b1b]' : 'bg-gray-100 dark:bg-gray-800 text-secondary border-gray-300'}`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-on-surface' : ''}`} />
                    </button>
                  </div>

                  {/* Course Title */}
                  <h3 className="font-headline font-bold text-base text-on-surface mb-1 line-clamp-2">
                    {course.title}
                  </h3>

                  {/* Meta stats */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-secondary mb-3">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-emerald-600" /> {course.duration}
                    </span>
                    <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400" /> {course.rating} ({course.reviewsCount?.toLocaleString()})
                    </span>
                    <span className="flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-purple-600" /> {course.level}
                    </span>
                  </div>

                  {/* Description snippet */}
                  <p className="text-xs text-secondary line-clamp-2 mb-3 bg-surface-container-low p-2 rounded">
                    "{course.description}"
                  </p>

                  {/* Skills Learned Badges */}
                  <div className="flex flex-wrap gap-1 mb-4">
                    {course.skillsLearned?.map((skill, idx) => (
                      <span key={idx} className="text-[9px] font-label font-bold bg-gray-100 dark:bg-gray-800 text-on-surface px-1.5 py-0.5 rounded border border-gray-300 dark:border-gray-700">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <button
                    onClick={() => setActiveCourseModal(course)}
                    className="btn-secondary flex-1 py-2 text-[11px] font-label font-bold flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    AI Summarized Data
                  </button>
                  <a
                    href={course.courseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary py-2 px-3 text-xs font-label font-bold flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <span>Enroll</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })
        )}
      </div>
      </div>

      {/* Course Details Modal */}
      {activeCourseModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#2c2c2c] w-full max-w-lg rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-label font-extrabold uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
                  {activeCourseModal.provider}
                </span>
                <h3 className="font-headline font-bold text-lg text-on-surface mt-1">
                  {activeCourseModal.title}
                </h3>
              </div>
              <button
                onClick={() => setActiveCourseModal(null)}
                className="text-secondary hover:text-on-surface font-bold text-sm px-2 py-1 border border-gray-300 rounded"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs font-body">
              <div className="p-3 bg-surface-container-low rounded space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-label font-bold text-secondary">Partner Institution:</span>
                  <span className="font-bold text-on-surface">{activeCourseModal.partnerUniversity || activeCourseModal.provider}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-label font-bold text-secondary">Pricing / Option:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{activeCourseModal.price}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-label font-bold text-secondary">Certificate Available:</span>
                  <span className="font-bold text-on-surface">{activeCourseModal.certificateAvailable ? 'Yes (Verified)' : 'No'}</span>
                </div>
              </div>

              {/* ✨ Bartexova AI Summary */}
              <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 p-3 rounded-lg relative overflow-hidden">
                <h4 className="font-label text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" /> AI Course Insights
                </h4>
                {isGeneratingAI ? (
                  <div className="flex flex-col space-y-2 animate-pulse">
                    <div className="h-2 bg-emerald-200 dark:bg-emerald-800/50 rounded w-full"></div>
                    <div className="h-2 bg-emerald-200 dark:bg-emerald-800/50 rounded w-5/6"></div>
                    <div className="h-2 bg-emerald-200 dark:bg-emerald-800/50 rounded w-4/6"></div>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-500 font-mono mt-1">Analyzing course syllabus...</span>
                  </div>
                ) : (
                  <p className="text-emerald-900 dark:text-emerald-100 leading-relaxed font-medium">
                    {aiSummary}
                  </p>
                )}
              </div>

              <div>
                <h4 className="font-label text-xs font-bold text-primary uppercase mb-1">Course Overview:</h4>
                <p className="text-secondary leading-relaxed">{activeCourseModal.description}</p>
              </div>

              <div>
                <h4 className="font-label text-xs font-bold text-primary uppercase mb-1.5">Skills You Will Master:</h4>
                <div className="flex flex-wrap gap-1.5">
                  {Array.isArray(activeCourseModal.skillsLearned) && activeCourseModal.skillsLearned.map((skill, i) => (
                    <span key={i} className="bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 border border-emerald-300 px-2 py-1 rounded text-xs font-bold">
                      ✓ {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-label text-xs font-bold text-primary uppercase mb-1.5">Course Syllabus (Modules):</h4>
                <div className="space-y-1.5 pl-2 border-l-2 border-emerald-500">
                  {Array.isArray(activeCourseModal.syllabus) ? (
                    activeCourseModal.syllabus.map((mod, i) => (
                      <div key={i} className="text-[11px] text-on-surface">
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">Week {i + 1}:</span> {mod}
                      </div>
                    ))
                  ) : (
                    <>
                      <div className="text-[11px] text-on-surface"><span className="font-bold text-emerald-600 dark:text-emerald-400">Module 1:</span> Introduction & Fundamentals</div>
                      <div className="text-[11px] text-on-surface"><span className="font-bold text-emerald-600 dark:text-emerald-400">Module 2:</span> Core Concepts & Theory</div>
                      <div className="text-[11px] text-on-surface"><span className="font-bold text-emerald-600 dark:text-emerald-400">Module 3:</span> Practical Application & Labs</div>
                      <div className="text-[11px] text-on-surface"><span className="font-bold text-emerald-600 dark:text-emerald-400">Module 4:</span> Final Project & Assessment</div>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-200 dark:border-gray-800">
              <button
                type="button"
                onClick={() => setActiveCourseModal(null)}
                className="btn-secondary px-4 py-2 text-xs font-label font-bold"
              >
                Close
              </button>
              <a
                href={activeCourseModal.courseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary px-5 py-2 text-xs font-label font-bold flex items-center gap-1.5 bg-emerald-600 text-white"
              >
                <span>Go to Provider Site</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
