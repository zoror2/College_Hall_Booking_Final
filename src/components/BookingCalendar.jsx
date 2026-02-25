import React, { useState, useEffect } from 'react';

/**
 * BookingCalendar
 * Improvements:
 * - Shows ALL bookings for a date (stacked, scrollable if many)
 * - Sorts by startTime
 * - Color codes by status (approved / pending / rejected)
 * - Shows hall + time for clarity
 * - If more than maxVisible, shows a "+N more" expander
 */
export default function BookingCalendar({ bookings }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarDays, setCalendarDays] = useState([]);
  const [expandedDates, setExpandedDates] = useState({});

  useEffect(() => {
    generateCalendarDays();
  }, [currentDate, bookings]);

  const generateCalendarDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];

    for (let i = 0; i < firstDay.getDay(); i++) {
      days.push({ date: null, bookings: [] });
    }

    // Helper for local YYYY-MM-DD (avoids UTC shift issues)
    const formatLocal = (d) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const da = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${da}`;
    };

    for (let date = 1; date <= lastDay.getDate(); date++) {
      const dayDate = new Date(year, month, date);
      const dayString = formatLocal(dayDate);
      const dayBookings = bookings
        .filter(b => b.date === dayString)
        .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
      days.push({ date, dayString, bookings: dayBookings });
    }

    setCalendarDays(days);
  };

  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));

  const toggleExpand = (dayString) => {
    setExpandedDates(prev => ({ ...prev, [dayString]: !prev[dayString] }));
  };

  const statusClasses = (status) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800 border-green-300';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'rejected': return 'bg-red-100 text-red-800 border-red-300 line-through opacity-70';
      default: return 'bg-primary/10 text-primary border-primary/30';
    }
  };

  const MAX_VISIBLE = 3; // bookings shown before collapsing

  return (
    <div className="bg-card border border-border rounded-lg p-4 mt-8">
      <div className="flex justify-between items-center mb-4">
        <button onClick={prevMonth} className="p-2 hover:bg-secondary rounded-md" aria-label="Previous Month">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h3 className="text-lg font-semibold">
          {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </h3>
        <button onClick={nextMonth} className="p-2 hover:bg-secondary rounded-md" aria-label="Next Month">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-center text-sm font-medium py-2">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map((day, index) => {
          if (!day.date) {
            return (
              <div key={index} className="min-h-[90px] p-1 border border-border rounded-md bg-background/40" />
            );
          }

            const isExpanded = expandedDates[day.dayString];
            const visibleBookings = isExpanded ? day.bookings : day.bookings.slice(0, MAX_VISIBLE);
            const hiddenCount = day.bookings.length - visibleBookings.length;

            return (
              <div
                key={index}
                className={`min-h-[110px] flex flex-col p-1 border border-border rounded-md bg-background relative ${day.bookings.length ? 'ring-1 ring-primary/30' : ''}`}
              >
                <div className="text-xs font-semibold mb-1 flex justify-between items-center">
                  <span>{day.date}</span>
                  {day.bookings.length > MAX_VISIBLE && (
                    <button
                      type="button"
                      onClick={() => toggleExpand(day.dayString)}
                      className="text-[10px] px-1 py-0.5 rounded bg-secondary text-secondary-foreground hover:bg-secondary/80"
                    >
                      {isExpanded ? 'Less' : `+${hiddenCount}`}
                    </button>
                  )}
                </div>
                <div className="flex-1 space-y-1 overflow-hidden">
                  {visibleBookings.length === 0 && (
                    <div className="text-[10px] text-foreground/40 italic">No bookings</div>
                  )}
                  {visibleBookings.map(b => (
                    <div
                      key={b.id}
                      className={`group border text-[10px] px-1 py-0.5 rounded leading-tight cursor-default ${statusClasses(b.status)}`}
                      title={`${b.hallName}\n${b.startTime || ''} - ${b.endTime || ''}\n${b.requesterName}${b.status === 'rejected' && b.rejectionReason ? '\nReason: ' + b.rejectionReason : ''}`}
                    >
                      <div className="font-medium truncate">{b.hallName}</div>
                      <div className="text-[9px] flex justify-between gap-1 opacity-90">
                        <span>{b.startTime}-{b.endTime}</span>
                        <span className="capitalize">{b.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-[11px]">
        <div className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-100 border border-green-300"></span> Approved</div>
        <div className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-100 border border-yellow-300"></span> Pending</div>
        <div className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-100 border border-red-300"></span> Rejected</div>
      </div>
    </div>
  );
}
