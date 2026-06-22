import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Presentation as PresentationIcon, Sparkles, AlertTriangle, Lightbulb, Target, ChevronRight, Play } from 'lucide-react';
import { aiAPI } from '../services/api';

export default function Presentation() {
  const [brief, setBrief] = useState(null);
  const [loading, setLoading] = useState(false);
  const [slide, setSlide] = useState(0);

  const generateBrief = async () => {
    setLoading(true);
    setSlide(0);
    try {
      const res = await aiAPI.executiveBrief();
      setBrief(res.data.brief || res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const slides = brief ? [
    {
      title: 'Problem Summary',
      icon: AlertTriangle,
      color: 'text-ops-danger',
      content: brief.problemSummary || brief.answer,
    },
    {
      title: 'Top Risks',
      icon: Target,
      color: 'text-ops-warning',
      items: brief.topRisks || [
        { risk: 'Compressor C-101 failure probability at 78%', impact: 'critical' },
        { risk: '3 overdue compliance inspections', impact: 'high' },
        { risk: 'Recurring bearing failures in Pump Station 3', impact: 'high' },
      ],
    },
    {
      title: 'Key Insights',
      icon: Lightbulb,
      color: 'text-ops-accent',
      items: (brief.insights || []).map(i => typeof i === 'string' ? i : i),
    },
    {
      title: 'Recommendations',
      icon: ChevronRight,
      color: 'text-ops-success',
      items: brief.recommendations || [],
    },
  ] : [];

  return (
    <div className="space-y-6">
      <div className="text-center">
        <button
          onClick={generateBrief}
          disabled={loading}
          className="btn-primary px-8 py-4 text-lg flex items-center gap-3 mx-auto shadow-xl shadow-ops-accent/20"
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Generating Executive Brief...
            </>
          ) : (
            <>
              <PresentationIcon className="w-6 h-6" />
              Generate Executive Brief
            </>
          )}
        </button>
        <p className="text-xs text-ops-muted mt-3">AI-powered presentation mode for hackathon demos & executive reviews</p>
      </div>

      <AnimatePresence mode="wait">
        {brief && slides.length > 0 && (
          <motion.div
            key={slide}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            className="glass-card p-8 min-h-[400px] relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-ops-accent/5 rounded-full blur-3xl" />
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                {(() => { const Icon = slides[slide].icon; return <Icon className={`w-8 h-8 ${slides[slide].color}`} />; })()}
                <div>
                  <p className="text-xs text-ops-muted uppercase tracking-wider">Slide {slide + 1} of {slides.length}</p>
                  <h2 className="text-2xl font-bold">{slides[slide].title}</h2>
                </div>
              </div>

              {slides[slide].content && (
                <p className="text-lg leading-relaxed max-w-2xl">{slides[slide].content}</p>
              )}

              {slides[slide].items && (
                <div className="space-y-4 mt-4">
                  {slides[slide].items.map((item, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.15 }}
                      className="flex items-start gap-3 p-4 rounded-xl bg-ops-surface/50"
                    >
                      <Sparkles className="w-4 h-4 text-ops-accent mt-1 flex-shrink-0" />
                      <div>
                        <p className="text-sm">{typeof item === 'string' ? item : item.risk}</p>
                        {item.impact && (
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border mt-1 inline-block ${
                            item.impact === 'critical' ? 'status-red' : 'status-yellow'
                          } border`}>{item.impact}</span>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {brief && (
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={() => setSlide(Math.max(0, slide - 1))}
            disabled={slide === 0}
            className="btn-secondary disabled:opacity-30"
          >
            Previous
          </button>
          <div className="flex gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setSlide(i)}
                className={`w-2 h-2 rounded-full transition-all ${i === slide ? 'bg-ops-accent w-6' : 'bg-ops-border'}`}
              />
            ))}
          </div>
          <button
            onClick={() => setSlide(Math.min(slides.length - 1, slide + 1))}
            disabled={slide === slides.length - 1}
            className="btn-primary flex items-center gap-2 disabled:opacity-30"
          >
            Next <Play className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
