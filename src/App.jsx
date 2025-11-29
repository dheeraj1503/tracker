import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Plus, Trash2, Check, BarChart2, Flame, RefreshCw, Layers, Zap, X } from 'lucide-react';

// --- Confetti Component ---
const SimpleConfetti = ({ active }) => {
  if (!active) return null;
  return (
    <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden">
      {[...Array(50)].map((_, i) => (
        <div
          key={i}
          className="absolute animate-fall"
          style={{
            left: `${Math.random() * 100}%`,
            top: `-20px`,
            backgroundColor: ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444'][Math.floor(Math.random() * 4)],
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            opacity: 0.8,
            animationDuration: `${Math.random() * 3 + 2}s`,
            animationDelay: `${Math.random() * 2}s`
          }}
        />
      ))}
      <style>{`
        @keyframes fall {
          to { transform: translateY(100vh) rotate(720deg); }
        }
        .animate-fall { animation-name: fall; animation-timing-function: linear; animation-iteration-count: 1; }
      `}</style>
    </div>
  );
};

// Custom Tooltip for Recharts
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const day = new Date(new Date().getFullYear(), new Date().getMonth(), label);
    return (
      <div className="p-3 bg-white/95 backdrop-blur-sm border border-gray-200 rounded-lg shadow-xl text-xs font-semibold">
        <p className="text-gray-600 mb-1">{day.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}</p>
        <p className="text-blue-600 flex items-center gap-1">
          <Zap size={12} className="text-blue-500 fill-blue-500"/> {payload[0].value}% Complete
        </p>
      </div>
    );
  }
  return null;
};


export default function App() {
  // --- STATE ---
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const [habits, setHabits] = useState(() => {
    // Initializing state from localStorage (or defaults)
    try {
      const saved = localStorage.getItem('demo_habits');
      return saved ? JSON.parse(saved) : [
        { id: 1, name: 'Wake up at 05:00', icon: '⏰', category: 'Health' },
        { id: 2, name: 'Deep Work (2h)', icon: '🧠', category: 'Work' },
        { id: 3, name: 'Drink 3L Water', icon: '💧', category: 'Health' },
        { id: 4, name: 'Read Pages', icon: '📖', category: 'Mindfulness' },
      ];
    } catch (e) {
      console.error("Could not load habits from localStorage", e);
      return []; // Fail-safe: return empty array if parsing fails
    }
  });

  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem('demo_data');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      console.error("Could not load data from localStorage", e);
      return {}; // Fail-safe: return empty object
    }
  });

  const [showConfetti, setShowConfetti] = useState(false);
  const [showModal, setShowModal] = useState(false);
  
  const categories = {
    'Health': 'bg-green-100 text-green-800',
    'Work': 'bg-blue-100 text-blue-800',
    'Mindfulness': 'bg-purple-100 text-purple-800',
    'Other': 'bg-gray-100 text-gray-800'
  };

  // --- PERSISTENCE ---
  useEffect(() => { localStorage.setItem('demo_habits', JSON.stringify(habits)); }, [habits]);
  useEffect(() => { localStorage.setItem('demo_data', JSON.stringify(data)); }, [data]);

  // --- UTILS & CALCULATIONS ---
  const daysInMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  
  const days = useMemo(() => {
    const arr = [];
    const numDays = daysInMonth(currentDate);
    for (let i = 1; i <= numDays; i++) {
      // Dates are generated at midnight (00:00:00) for comparison consistency
      arr.push(new Date(currentDate.getFullYear(), currentDate.getMonth(), i));
    }
    return arr;
  }, [currentDate]);

  const monthName = currentDate.toLocaleString('default', { month: 'long' });
  const year = currentDate.getFullYear();
  
  // Today's date object, fixed to midnight for accurate comparison against other day objects
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0); 
    return d;
  }, []);
  
  const todayStr = today.toLocaleDateString('en-CA'); // Used for highlighting today in the grid

  const calculateStreak = useCallback((habitId) => {
    let streak = 0;
    // Check up to a year back for robustness
    for (let i = 0; i < 365; i++) { 
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dStr = d.toLocaleDateString('en-CA');
        // If today is not done, streak starts from yesterday, so we skip the first day check if it's not complete
        if (i === 0 && !data[dStr]?.[habitId]) continue;
        if (data[dStr]?.[habitId]) streak++;
        else break;
    }
    return streak;
  }, [data]);

  const stats = useMemo(() => {
    const numDaysInMonth = days.length;
    const numHabits = habits.length;

    let totalCompleted = 0;
    const daily = days.map(day => {
      const dateStr = day.toLocaleDateString('en-CA');
      // Filter only truthy values (completed habits)
      const completed = Object.values(data[dateStr] || {}).filter(Boolean).length;
      totalCompleted += completed;
      
      const progress = numHabits > 0 ? Math.round((completed / numHabits) * 100) : 0;
      return {
        date: day.getDate(),
        completed,
        progress,
      };
    });

    const habitPerformance = habits.map(h => {
      const doneCount = days.filter(d => data[d.toLocaleDateString('en-CA')]?.[h.id]).length;
      const streak = calculateStreak(h.id);
      const percent = numDaysInMonth > 0 ? Math.round((doneCount / numDaysInMonth) * 100) : 0;
      return { ...h, doneCount, percent, streak };
    });
    
    // Max streak of all habits
    const maxStreak = Math.max(...habits.map(h => calculateStreak(h.id)), 0); 
    
    // Overall completion rate (guarded against division by zero)
    const totalPotential = numHabits * numDaysInMonth;
    const monthlyRate = totalPotential > 0 ? Math.round((totalCompleted / totalPotential) * 100) : 0;


    return { totalCompleted, daily, habitPerformance, maxStreak, monthlyRate };
  }, [data, days, habits, calculateStreak]);

  // --- HANDLERS ---
  const toggleHabit = (day, habitId) => {
    const dayTimestamp = day.getTime();
    const todayTimestamp = today.getTime();
    
    // Loophole Fix: Do not allow toggling if the date is in the future
    if (dayTimestamp > todayTimestamp) {
        console.warn("Attempted to log a habit for a future date. Operation blocked.");
        return;
    }
    
    const dateStr = day.toLocaleDateString('en-CA');

    setData(prev => {
      const dayData = prev[dateStr] || {};
      const newVal = !dayData[habitId];
      
      const newCompletedCount = Object.values({ ...dayData, [habitId]: newVal }).filter(Boolean).length;
      
      // Trigger confetti only if the user completes ALL habits for a day
      if (habits.length > 0 && newVal && newCompletedCount === habits.length) {
         setShowConfetti(true);
         setTimeout(() => setShowConfetti(false), 3000);
      }
      return { ...prev, [dateStr]: { ...dayData, [habitId]: newVal } };
    });
  };

  // Modal State
  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitCat, setNewHabitCat] = useState('Health');

  const handleAddHabit = () => {
    if(!newHabitName.trim()) return;
    setHabits([...habits, { id: Date.now(), name: newHabitName.trim(), icon: '✨', category: newHabitCat }]);
    setNewHabitName('');
    setShowModal(false);
  };
  
  // Custom Recharts XAxis tick component to align with grid
  const CustomXAxisTick = (props) => {
    const { x, y, payload } = props;
    return (
      <g transform={`translate(${x},${y})`}>
        <text x={0} y={0} dy={16} textAnchor="middle" fill="#9ca3af" fontSize={10}>
          {payload.value}
        </text>
      </g>
    );
  };


  return (
    // ROOT CONTAINER: Premium, High-Contrast Design
    <div className="h-screen w-screen bg-gray-50 text-gray-800 font-sans flex flex-col overflow-hidden">
      <SimpleConfetti active={showConfetti} />

      {/* --- HEADER (Fixed Height) --- */}
      <header className="h-16 bg-white border-b px-6 flex items-center justify-between shrink-0 z-30 shadow-sm">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
             <div className="w-8 h-8 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold shadow-lg shadow-blue-200">
                <Layers size={18}/>
             </div>
             <h1 className="text-xl font-extrabold text-gray-800 tracking-tight">HABIT<span className="text-blue-600">FLOW</span></h1>
          </div>
          <div className="h-8 w-px bg-gray-200 mx-2 hidden md:block"></div>
          {/* Month Navigator */}
          <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
             <button onClick={() => setCurrentDate(new Date(year, currentDate.getMonth() - 1, 1))} className="p-2 hover:bg-white rounded-lg text-gray-600 transition-colors">
                <span className="text-sm font-bold">←</span>
             </button>
             <span className="font-bold text-sm w-36 text-center text-gray-800">{monthName} <span className="text-gray-500 font-normal">{year}</span></span>
             <button onClick={() => setCurrentDate(new Date(year, currentDate.getMonth() + 1, 1))} className="p-2 hover:bg-white rounded-lg text-gray-600 transition-colors">
                <span className="text-sm font-bold">→</span>
             </button>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
           {/* Note: Using window.confirm as per previous implementation, though a custom modal is better UX */}
           <button onClick={() => {if(window.confirm('Warning: This will permanently delete ALL habits and progress. Are you sure?')) { localStorage.clear(); window.location.reload(); }}} className="flex items-center gap-1.5 text-red-500 hover:bg-red-50 px-3 py-2 rounded-xl text-xs font-semibold border border-red-200 hover:border-red-300 transition-colors">
             <RefreshCw size={12}/> Reset Data
           </button>
        </div>
      </header>

      {/* --- MAIN SCROLLABLE CONTENT AREA (Responsive Padding) --- */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:p-10 custom-scrollbar">
        
        {/* === 1. HABIT GRID (Handles Horizontal Scroll) === */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-x-auto overflow-y-hidden inline-block min-w-full mb-10">
            
            {/* The Grid Container - Responsive Column Setup */}
            <div className="grid" style={{ 
                // Define columns: 1st column is flexible but wide, rest are date columns
                gridTemplateColumns: `minmax(220px, 280px) repeat(${days.length}, minmax(40px, 1fr))` 
            }}>
              
              {/* Grid Header (Sticky) */}
              <div className="sticky left-0 top-0 z-30 bg-white p-4 font-bold border-b border-r flex items-center justify-between text-gray-700 h-14 shadow-sm">
                <span className="text-sm uppercase tracking-wider">Your Habits</span>
                <button onClick={() => setShowModal(true)} className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700 transition shadow-md shadow-blue-200">
                  <Plus size={16}/>
                </button>
              </div>
              
              {/* Date Headers (Sticky) */}
              {days.map((day, i) => {
                const isToday = day.toLocaleDateString('en-CA') === todayStr;
                return (
                  <div key={i} className={`sticky top-0 z-20 text-center border-b border-r py-1 flex flex-col justify-center items-center h-14 transition-colors 
                    ${isToday ? 'bg-blue-50/70 border-blue-200' : 'bg-white/90'}
                    ${day.getDay()===0||day.getDay()===6?'bg-gray-50/80':'bg-white/90'}
                  `}>
                    <span className="text-[10px] uppercase font-semibold text-gray-400">{day.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                    <span className={`font-extrabold text-sm h-6 w-6 flex items-center justify-center rounded-full transition-all
                      ${isToday ? 'bg-blue-600 text-white shadow-md shadow-blue-200' : 'text-gray-800'}
                    `}>{day.getDate()}</span>
                  </div>
                );
              })}

              {/* Habit Rows */}
              {habits.map(habit => {
                const streak = stats.habitPerformance.find(h => h.id === habit.id)?.streak || 0;
                return (
                <React.Fragment key={habit.id}>
                  {/* Name Column (Sticky Left) */}
                  <div className="sticky left-0 z-10 bg-white p-4 border-b border-r flex items-center justify-between group h-14 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <span className="text-xl">{habit.icon}</span>
                      <div className="flex flex-col min-w-0">
                         <span className="font-semibold text-gray-700 truncate text-sm">{habit.name}</span>
                         <div className="flex items-center gap-2 mt-0.5">
                           <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${categories[habit.category] || categories['Other']}`}>{habit.category}</span>
                           {streak > 2 && <span className="text-[10px] flex items-center text-orange-600 font-extrabold gap-0.5"><Flame size={10} className="fill-orange-500"/> {streak}d</span>}
                         </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => { if(window.confirm(`Are you sure you want to delete the habit: "${habit.name}"?`)) setHabits(habits.filter(h=>h.id!==habit.id))}} 
                      className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-500 transition p-1.5 rounded-lg hover:bg-red-50">
                        <Trash2 size={16} />
                    </button>
                  </div>

                  {/* Checkboxes */}
                  {days.map((day) => {
                    const dateStr = day.toLocaleDateString('en-CA');
                    const isChecked = !!data[dateStr]?.[habit.id];
                    const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                    
                    // Logic to prevent marking future dates: today.getTime() is at midnight
                    const isFutureDate = day.getTime() > today.getTime(); 
                    const isDisabled = isFutureDate;
                    
                    return (
                      <div 
                        key={`${habit.id}-${dateStr}`} 
                        className={`border-b border-r flex items-center justify-center relative h-14 transition-colors
                          ${isDisabled 
                             ? 'opacity-50 cursor-not-allowed'
                             : 'cursor-pointer'}
                          ${!isDisabled && isChecked ? 'bg-green-50/50' : (!isDisabled && isWeekend ? 'bg-gray-50/20' : (!isDisabled ? 'hover:bg-gray-50' : ''))}
                        `}
                        onClick={() => toggleHabit(day, habit.id)}
                      >
                        <div className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all duration-200 transform
                          ${isChecked 
                            ? 'bg-green-500 border-green-600 scale-100 shadow-md shadow-green-200' 
                            : 'bg-white border-gray-200 hover:border-gray-300 hover:scale-[1.05]'}
                            ${isDisabled && !isChecked ? 'bg-gray-100' : ''}
                        `}>
                          {isChecked && <Check size={16} className="text-white" strokeWidth={3} />}
                        </div>
                      </div>
                    );
                  })}
                </React.Fragment>
              )})}
            </div>
        </div>

        {/* === 2. STATISTICS & CHART (Reordered & Responsive) === */}
        <div className="space-y-8">
            
            {/* 2A. Trend Line Chart - Full Width & Aligned (Now first below grid) */}
            <div className="bg-white rounded-2xl p-6 pt-12 shadow-lg border border-gray-100 overflow-x-auto">
               <h3 className="font-bold text-gray-600 mb-6 text-sm uppercase tracking-wider">Daily Completion Trend</h3>
               
               {/* Alignment Fix: This invisible grid row forces the chart's container to match the column widths of the habit grid above it. CRITICAL for premium look. */}
               <div className="grid invisible h-0" style={{ gridTemplateColumns: `minmax(220px, 280px) repeat(${days.length}, minmax(40px, 1fr))` }}>
                  <div className="p-0 m-0"></div> 
                  {days.map((_, i) => <div key={i} className="p-0 m-0"></div>)}
               </div>

               <div className="w-full" style={{ height: '280px', marginTop: '-65px' }}>
                 <ResponsiveContainer width="100%" height="100%">
                   <AreaChart data={stats.daily} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                     <defs>
                       <linearGradient id="colorPv" x1="0" y1="0" x2="0" y2="1">
                         <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                         <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                       </linearGradient>
                     </defs>
                     <XAxis 
                       dataKey="date" 
                       interval={0} 
                       tick={CustomXAxisTick} 
                       tickLine={false} 
                       axisLine={false} 
                       padding={{ left: -20, right: -20 }}
                     />
                     <Tooltip content={<CustomTooltip />} />
                     <Area type="monotone" dataKey="progress" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorPv)" />
                   </AreaChart>
                 </ResponsiveContainer>
               </div>
            </div>

            {/* 2B. Overview Cards (Now second) */}
            <h3 className="font-bold text-gray-600 mb-4 pt-4 flex items-center gap-2 text-sm uppercase tracking-wider">
               <BarChart2 size={18} className="text-blue-500"/> Monthly Metrics
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Total Completed Card */}
                <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100 transition hover:shadow-xl">
                    <div className="text-sm text-gray-500 uppercase font-bold tracking-wider mb-2">Total Habits Completed</div>
                    <div className="text-5xl font-extrabold text-green-700">{stats.totalCompleted}</div>
                    <p className="text-xs text-gray-400 mt-2">Across all {days.length} days this month.</p>
                </div>

                {/* Longest Streak Card */}
                <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100 transition hover:shadow-xl">
                    <div className="text-sm text-gray-500 uppercase font-bold tracking-wider mb-2">Longest Active Streak</div>
                    <div className="text-5xl font-extrabold text-orange-700">{stats.maxStreak} <span className="text-3xl font-normal text-orange-500">Days</span></div>
                    <p className="text-xs text-gray-400 mt-2">Keep the fire burning!</p>
                </div>

                {/* Overall Completion Rate */}
                <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100 transition hover:shadow-xl">
                    <div className="text-sm text-gray-500 uppercase font-bold tracking-wider mb-2">Monthly Completion Rate</div>
                    <div className="text-5xl font-extrabold text-blue-700">
                       {stats.monthlyRate}%
                    </div>
                    <p className="text-xs text-gray-400 mt-2">Targeting 100% next month!</p>
                </div>
            </div>

            {/* Habit Performance List */}
            <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
               <h3 className="font-bold text-gray-600 mb-6 text-sm uppercase tracking-wider">Habit Consistency</h3>
               <div className="space-y-4">
                 {habits.length === 0 ? (
                    <p className="text-gray-500 italic text-sm">Add your first habit to see performance data!</p>
                 ) : (
                    stats.habitPerformance.map(stat => (
                      <div key={stat.id}>
                        <div className="flex justify-between text-sm mb-1 font-semibold text-gray-700">
                            <span className="flex items-center gap-2 truncate">{stat.icon} {stat.name}</span>
                            <span className="font-extrabold text-blue-600">{stat.percent}%</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full transition-all duration-500 
                                ${stat.percent > 80 ? 'bg-green-500' : (stat.percent > 50 ? 'bg-blue-400' : 'bg-orange-400')}`} 
                                style={{ width: `${stat.percent}%` }}>
                            </div>
                        </div>
                      </div>
                    ))
                 )}
               </div>
            </div>
        </div>
      </div>


      {/* MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-3xl w-full max-w-lg p-8 shadow-2xl animate-in fade-in zoom-in duration-200">
              <div className="flex justify-between items-center mb-8">
                 <h2 className="text-2xl font-bold text-gray-800">New Habit Goal</h2>
                 <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100"><X size={24}/></button>
              </div>
              
              <div className="space-y-6">
                <div>
                   <label className="block text-sm font-medium text-gray-700 mb-2">Habit Name</label>
                   <input 
                      type="text" 
                      autoFocus 
                      placeholder="e.g., Read 10 pages" 
                      className="w-full border border-gray-200 rounded-xl p-4 text-lg outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition" 
                      value={newHabitName} 
                      onChange={e => setNewHabitName(e.target.value)} 
                      onKeyDown={e => { if (e.key === 'Enter') handleAddHabit(); }}
                    />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">Category</label>
                  <div className="flex gap-2 flex-wrap">
                     {Object.keys(categories).map(cat => (
                        <button 
                           key={cat} 
                           onClick={() => setNewHabitCat(cat)} 
                           className={`px-4 py-2 rounded-full text-sm font-semibold transition border ${newHabitCat === cat 
                              ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-200' 
                              : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                           }`}
                        >
                           {cat}
                        </button>
                     ))}
                  </div>
                </div>
                <button 
                   onClick={handleAddHabit} 
                   // Disable if name is empty or only whitespace
                   disabled={!newHabitName.trim()} 
                   className="w-full bg-blue-600 text-white py-4 rounded-xl font-extrabold text-lg hover:bg-blue-700 transition mt-6 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-blue-200"
                >
                  Create Habit
                </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}