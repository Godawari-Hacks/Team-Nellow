
import React, { useState, useEffect } from 'react';
import { getReports, saveReport } from '../db';
import { MedicalReport } from '../types';
import { summarizeReport } from '../gemini';
import { FileText, Plus, Loader2, Calendar, ChevronRight } from 'lucide-react';

const ReportViewer: React.FC = () => {
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedReport, setSelectedReport] = useState<MedicalReport | null>(null);

  useEffect(() => {
    const load = async () => {
      const data = await getReports();
      setReports(data);
    };
    load();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    // Simulate reading file content
    const mockContent = "Patient shows mild iron deficiency. Hemoglobin levels at 10.5 g/dL. Blood pressure 120/80. Recommendation: Iron-rich diet and folic acid supplements.";
    
    try {
      const summary = await summarizeReport(file.name, mockContent);
      const newReport: MedicalReport = {
        id: Date.now().toString(),
        fileName: file.name,
        summary: summary || 'No summary available.',
        date: new Date().toLocaleDateString()
      };
      await saveReport(newReport);
      setReports(prev => [newReport, ...prev]);
      setSelectedReport(newReport);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Medical Reports</h2>
          <p className="text-slate-500 text-sm">Organize and understand your lab results.</p>
        </div>
        <label className="cursor-pointer bg-emerald-600 text-white p-3 rounded-full shadow-lg hover:bg-emerald-700 transition-colors">
          <Plus size={24} />
          <input type="file" className="hidden" onChange={handleFileUpload} accept=".pdf,.jpg,.jpeg,.png,.txt" />
        </label>
      </div>

      {loading && (
        <div className="bg-white rounded-2xl p-8 border border-slate-100 flex flex-col items-center gap-4 shadow-sm">
          <Loader2 className="animate-spin text-emerald-600" size={32} />
          <p className="text-slate-500 font-medium">Swasthya Sathi is analyzing your report...</p>
        </div>
      )}

      {selectedReport && (
        <div className="bg-emerald-50 border border-emerald-100 rounded-3xl p-6 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="font-bold text-emerald-900 text-lg">{selectedReport.fileName}</h3>
              <p className="text-emerald-700 text-xs font-medium uppercase tracking-wider">{selectedReport.date}</p>
            </div>
            <button onClick={() => setSelectedReport(null)} className="text-emerald-400 hover:text-emerald-600">Close</button>
          </div>
          <div className="prose prose-sm text-emerald-800">
            <p className="whitespace-pre-line leading-relaxed">{selectedReport.summary}</p>
          </div>
          <div className="mt-4 pt-4 border-t border-emerald-100 text-[10px] text-emerald-600 uppercase font-bold text-center italic">
            Disclaimer: This summary is AI-generated. Consult your doctor for final diagnosis.
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="font-bold text-slate-800 px-1">Recent Reports</h3>
        {reports.length === 0 && !loading && (
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-10 flex flex-col items-center text-slate-400">
            <FileText size={40} className="mb-2 opacity-20" />
            <p className="text-sm font-medium">No reports uploaded yet</p>
          </div>
        )}
        
        {reports.map((report) => (
          <div 
            key={report.id}
            onClick={() => setSelectedReport(report)}
            className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between group cursor-pointer hover:border-emerald-200 transition-all"
          >
            <div className="flex items-center gap-4">
              <div className="bg-slate-50 p-3 rounded-xl text-slate-400 group-hover:bg-emerald-50 group-hover:text-emerald-500 transition-colors">
                <FileText size={24} />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 text-sm">{report.fileName}</h4>
                <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                  <Calendar size={10} />
                  <span>{report.date}</span>
                </div>
              </div>
            </div>
            <ChevronRight size={18} className="text-slate-300 group-hover:text-emerald-500" />
          </div>
        ))}
      </div>
    </div>
  );
};

export default ReportViewer;
