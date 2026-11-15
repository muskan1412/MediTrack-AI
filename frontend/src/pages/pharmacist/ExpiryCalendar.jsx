import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertTriangle,
  Pill,
  Trash2,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import { Link } from 'react-router-dom';

export default function ExpiryCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarData, setCalendarData] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedDayEvents, setSelectedDayEvents] = useState(null);
  const [selectedDayString, setSelectedDayString] = useState('');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1; // 1-12

  useEffect(() => {
    fetchCalendarData();
  }, [year, month]);

  const fetchCalendarData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/expiry/calendar', {
        params: { year, month },
      });
      if (res.data.success) {
        setCalendarData(res.data.calendarEvents || {});
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 2, 1));
    setSelectedDayEvents(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month, 1));
    setSelectedDayEvents(null);
  };

  // Build calendar days for the current month
  const firstDayIndex = new Date(year, month - 1, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month, 0).getDate();

  const daysArray = [];
  // Empty leading days
  for (let i = 0; i < firstDayIndex; i++) {
    daysArray.push(null);
  }
  // Month days
  for (let d = 1; d <= daysInMonth; d++) {
    daysArray.push(d);
  }

  const handleDayClick = (day) => {
    if (!day) return;
    const dayStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const events = calendarData[dayStr] || [];
    setSelectedDayString(dayStr);
    setSelectedDayEvents(events);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950">Visual Expiry Calendar</h1>
          <p className="text-xs text-slate-500">Day-by-day expiration forecast mapping upcoming dispensary deadlines</p>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center gap-3 bg-white px-3 py-1.5 rounded-xl border border-slate-200/90 shadow-sm">
          <button
            onClick={handlePrevMonth}
            className="p-1 rounded-lg hover:bg-slate-100 text-slate-600"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-bold text-sm text-slate-800 min-w-36 text-center">
            {monthNames[month - 1]} {year}
          </span>
          <button
            onClick={handleNextMonth}
            className="p-1 rounded-lg hover:bg-slate-100 text-slate-600"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Grid & Drawer Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="grid grid-cols-7 gap-1 text-center font-bold text-[11px] text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {daysArray.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="h-24 rounded-xl bg-slate-50/50" />;
              }

              const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayBatches = calendarData[dateStr] || [];
              const hasEvents = dayBatches.length > 0;
              const isSelected = selectedDayString === dateStr;

              const isToday =
                new Date().getFullYear() === year &&
                new Date().getMonth() + 1 === month &&
                new Date().getDate() === day;

              return (
                <div
                  key={`day-${day}`}
                  onClick={() => handleDayClick(day)}
                  className={`h-24 p-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'border-teal-500 bg-teal-50/30 ring-2 ring-teal-500/20'
                      : hasEvents
                      ? 'border-amber-200 bg-amber-50/20 hover:bg-amber-50/50'
                      : 'border-slate-100 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                        isToday
                          ? 'bg-navy-900 text-white'
                          : 'text-slate-700'
                      }`}
                    >
                      {day}
                    </span>
                    {hasEvents && (
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                    )}
                  </div>

                  {hasEvents && (
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded truncate">
                        {dayBatches.length} batch(es)
                      </div>
                      <div className="text-[9px] text-slate-500 truncate font-mono">
                        {dayBatches[0].batchNumber}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Side Details Drawer */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                {selectedDayString ? `Expiring on ${selectedDayString}` : 'Select a Day'}
              </h3>
              <p className="text-xs text-slate-400">Click any date block to view batch lots</p>
            </div>
            {selectedDayEvents && (
              <button
                onClick={() => setSelectedDayEvents(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {!selectedDayEvents || selectedDayEvents.length === 0 ? (
            <div className="py-20 text-center text-slate-400 text-xs space-y-2">
              <CalendarIcon className="w-8 h-8 mx-auto text-slate-300" />
              <p>No batches scheduled to expire on this date.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {selectedDayEvents.map((b) => (
                <div
                  key={b.id}
                  className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/40 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-rose-950 text-xs">{b.batchNumber}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                      {b.status}
                    </span>
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">{b.medicineName}</p>
                    <p className="text-[11px] text-slate-500">{b.genericName}</p>
                  </div>
                  <div className="flex items-center justify-between text-slate-700 font-semibold pt-1 border-t border-rose-100">
                    <span>Units to Expire:</span>
                    <span className="font-extrabold text-rose-700">{b.quantity} units</span>
                  </div>
                  <div className="pt-2 flex justify-end">
                    <Link
                      to="/pharmacist/disposals"
                      className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px] hover:bg-rose-700 transition-colors flex items-center gap-1 shadow-sm"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Log Disposal</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
