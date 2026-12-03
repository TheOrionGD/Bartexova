import React, { useState, useRef, useEffect } from 'react';
import BrowsePage from '../pages/BrowsePage';
import MatchesPage from '../pages/MatchesPage';
import TradesPage from '../pages/TradesPage';
import ProfilePage from '../pages/ProfilePage';

const TAB_ORDER = ['browse', 'matches', 'trades', 'profile'];

const PAGE_MAP = {
  browse: BrowsePage,
  matches: MatchesPage,
  trades: TradesPage,
  profile: ProfilePage
};

export default function PageTransition({ activeTab }) {
  // Which page is visually showing & animating
  const [displayTab, setDisplayTab] = useState(activeTab);
  const [direction, setDirection] = useState('right'); // 'right' | 'left'
  const [animating, setAnimating] = useState(false);
  const prevTabRef = useRef(activeTab);
  const animTimer = useRef(null);

  useEffect(() => {
    if (activeTab === prevTabRef.current) return;

    const prevIdx = TAB_ORDER.indexOf(prevTabRef.current);
    const nextIdx = TAB_ORDER.indexOf(activeTab);
    const dir = nextIdx > prevIdx ? 'right' : 'left';

    prevTabRef.current = activeTab;
    setDirection(dir);
    setAnimating(true);

    // Small delay so CSS class is applied fresh on new displayTab render
    clearTimeout(animTimer.current);
    animTimer.current = setTimeout(() => {
      setDisplayTab(activeTab);
    }, 20);

    // Clear animating flag after animation completes
    animTimer.current = setTimeout(() => {
      setAnimating(false);
    }, 380);

    return () => clearTimeout(animTimer.current);
  }, [activeTab]);

  const PageComponent = PAGE_MAP[displayTab];

  return (
    <div
      key={displayTab}
      className={`page-card w-full max-w-full flex-1 ${animating ? (direction === 'right' ? 'page-enter-right' : 'page-enter-left') : ''}`}
    >
      <PageComponent />
    </div>
  );
}
