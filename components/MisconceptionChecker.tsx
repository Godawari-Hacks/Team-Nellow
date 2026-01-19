
import React, { useState } from 'react';
import { MOCK_MYTHS } from '../constants';
import { AlertCircle, CheckCircle2, Search } from 'lucide-react';

const MisconceptionChecker: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  
  const filteredMyths = MOCK_MYTHS.filter(m => 
    m.myth.toLowerCase().includes(searchTerm.toLowerCase()) || 
    m.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 space-y-6">
      <div className="space-y-2 text-center py-4">
        <h2 className="text-2xl font-bold text-slate-800">Fact vs Myth</h2>
        <p className="text-slate-500">Correcting common health misconceptions in our communities.</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input 
          type="text" 
          placeholder="Search for a topic (e.g. nutrition, fever)..."
          className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="space-y-4">
        {filteredMyths.map((item, i) => (
          <div key={i} className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm">
            <div className="p-5 space-y-4">
              <div className="flex gap-3">
                <div className="bg-red-50 text-red-600 rounded-full p-2 h-fit">
                  <AlertCircle size={20} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest">{item.category} • Common Myth</span>
                  <h4 className="font-bold text-slate-800 mt-1 leading-snug">{item.myth}</h4>
                </div>
              </div>
              
              <hr className="border-slate-50" />
              
              <div className="flex gap-3">
                <div className="bg-emerald-50 text-emerald-600 rounded-full p-2 h-fit">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">The Fact</span>
                  <p className="text-slate-600 text-sm mt-1 leading-relaxed">
                    {item.truth}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-slate-50 px-5 py-3 border-t border-slate-100 flex justify-between items-center">
              <span className="text-xs text-slate-400 italic">Source: Health Ministry Guidelines</span>
              <button className="text-xs font-semibold text-emerald-600">Learn More</button>
            </div>
          </div>
        ))}
      </div>

      {filteredMyths.length === 0 && (
        <div className="text-center py-10">
          <p className="text-slate-400 italic">No topics found. Try searching for something else.</p>
        </div>
      )}
    </div>
  );
};

export default MisconceptionChecker;
