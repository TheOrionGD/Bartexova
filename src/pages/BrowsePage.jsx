import React, { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import SkillBadge from '../components/SkillBadge';
import PathwaySelector from '../components/PathwaySelector';
import SkillLearnPlatforms from '../components/SkillLearnPlatforms';
import SkillLearnAIStory from '../components/SkillLearnAIStory';
import { Search, MapPin, Filter, Star, Repeat, Calendar } from 'lucide-react';

const CATEGORIES = [
  'All',
  'Tech & Coding',
  'AI & Machine Learning',
  'Design & UX',
  'Languages & Linguistics',
  'Business & Marketing',
  'Finance & Investing',
  'Music & Performing Arts',
  'Fitness & Wellness',
  'Culinary & Cooking',
  'Crafts & DIY',
  'Photography & Video',
  'Gardening & Eco-Living',
  'Tutoring & Academics',
  'Writing & Content',
  'Personal Development',
  'Trades & Home Repair',
  'Public Speaking & Debate',
  'Gaming & Esports',
  'Legal & Compliance'
];

export default function BrowsePage() {
  const { browseUsers, fetchBrowseUsers, userProfile, proposeTrade, activePathway, loading: storeLoading } = useStore();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedNeighborhood, setSelectedNeighborhood] = useState('');
  const [minRating, setMinRating] = useState(1);
  const [proposingPartner, setProposingPartner] = useState(null);
  const [selectedOffer, setSelectedOffer] = useState('');
  const [selectedWant, setSelectedWant] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [recurring, setRecurring] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (userProfile) {
      fetchBrowseUsers({
        search,
        category: selectedCategory === 'All' ? '' : selectedCategory,
        neighborhood: selectedNeighborhood,
        minRating: minRating > 1 ? minRating : ''
      });
    }
  }, [search, selectedCategory, selectedNeighborhood, minRating, fetchBrowseUsers, userProfile]);

  const handleOpenPropose = (user) => {
    setProposingPartner(user);
    if (userProfile?.skillsOffered?.length > 0) {
      setSelectedOffer(userProfile.skillsOffered[0].title);
    }
    if (user.skillsOffered?.length > 0) {
      setSelectedWant(user.skillsOffered[0].title);
    }
  };

  const handleSendProposal = async (e) => {
    e.preventDefault();
    if (!proposingPartner || !selectedOffer || !selectedWant) return;
    setLoading(true);
    try {
      await proposeTrade(
        proposingPartner._id,
        selectedOffer,
        selectedWant,
        scheduledAt || new Date(Date.now() + 86400000).toISOString(),
        recurring
      );
      setProposingPartner(null);
      alert('Trade proposal successfully sent!');
    } catch (err) {
      alert(err.message || 'Failed to propose trade');
    } finally {
      setLoading(false);
    }
  };

  const otherUsers = browseUsers.filter(u => u._id !== userProfile?._id && u.firebaseUid !== userProfile?.firebaseUid);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* 3 Pathways Navigation Selector */}
      <PathwaySelector />

      {/* Pathway 2: Online Platforms Hub */}
      {activePathway === 'platforms' && (
        <SkillLearnPlatforms />
      )}

      {/* Pathway 3: AI Storytelling Tutor */}
      {activePathway === 'aistory' && (
        <SkillLearnAIStory />
      )}

      {/* Pathway 1: Skill Trade (Peer Barter Marketplace) */}
      {activePathway === 'trade' && (
        <>
          {/* Header Banner */}
          <div className="bg-white p-5 rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] mb-6">
            <h1 className="font-headline font-extrabold text-2xl text-on-surface tracking-tight mb-1">
              Explore Local Skill Traders
            </h1>
            <p className="text-xs text-secondary font-body">
              Browse neighbor offerings. Find skills you need and propose a direct, non-monetary trade.
            </p>

            {/* Search & Multi-Filters */}
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 relative">
                  <Search className="w-4 h-4 text-secondary absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search skills, topics, or names..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-surface-container-low pl-9 pr-3 py-2 text-xs font-body border border-on-surface/30 rounded-btn focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full bg-surface-container-low px-3 py-2 text-xs font-label font-bold border border-on-surface/30 rounded-btn"
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2.5 border-t border-gray-100">
                <div>
                  <label className="block font-label text-[10px] font-bold text-secondary uppercase tracking-wider mb-1">
                    Filter by Neighborhood
                  </label>
                  <input
                    type="text"
                    placeholder=""
                    value={selectedNeighborhood}
                    onChange={(e) => setSelectedNeighborhood(e.target.value)}
                    className="w-full bg-surface-container-low px-3 py-1.5 text-xs font-body border border-on-surface/30 rounded-btn focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block font-label text-[10px] font-bold text-secondary uppercase tracking-wider mb-1">
                    Min Average Rating: {minRating > 1 ? `${minRating.toFixed(1)} ★` : 'Any'}
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="0.5"
                    value={minRating}
                    onChange={(e) => setMinRating(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Users & Skills Marketplace Grid */}
          <div className="relative min-h-[200px]">
            {storeLoading && (
              <div className="absolute inset-0 z-10 bg-white/50 dark:bg-[#050a15]/50 backdrop-blur-[2px] flex items-center justify-center rounded-container">
                <div className="flex flex-col items-center gap-2 bg-surface p-4 rounded-card border-2 border-primary shadow-[4px_4px_0px_#1b1b1b]">
                  <div className="w-6 h-6 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                  <span className="font-label text-xs font-bold text-on-surface">Finding Skills...</span>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {otherUsers.length === 0 && !storeLoading ? (
                <div className="col-span-full bg-white p-8 rounded-container border-2 border-gray-200 text-center">
                  <Filter className="w-8 h-8 text-secondary mx-auto mb-2 opacity-50" />
                  <p className="font-headline font-bold text-sm text-on-surface">No skill traders found matching filters</p>
                  <p className="text-xs text-secondary mt-1">Try clearing your search term or selecting another category.</p>
                </div>
              ) : (
                otherUsers.map(user => (
                <div key={user._id} className="card-level-1 p-5 rounded-container bg-white flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <h3 className="font-headline font-bold text-base text-on-surface">{user.name}</h3>
                        <div className="flex items-center gap-1 text-xs text-secondary font-body mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-primary" />
                          <span>{user.neighborhood}</span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-label bg-amber-100 text-amber-900 px-2 py-0.5 rounded border border-amber-300">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {user.averageRating ? user.averageRating.toFixed(1) : 'New'}
                      </span>
                    </div>

                    {user.bio && (
                      <p className="text-xs text-secondary line-clamp-2 mb-3 bg-surface-container-low p-2 rounded">
                        "{user.bio}"
                      </p>
                    )}

                    {/* Skills Offered */}
                    <div className="mb-3">
                      <span className="font-label text-[10px] uppercase font-bold text-primary block mb-1">
                        Offers:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {user.skillsOffered?.map((s, i) => (
                          <SkillBadge key={i} skill={s} type="offered" />
                        ))}
                      </div>
                    </div>

                    {/* Skills Wanted */}
                    <div className="mb-4">
                      <span className="font-label text-[10px] uppercase font-bold text-tertiary block mb-1">
                        Wants:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {user.skillsWanted?.map((s, i) => (
                          <SkillBadge key={i} skill={s} type="wanted" />
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleOpenPropose(user)}
                    className="btn-primary w-full py-2 text-xs font-label font-bold flex items-center justify-center gap-1.5"
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    Propose Skill Trade
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Proposal Dialog Modal */}
          {proposingPartner && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white w-full max-w-md rounded-container border-2 border-on-surface shadow-[4px_4px_0px_#1b1b1b] p-5 space-y-4">
                <h3 className="font-headline font-bold text-base text-on-surface mb-1">
                  Propose Trade with {proposingPartner.name}
                </h3>

                <form onSubmit={handleSendProposal} className="space-y-4">
                  <div>
                    <label className="block font-label text-xs font-bold text-primary uppercase mb-1">
                      You Offer (From Your Skills)
                    </label>
                    <select
                      value={selectedOffer}
                      onChange={(e) => setSelectedOffer(e.target.value)}
                      className="w-full bg-surface-container-low p-2.5 text-xs font-body border border-gray-300 rounded"
                    >
                      {userProfile?.skillsOffered?.map((s, i) => (
                        <option key={i} value={s.title}>{s.title} ({s.category})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-label text-xs font-bold text-tertiary uppercase mb-1">
                      You Want from {proposingPartner.name}
                    </label>
                    <select
                      value={selectedWant}
                      onChange={(e) => setSelectedWant(e.target.value)}
                      className="w-full bg-surface-container-low p-2.5 text-xs font-body border border-gray-300 rounded"
                    >
                      {proposingPartner.skillsOffered?.map((s, i) => (
                        <option key={i} value={s.title}>{s.title} ({s.category})</option>
                      ))}
                    </select>
                  </div>

                  {/* Scheduled Date */}
                  <div>
                    <label className="block font-label text-xs font-bold text-on-surface uppercase mb-1 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-primary" /> Scheduled Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      className="w-full bg-surface-container-low p-2 text-xs font-body border border-gray-300 rounded"
                    />
                  </div>

                  {/* Recurring Toggle */}
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="checkbox"
                      id="browse_modal_recurring"
                      checked={recurring}
                      onChange={(e) => setRecurring(e.target.checked)}
                      className="w-4 h-4 text-primary rounded border-gray-300"
                    />
                    <label htmlFor="browse_modal_recurring" className="font-label text-xs font-bold text-on-surface flex items-center gap-1 cursor-pointer">
                      <Repeat className="w-3.5 h-3.5 text-purple-700" /> Weekly Recurring Trade (4 Sessions)
                    </label>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setProposingPartner(null)}
                      className="btn-secondary px-4 py-2 text-xs font-label font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="btn-primary px-5 py-2 text-xs font-label font-bold"
                    >
                      {loading ? 'Sending...' : 'Send Proposal'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
