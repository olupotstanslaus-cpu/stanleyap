
import React, { useState, useMemo } from 'react';

interface CalendarProps {
  salesData: { createdAt: Date; total: number }[];
  onDateChange: (date: Date) => void;
  currentDate: Date;
}

const Calendar: React.FC<CalendarProps> = ({ salesData, onDateChange, currentDate }) => {
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const { month, year, daysInMonth, firstDayOfMonth } = useMemo(() => {
    const month = currentDate.getMonth();
    const year = currentDate.getFullYear();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    return { month, year, daysInMonth, firstDayOfMonth };
  }, [currentDate]);

  const salesByDay = useMemo(() => {
    const map = new Map<number, number>();
    salesData.forEach(sale => {
      const saleDate = new Date(sale.createdAt);
      if (saleDate.getMonth() === month && saleDate.getFullYear() === year) {
        const day = saleDate.getDate();
        map.set(day, (map.get(day) || 0) + sale.total);
      }
    });
    return map;
  }, [salesData, month, year]);

  const handlePrevMonth = () => {
    onDateChange(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    onDateChange(new Date(year, month + 1, 1));
  };

  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => <div key={`blank-${i}`} className="p-2 text-center"></div>);
  const daysInMonthArray = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const hasSales = salesByDay.has(day);
    const isToday = new Date().toDateString() === new Date(year, month, day).toDateString();
    
    let intensityClass = '';
    if (hasSales) {
        // Simple intensity mapping, can be improved.
        const total = salesByDay.get(day) || 0;
        if (total > 100) intensityClass = 'bg-green-500 text-white';
        else if (total > 50) intensityClass = 'bg-green-400 text-white';
        else if (total > 0) intensityClass = 'bg-green-300';
    }
    
    return (
      <div key={`day-${day}`} className={`p-2 text-center rounded-lg transition-colors duration-200 ${isToday ? 'ring-2 ring-blue-500' : ''} ${hasSales ? intensityClass : 'hover:bg-gray-100'}`}>
        {day}
      </div>
    );
  });

  return (
    <div className="bg-white p-4 rounded-lg shadow-md h-full">
      <div className="flex justify-between items-center mb-4">
        <button onClick={handlePrevMonth} className="p-2 rounded-full hover:bg-gray-200">&lt;</button>
        <h3 className="text-lg font-semibold">{new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(currentDate)}</h3>
        <button onClick={handleNextMonth} className="p-2 rounded-full hover:bg-gray-200">&gt;</button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {daysOfWeek.map(day => <div key={day} className="font-bold text-center text-gray-500 text-sm">{day}</div>)}
        {blanks}
        {daysInMonthArray}
      </div>
      <div className="mt-4 flex items-center space-x-2 text-xs text-gray-500">
        <span className="w-4 h-4 bg-green-300 rounded"></span><span>Low Sales</span>
        <span className="w-4 h-4 bg-green-400 rounded"></span><span>Medium Sales</span>
        <span className="w-4 h-4 bg-green-500 rounded"></span><span>High Sales</span>
      </div>
    </div>
  );
};

export default Calendar;
