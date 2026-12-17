import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Sparkles } from 'lucide-react';
import { defaultCarouselSlides } from '../lib/sim/config.ts';
import { CarouselSlideItem, CarouselTransitionMode } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface CelebrationCarouselProps {
  slides?: CarouselSlideItem[];
  defaultTransition?: CarouselTransitionMode;
  onExploreSlide: (slide: CarouselSlideItem) => void;
}

const TRANSITION_MODES: Array<{ id: CarouselTransitionMode; label: string }> = [
  { id: 'cube', label: '3D Cube' },
  { id: 'slide', label: 'Slide' },
  { id: 'rotate', label: 'Rotate' },
  { id: 'scale-flip', label: 'Scale Flip' },
];

export function CelebrationCarousel({
  slides,
  defaultTransition = 'cube',
  onExploreSlide,
}: CelebrationCarouselProps) {
  const items = slides && slides.length > 0 ? slides : defaultCarouselSlides;
  const [activeIndex, setActiveIndex] = useState(0);
  const [transitionMode, setTransitionMode] = useState<CarouselTransitionMode>(defaultTransition);
  const [autoPlay, setAutoPlay] = useState(true);
  const [cycleSeed, setCycleSeed] = useState(0);

  useEffect(() => {
    setTransitionMode(defaultTransition);
  }, [defaultTransition]);

  useEffect(() => {
    if (!autoPlay || items.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
      setCycleSeed((s) => s + 1);
    }, 5600);
    return () => window.clearInterval(timer);
  }, [autoPlay, items.length]);

  const current = items[activeIndex % items.length];

  function jumpTo(index: number) {
    setActiveIndex(((index % items.length) + items.length) % items.length);
    setCycleSeed((s) => s + 1);
  }

  const animClass =
    transitionMode === 'cube'
      ? 'carousel-anim-cube'
      : transitionMode === 'rotate'
        ? 'carousel-anim-rotate'
        : transitionMode === 'scale-flip'
          ? 'carousel-anim-scale-flip'
          : 'carousel-anim-slide';

  return (
    <div className="space-y-3">
      {/* Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-emerald-100 mr-1">
            Stage View:
          </span>
          {TRANSITION_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setTransitionMode(m.id);
                setCycleSeed((s) => s + 1);
              }}
              className={`min-h-9 px-3 py-1.5 rounded-xl text-[11px] font-mono border transition-all cursor-pointer ${
                transitionMode === m.id
                  ? 'bg-amber-400 border-amber-300 text-slate-950 font-bold shadow-sm'
                  : 'bg-emerald-950/65 border-white/25 text-white hover:bg-white/20 hover:border-white/45'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className="inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-xl text-[11px] font-mono border border-white/25 bg-emerald-950/65 text-white hover:bg-white/20 hover:border-white/45 cursor-pointer transition-all"
            aria-label={autoPlay ? 'Pause celebration carousel' : 'Play celebration carousel'}
          >
            {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {autoPlay ? 'Auto' : 'Paused'}
          </button>
          <button
            type="button"
            onClick={() => jumpTo(activeIndex - 1)}
            className="min-h-9 min-w-9 flex items-center justify-center rounded-xl border border-white/25 bg-emerald-950/65 text-white hover:bg-white/20 hover:border-white/45 cursor-pointer transition-all"
            aria-label="Previous celebration moment"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => jumpTo(activeIndex + 1)}
            className="min-h-9 min-w-9 flex items-center justify-center rounded-xl border border-white/25 bg-emerald-950/65 text-white hover:bg-white/20 hover:border-white/45 cursor-pointer transition-all"
            aria-label="Next celebration moment"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3D Perspective Stage */}
      <div className="carousel-stage">
        <div
          key={`${current.id}-${cycleSeed}-${transitionMode}`}
          className={`${animClass} rounded-3xl overflow-hidden border border-emerald-400/30 bg-[#05120E]/90 backdrop-blur-xl shadow-2xl`}
        >
          <div className="relative h-64 sm:h-80 w-full bg-emerald-950 overflow-hidden">
            <ResilientImage
              src={current.imageUrl}
              alt={current.title}
              fallbackLabel={current.awardeeName}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#04110D] via-[#04110D]/40 to-transparent" />
            <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/90 border border-emerald-400/45 text-[11px] font-mono text-emerald-200">
                <Sparkles className="w-3 h-3 text-amber-300" />
                {current.awardBadge}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-black/70 border border-white/20 text-[11px] font-mono text-amber-200 tabular-nums">
                {current.awardDate}
              </span>
            </div>
            <div className="absolute bottom-3 left-4 right-4 space-y-1 text-white">
              <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-300">
                {current.countryBranch}
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-semibold leading-snug">
                {current.title}
              </h3>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-3 text-white">
            <p className="text-xs text-stone-200 leading-relaxed">{current.subtitle}</p>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
              <div className="text-xs font-medium text-amber-200">{current.awardeeName}</div>
              <button
                type="button"
                onClick={() => onExploreSlide(current)}
                className="btn-amber !min-h-10 !px-4 !py-2 !text-xs"
              >
                {current.ctaLabel || 'Explore Story'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Thumbnail Index */}
      <div className="flex items-center justify-center gap-2 pt-1">
        {items.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            onClick={() => jumpTo(idx)}
            aria-label={`View celebration slide ${idx + 1}: ${slide.title}`}
            className={`h-2 rounded-sm transition-all cursor-pointer ${
              idx === activeIndex
                ? 'w-8 bg-amber-400 shadow-sm'
                : 'w-4 bg-white/40 hover:bg-white/75'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
