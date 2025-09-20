import React, { useState, useEffect, useRef, useCallback } from 'react';

const DEFAULT_SPEED = 0.012;
const DEFAULT_WAVE_WIDTH = 5;
const DEFAULT_COLOR_MODE = 'cycle';
const DEFAULT_ORIENTATION = 'horizontal';

const MAX_ROWS = 15;
const MAX_COLS = 20;
const MIN_ROWS = 1;
const MIN_COLS = 1;

const COLOR_CYCLE_SPEED = 0.02;
const MAX_ELAPSED_TIME = 32;

const COLORS = {
    cycle: null,
    green: 120,
    blue: 240,
    red: 0,
    purple: 280,
};

export default function ScannerGrid() {
    const [scanSpeed, setScanSpeed] = useState(DEFAULT_SPEED);
    const [waveWidth, setWaveWidth] = useState(DEFAULT_WAVE_WIDTH);
    const [colorMode, setColorMode] = useState(DEFAULT_COLOR_MODE);
    const [orientation, setOrientation] = useState(DEFAULT_ORIENTATION);
    const [rows, setRows] = useState(MAX_ROWS);
    const [cols, setCols] = useState(MAX_COLS);

    const [grid, setGrid] = useState(() => Array.from({ length: rows }, () => Array(cols).fill('hsl(0, 0%, 5%)')));
    const [isPaused, setIsPaused] = useState(false);

    const positionRef = useRef(0);
    const directionRef = useRef(1);
    const hueRef = useRef(COLORS.green);
    const animationFrameId = useRef(null);
    const lastTimeRef = useRef(null);

    const calculateGrid = useCallback(() => {
        const p = positionRef.current;
        const h = colorMode === 'cycle' ? hueRef.current : COLORS[colorMode];
        const dir = directionRef.current;

        return Array.from({ length: rows }, (_, rowIndex) =>
            Array.from({ length: cols }, (_, colIndex) => {
                const distance = orientation === 'vertical'
                    ? (dir === 1 ? p - rowIndex : rowIndex - p)
                    : (dir === 1 ? p - colIndex : colIndex - p);

                if (distance >= 0 && distance < waveWidth) {
                    const intensity = 1 - (distance / waveWidth);
                    const lightness = 10 + 40 * Math.pow(intensity, 2);
                    return `hsl(${h}, 100%, ${lightness}%)`;
                }

                return 'hsl(0, 0%, 5%)';
            })
        );
    }, [rows, cols, orientation, waveWidth, colorMode]);

    const animate = useCallback((timestamp) => {
        if (lastTimeRef.current === undefined) {
            lastTimeRef.current = timestamp;
        }
        const elapsedTime = Math.min(MAX_ELAPSED_TIME, timestamp - lastTimeRef.current);

        // --- 1. Update Position ---
        const maxPosition = orientation === 'vertical' ? rows - 1 : cols - 1;
        let newPosition = positionRef.current + directionRef.current * scanSpeed * elapsedTime;

        // Simple bounce logic without compression
        if (maxPosition <= 0) {
            newPosition = 0;
        } else if (newPosition >= maxPosition) {
            newPosition = maxPosition;
            directionRef.current = -1;
        } else if (newPosition <= 0) {
            newPosition = 0;
            directionRef.current = 1;
        }
        positionRef.current = newPosition;

        // --- 2. Update Color ---
        if (colorMode === 'cycle') {
            hueRef.current = (hueRef.current + COLOR_CYCLE_SPEED * elapsedTime) % 360;
        } else {
            hueRef.current = COLORS[colorMode];
        }

        // --- 3. Calculate and Set New Grid ---
        const newGrid = calculateGrid();
        setGrid(newGrid);

        lastTimeRef.current = timestamp;
        animationFrameId.current = requestAnimationFrame(animate);
    }, [scanSpeed, colorMode, orientation, rows, cols, calculateGrid]);

    // Effect to handle starting/stopping the animation loop
    useEffect(() => {
        if (!isPaused) {
            lastTimeRef.current = undefined; // Reset time to prevent jumps on resume
            animationFrameId.current = requestAnimationFrame(animate);
        } else {
            // When pausing, update the grid to its final calculated state
            setGrid(calculateGrid());
        }
        return () => {
            cancelAnimationFrame(animationFrameId.current);
        };
    }, [isPaused, animate, calculateGrid]);

    // Effect to update grid display if settings are changed while paused
    useEffect(() => {
        if(isPaused) {
            setGrid(calculateGrid());
        }
    }, [waveWidth, colorMode, orientation, rows, cols, isPaused, calculateGrid])

    const handleDimensionChange = (dimension, delta) => {
        if (dimension === 'rows') {
            const newRows = Math.max(MIN_ROWS, Math.min(MAX_ROWS, rows + delta));
            setRows(newRows);
            if (orientation === 'vertical' && positionRef.current >= newRows) {
                positionRef.current = newRows > 0 ? newRows - 1 : 0;
            }
        } else if (dimension === 'cols') {
            const newCols = Math.max(MIN_COLS, Math.min(MAX_COLS, cols + delta));
            setCols(newCols);
            if (orientation === 'horizontal' && positionRef.current >= newCols) {
                positionRef.current = newCols > 0 ? newCols - 1 : 0;
            }
        }
    };

    const handleReset = () => {
        setIsPaused(true);
        setScanSpeed(DEFAULT_SPEED);
        setWaveWidth(DEFAULT_WAVE_WIDTH);
        setColorMode(DEFAULT_COLOR_MODE);
        setOrientation(DEFAULT_ORIENTATION);
        setRows(MAX_ROWS);
        setCols(MAX_COLS);
        positionRef.current = 0;
        directionRef.current = 1;
    };

    return (
        <div className="bg-gray-900 text-slate-300 min-h-screen flex flex-col items-center justify-center font-mono p-4 select-none">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 w-full max-w-6xl">

                <div className="lg:col-span-2 bg-slate-900/50 border border-slate-700 rounded-xl p-6 backdrop-blur-sm shadow-2xl shadow-cyan-500/10">
                    <div className="flex justify-center items-center h-full w-full">
                        <div className="grid gap-[2px] bg-black p-2.5 border-2 border-slate-800 rounded-lg transition-all" style={{ gridTemplateColumns: `repeat(${cols}, 20px)`, gridTemplateRows: `repeat(${rows}, 20px)`}}>
                            {grid.flat().map((color, i) => (
                                <div key={i} className="w-[20px] h-[20px]" style={{ backgroundColor: color }} />
                            ))}
                        </div>
                    </div>
                </div>

                {/* Control Panel */}
                <div className="bg-slate-900/50 border border-slate-700 rounded-xl p-6 backdrop-blur-sm text-sm">
                    <h2 className="text-2xl font-bold text-cyan-400 mb-6 border-b-2 border-cyan-500/20 pb-2">CONTROLS</h2>

                    <div className="space-y-6">
                        <button onClick={() => setIsPaused(!isPaused)} className={`w-full py-3 text-lg font-bold rounded-lg transition-all duration-200 ${isPaused ? 'bg-green-500 hover:bg-green-400 text-white' : 'bg-red-500 hover:bg-red-400 text-white'}`}>
                            {isPaused ? 'START' : 'STOP'}
                        </button>

                        <div className="space-y-2">
                            <label htmlFor="speed" className="flex justify-between"><span>Scan Speed</span><span>{scanSpeed.toFixed(3)}</span></label>
                            <input type="range" id="speed" min="0.005" max="0.05" step="0.001" value={scanSpeed} onChange={e => setScanSpeed(parseFloat(e.target.value))} className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400" />
                        </div>

                        <div className="space-y-2">
                            <label htmlFor="width" className="flex justify-between"><span>Wave Width</span><span>{waveWidth}</span></label>
                            <input type="range" id="width" min="2" max="10" step="1" value={waveWidth} onChange={e => setWaveWidth(parseInt(e.target.value))} className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400" />
                        </div>

                        <div className="space-y-2">
                            <label htmlFor="color" className="block">Wave Color</label>
                            <select id="color" value={colorMode} onChange={e => setColorMode(e.target.value)} className="w-full p-2 bg-slate-800 border border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-400">
                                <option value="cycle">Color Cycle</option>
                                <option value="green">Green</option>
                                <option value="blue">Blue</option>
                                <option value="red">Red</option>
                                <option value="purple">Purple</option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="block">Grid Dimensions</label>
                            <div className="space-y-2 bg-slate-800 border border-slate-600 rounded-md p-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-300">Rows: {rows}</span>
                                    <div className="flex items-center space-x-2">
                                        <button onClick={() => handleDimensionChange('rows', -1)} disabled={rows <= MIN_ROWS} className="w-8 h-8 flex items-center justify-center bg-slate-700 hover:bg-slate-600 rounded disabled:opacity-50 disabled:cursor-not-allowed font-mono text-lg transition-colors">-</button>
                                        <button onClick={() => handleDimensionChange('rows', 1)} disabled={rows >= MAX_ROWS} className="w-8 h-8 flex items-center justify-center bg-slate-700 hover:bg-slate-600 rounded disabled:opacity-50 disabled:cursor-not-allowed font-mono text-lg transition-colors">+</button>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-300">Cols: {cols}</span>
                                    <div className="flex items-center space-x-2">
                                        <button onClick={() => handleDimensionChange('cols', -1)} disabled={cols <= MIN_COLS} className="w-8 h-8 flex items-center justify-center bg-slate-700 hover:bg-slate-600 rounded disabled:opacity-50 disabled:cursor-not-allowed font-mono text-lg transition-colors">-</button>
                                        <button onClick={() => handleDimensionChange('cols', 1)} disabled={cols >= MAX_COLS} className="w-8 h-8 flex items-center justify-center bg-slate-700 hover:bg-slate-600 rounded disabled:opacity-50 disabled:cursor-not-allowed font-mono text-lg transition-colors">+</button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-700">
                            <button onClick={() => setOrientation(o => o === 'vertical' ? 'horizontal' : 'vertical')} className="w-full py-2 bg-slate-700 hover:bg-cyan-500/50 rounded-lg transition-colors">
                                Toggle Axis
                            </button>
                            <button onClick={handleReset} className="w-full py-2 bg-slate-700 hover:bg-cyan-500/50 rounded-lg transition-colors">
                                Reset
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};