import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { api } from '../services/api';
import { Calendar as CalendarIcon, Clock, CheckCircle, AlertTriangle, XCircle, Repeat, Download, MapPin, Sparkles, ExternalLink } from 'lucide-react';

export default function CalendarView() {
  const { sessions, updateSessionStatus, userProfile } = useStore();
  const [updatingId, setUpdatingId] = useState(null);
  const [activeSafeZoneSession, setActiveSafeZoneSession] = useState(null);
  const [safeZones, setSafeZones] = useState([]);
  const [loadingZones, setLoadingZones] = useState(false);

  const [activeAiAgenda, setActiveAiAgenda] = useState(null);
  const [loadingAgenda, setLoadingAgenda] = useState(false);

  const handleStatus = async (sessionId, status) => {
    setUpdatingId(sessionId);
    try {
      await updateSessionStatus(sessionId, status);
    } catch (err) {
      alert(err.message || 'Failed to update session status');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleFetchSafeZones = async (session) => {
    setActiveSafeZoneSession(session);
    setLoadingZones(true);
    try {
      const res = await api.getSafeZones(userProfile?.neighborhood);
      setSafeZones(res.zones || []);
    } catch (err) {
      alert(`Could not fetch safe zones: ${err.message}`);
    } finally {
      setLoadingZones(false);
    }
  };

  const handleGenerateAiAgenda = async (session) => {
    setLoadingAgenda(true);
    try {
      const skillA = session.trade?.offeredByA || 'Skill A';
      const skillB = session.trade?.offeredByB || 'Skill B';
      const res = await api.getAiAgenda(skillA, skillB);
      setActiveAiAgenda(res.agenda);
    } catch (err) {
      alert(`AI Agenda trigger notice: ${err.message}`);
    } finally {
      setLoadingAgenda(false);
    }
  };

  const getGoogleCalendarUrl = (session) => {
    const title = encodeURIComponent(`Bartexova Trade: ${session.trade?.offeredByA || 'Skill Exchange'}`);
    const details = encodeURIComponent(`Skill trade session scheduled on Bartexova platform.`);
    const location = encodeURIComponent(`${userProfile?.neighborhood || 'Local Public Area'}`);
    const dt = new Date(session.sessionDate || Date.now());
    const isoStr = dt.toISOString().replace(/-|:|\.\d+/g, '');
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}&dates=${isoStr}/${isoStr}`;
  };

  const sortedSessions = [...sessions].sort((a, b) => new Date(a.sessionDate) - new Date(b.sessionDate));

  const getStatusBadge = (status) => {
    switch (status) {
      case 'scheduled':
        return (
          <span className="bg-blue-100 text-blue-900 border border-blue-300 font-label text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
            <Clock className="w-3 h-3" /> SCHEDULED
          </span>
        );
      case 'completed':
        return (
          <span className="bg-green-100 text-green-900 border border-green-300 font-label text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
            <CheckCircle className="w-3 h-3 text-green-700" /> COMPLETED (+1.0 Credit)
          </span>
        );
      case 'no_show_a':
      case 'no_show_b':
        return (
          <span className="bg-red-100 text-red-900 border border-red-300 font-label text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-red-600" /> NO-SHOW
          </span>
        );
      case 'cancelled':
        return (
          <span className="bg-gray-100 text-gray-700 border border-gray-300 font-label text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
            <XCircle className="w-3 h-3" /> CANCELLED
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      {/* Calendar View Header */}
      <div className="bg-white p-4 rounded-container border-2 border-on-surface flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-primary" />
          <div>
            <h3 className="font-headline font-bold text-base text-on-surface">Scheduled Trade Calendar & Sessions</h3>
            <p className="text-xs text-secondary font-body">
              Export to Google / iCal, discover verified Safe Meetup Zones, and get AI session agendas.
            </p>
          </div>
        </div>
        <span className="bg-surface-container-low font-label font-bold text-xs px-3 py-1 rounded border border-gray-300">
          {sortedSessions.length} Total Sessions
        </span>
      </div>

      {/* AI Agenda Modal if active */}
      {activeAiAgenda && (
        <div className="bg-purple-50 border-2 border-purple-400 p-4 rounded-card space-y-2 relative">
          <button onClick={() => setActiveAiAgenda(null)} className="absolute top-2 right-2 text-purple-700 font-bold text-xs">✕ Close</button>
          <div className="flex items-center gap-2 text-purple-900 font-headline font-bold text-sm">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span>AI Suggested Session Agenda ({activeAiAgenda.suggestedDuration})</span>
          </div>
          <div className="text-xs text-purple-950 space-y-1 font-body">
            <p><strong>Part 1:</strong> {activeAiAgenda.part1}</p>
            <p><strong>Part 2:</strong> {activeAiAgenda.part2}</p>
          </div>
          <div className="pt-1">
            <span className="font-label text-[10px] uppercase font-bold text-purple-900">Preparation Tips:</span>
            <ul className="list-disc pl-4 text-[11px] text-purple-900">
              {activeAiAgenda.preparationTips.map((tip, idx) => <li key={idx}>{tip}</li>)}
            </ul>
          </div>
        </div>
      )}

      {/* Safe Meetup Zones Modal if active */}
      {activeSafeZoneSession && (
        <div className="bg-blue-50 border-2 border-blue-400 p-4 rounded-card space-y-2 relative">
          <button onClick={() => setActiveSafeZoneSession(null)} className="absolute top-2 right-2 text-blue-700 font-bold text-xs">✕ Close</button>
          <div className="flex items-center gap-2 text-blue-900 font-headline font-bold text-sm">
            <MapPin className="w-4 h-4 text-blue-600" />
            <span>Verified Safe Meetup Zones near {userProfile?.neighborhood}</span>
          </div>
          {loadingZones ? (
            <p className="text-xs text-secondary italic">Loading safe locations...</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
              {safeZones.map((zone, idx) => (
                <div key={idx} className="bg-white p-2.5 rounded border border-blue-200 shadow-sm">
                  <span className="font-bold text-on-surface block">{zone.name}</span>
                  <span className="text-[11px] text-secondary block">{zone.address} • {zone.type}</span>
                  <span className="text-[10px] text-blue-700 font-bold block">Open: {zone.hours}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Agenda Session List */}
      {sortedSessions.length === 0 ? (
        <div className="bg-white p-8 rounded-container border-2 border-gray-200 text-center">
          <CalendarIcon className="w-8 h-8 text-outline mx-auto mb-2 opacity-50" />
          <p className="font-headline font-bold text-sm text-on-surface">No Scheduled Sessions Found</p>
          <p className="text-xs text-secondary mt-1">Propose a trade with a scheduled date/time to populate your calendar!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedSessions.map((session) => {
            const isUserA = session.trade?.userA === userProfile?._id;
            const partnerName = isUserA ? session.trade?.userBDetails?.name : session.trade?.userADetails?.name;
            const dateStr = new Date(session.sessionDate).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            });

            const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api';

            return (
              <div key={session._id} className="bg-white p-4 rounded-card border border-on-surface shadow-[2px_2px_0px_#1b1b1b] flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-start gap-3">
                  <div className="bg-surface-container-low p-2.5 rounded-btn border border-gray-300 text-center min-w-[70px]">
                    <span className="block font-label text-[10px] uppercase font-bold text-primary">Session</span>
                    <span className="font-headline font-extrabold text-xs text-on-surface">
                      {new Date(session.sessionDate).getDate()} {new Date(session.sessionDate).toLocaleString('default', { month: 'short' })}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-headline font-bold text-sm text-on-surface">Trade with {partnerName || 'Partner'}</h4>
                      {getStatusBadge(session.status)}
                    </div>
                    <p className="text-xs font-body text-secondary mt-0.5 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-primary" /> {dateStr}
                    </p>
                    {session.trade?.offeredByA && (
                      <p className="text-xs font-label text-tertiary mt-1 flex items-center gap-1">
                        <Repeat className="w-3 h-3" /> {session.trade.offeredByA} ↔ {session.trade.offeredByB}
                      </p>
                    )}
                  </div>
                </div>

                {/* Session Actions: Calendar & Meetup Tools */}
                <div className="flex items-center flex-wrap gap-2">
                  <a
                    href={getGoogleCalendarUrl(session)}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-blue-50 text-blue-800 border border-blue-300 px-2.5 py-1 text-[11px] font-label font-bold rounded-btn flex items-center gap-1 hover:bg-blue-100"
                  >
                    <ExternalLink className="w-3 h-3" /> Google Cal
                  </a>

                  <a
                    href={`${apiBase}/sessions/${session._id}/calendar-ics`}
                    download
                    className="bg-gray-100 text-gray-800 border border-gray-300 px-2.5 py-1 text-[11px] font-label font-bold rounded-btn flex items-center gap-1 hover:bg-gray-200"
                  >
                    <Download className="w-3 h-3" /> .ICS File
                  </a>

                  <button
                    onClick={() => handleFetchSafeZones(session)}
                    className="bg-emerald-50 text-emerald-800 border border-emerald-300 px-2.5 py-1 text-[11px] font-label font-bold rounded-btn flex items-center gap-1 hover:bg-emerald-100"
                  >
                    <MapPin className="w-3 h-3 text-emerald-700" /> Safe Spot
                  </button>

                  <button
                    onClick={() => handleGenerateAiAgenda(session)}
                    disabled={loadingAgenda}
                    className="bg-purple-50 text-purple-800 border border-purple-300 px-2.5 py-1 text-[11px] font-label font-bold rounded-btn flex items-center gap-1 hover:bg-purple-100"
                  >
                    <Sparkles className="w-3 h-3 text-purple-600" /> AI Agenda
                  </button>

                  {session.status === 'scheduled' && (
                    <div className="flex items-center gap-1 pl-1">
                      <button
                        onClick={() => handleStatus(session._id, 'completed')}
                        disabled={updatingId === session._id}
                        className="btn-primary bg-green-700 hover:bg-green-800 px-3 py-1.5 text-xs font-label font-bold flex items-center gap-1"
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Complete
                      </button>
                      <button
                        onClick={() => handleStatus(session._id, isUserA ? 'no_show_b' : 'no_show_a')}
                        disabled={updatingId === session._id}
                        className="px-2.5 py-1.5 text-xs font-label font-bold text-red-700 bg-red-50 hover:bg-red-100 rounded-btn border border-red-300 flex items-center gap-1"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" /> No-Show
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
