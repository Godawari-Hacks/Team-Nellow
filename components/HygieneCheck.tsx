
import React, { useState, useRef } from 'react';
import { analyzeHygienePhoto } from '../gemini';
import { saveHygiene } from '../db';
import { HygieneAssessment } from '../types';
import { Camera, RefreshCw, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';

const HygieneCheck: React.FC = () => {
  const [analyzing, setAnalyzing] = useState(false);
  const [assessment, setAssessment] = useState<HygieneAssessment | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = async () => {
    setCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Please allow camera access to use this feature.");
      setCameraOpen(false);
    }
  };

  const capturePhoto = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);

    const base64Image = canvas.toDataURL('image/jpeg');
    
    // Stop camera
    const stream = video.srcObject as MediaStream;
    stream?.getTracks().forEach(track => track.stop());
    setCameraOpen(false);

    setAnalyzing(true);
    try {
      const result = await analyzeHygienePhoto(base64Image, 'hands');
      const newAssessment: HygieneAssessment = {
        id: Date.now().toString(),
        type: 'hands',
        result: result.advice,
        score: result.score,
        date: new Date().toLocaleDateString(),
        imageUrl: base64Image
      };
      await saveHygiene(newAssessment);
      setAssessment(newAssessment);
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="p-4 space-y-6">
      <div className="text-center py-4">
        <h2 className="text-2xl font-bold text-slate-800">Hygiene Check</h2>
        <p className="text-slate-500">Scan your hands or surroundings for hygiene feedback.</p>
      </div>

      {!cameraOpen && !assessment && !analyzing && (
        <div className="flex flex-col items-center justify-center space-y-4 py-10 bg-white border border-slate-100 rounded-3xl shadow-sm">
          <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 mb-2">
            <Camera size={40} />
          </div>
          <p className="text-slate-600 font-medium px-8 text-center">Capture a photo of your hands for an instant hygiene assessment.</p>
          <button 
            onClick={startCamera}
            className="px-8 py-3 bg-emerald-600 text-white font-bold rounded-2xl shadow-lg hover:bg-emerald-700 transition-colors"
          >
            Open Camera
          </button>
        </div>
      )}

      {cameraOpen && (
        <div className="relative overflow-hidden rounded-3xl bg-black aspect-[3/4] shadow-2xl">
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 border-2 border-white/30 rounded-3xl pointer-events-none flex items-center justify-center">
             <div className="w-48 h-64 border-2 border-dashed border-white/50 rounded-2xl"></div>
          </div>
          <div className="absolute bottom-6 left-0 right-0 flex justify-center px-8 gap-4">
            <button 
              onClick={() => {
                const stream = videoRef.current?.srcObject as MediaStream;
                stream?.getTracks().forEach(track => track.stop());
                setCameraOpen(false);
              }}
              className="bg-white/20 backdrop-blur-md text-white p-4 rounded-full"
            >
              Cancel
            </button>
            <button 
              onClick={capturePhoto}
              className="bg-white text-emerald-600 w-16 h-16 rounded-full flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-transform"
            >
              <Camera size={32} />
            </button>
          </div>
        </div>
      )}

      {analyzing && (
        <div className="flex flex-col items-center justify-center space-y-4 py-20">
          <div className="relative">
            <Loader2 className="animate-spin text-emerald-600" size={60} />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[10px] font-bold text-emerald-600">AI</span>
            </div>
          </div>
          <p className="text-slate-600 font-bold animate-pulse">Swasthya Sathi is checking your photo...</p>
        </div>
      )}

      {assessment && (
        <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-lg animate-in zoom-in duration-300">
          <div className="relative aspect-video">
            <img src={assessment.imageUrl} className="w-full h-full object-cover" alt="Capture" />
            <div className={`absolute bottom-4 right-4 px-4 py-2 rounded-full font-bold shadow-lg text-white ${
              assessment.score > 70 ? 'bg-emerald-500' : assessment.score > 40 ? 'bg-orange-500' : 'bg-red-500'
            }`}>
              Score: {assessment.score}/100
            </div>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className={`p-2 rounded-full h-fit mt-1 ${
                assessment.score > 70 ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'
              }`}>
                {assessment.score > 70 ? <CheckCircle2 size={24} /> : <AlertTriangle size={24} />}
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-lg">
                  {assessment.score > 70 ? 'Great Hygiene!' : 'Room for Improvement'}
                </h3>
                <p className="text-slate-600 text-sm mt-1 leading-relaxed">
                  {assessment.result}
                </p>
              </div>
            </div>
            <div className="pt-4 flex gap-3">
              <button 
                onClick={() => setAssessment(null)}
                className="flex-1 px-4 py-3 bg-slate-100 text-slate-700 font-bold rounded-2xl hover:bg-slate-200"
              >
                Close
              </button>
              <button 
                onClick={startCamera}
                className="flex-1 px-4 py-3 bg-emerald-600 text-white font-bold rounded-2xl flex items-center justify-center gap-2"
              >
                <RefreshCw size={18} /> Re-scan
              </button>
            </div>
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

export default HygieneCheck;
