import React, { useState, useEffect, useRef } from "react";
import { X, Copy, Check, RotateCcw, HelpCircle, CornerDownLeft } from "lucide-react";

interface CalculatorModalProps {
  onClose: () => void;
}

export const CalculatorModal: React.FC<CalculatorModalProps> = ({ onClose }) => {
  const [display, setDisplay] = useState<string>("0");
  const [equation, setEquation] = useState<string>("");
  const [calcMode, setCalcMode] = useState<"common" | "scientific" | "plate" | "box">("common");
  const [history, setHistory] = useState<string[]>([]);
  const [copied, setCopied] = useState<boolean>(false);

  // Steel plate calculation states
  const [thickness, setThickness] = useState<string>("");
  const [width, setWidth] = useState<string>("");
  const [length, setLength] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("1");
  const [density, setDensity] = useState<string>("7.85");
  const [copiedPlate, setCopiedPlate] = useState<"kg" | "t" | null>(null);

  // Box counting states
  const [unitsPerBox, setUnitsPerBox] = useState<string>("");
  const [boxQuantity, setBoxQuantity] = useState<string>("");
  const [looseUnits, setLooseUnits] = useState<string>("");
  const [copiedBox, setCopiedBox] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);

  // Close on Escape, support keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }

      // Ignore keys when user is typing in form inputs elsewhere (though the modal is modal)
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA")) {
        return;
      }

      const key = e.key;

      if (/[0-9]/.test(key)) {
        handleNumber(key);
      } else if (key === ".") {
        handleDecimal();
      } else if (["+", "-", "*", "/"].includes(key)) {
        handleOperator(key);
      } else if (key === "Enter" || key === "=") {
        e.preventDefault();
        handleEvaluate();
      } else if (key === "Backspace") {
        handleBackspace();
      } else if (key.toLowerCase() === "c") {
        handleClear();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [display, equation]);

  const handleNumber = (num: string) => {
    if (display === "0" || display === "Erro") {
      setDisplay(num);
    } else {
      setDisplay(display + num);
    }
  };

  const handleDecimal = () => {
    if (display === "Erro") return;
    // Split the current display by operators to check if the last number already has a decimal point
    const parts = display.split(/[\+\-\*\/]/);
    const lastPart = parts[parts.length - 1];
    if (!lastPart.includes(".")) {
      setDisplay(display + ".");
    }
  };

  const handleOperator = (op: string) => {
    if (display === "Erro") return;
    
    // If display is empty, do nothing
    if (display === "" || display === "-") return;

    // Check if the last character is already an operator
    const lastChar = display.trim().slice(-1);
    if (["+", "-", "*", "/"].includes(lastChar)) {
      // Replace last operator
      setDisplay(display.slice(0, -1) + op);
    } else {
      setDisplay(display + op);
    }
  };

  const handleBackspace = () => {
    if (display === "Erro" || display.length <= 1) {
      setDisplay("0");
    } else {
      setDisplay(display.slice(0, -1));
    }
  };

  const handleClear = () => {
    setDisplay("0");
    setEquation("");
  };

  const handleToggleSign = () => {
    if (display === "Erro" || display === "0") return;
    if (display.startsWith("-")) {
      setDisplay(display.slice(1));
    } else {
      setDisplay("-" + display);
    }
  };

  const handleScientificFunction = (func: string) => {
    if (display === "Erro") return;

    const currentVal = parseFloat(display);
    if (isNaN(currentVal)) return;

    let result = 0;
    let desc = "";

    switch (func) {
      case "sin":
        // Convert to radians for math
        result = Math.sin((currentVal * Math.PI) / 180);
        desc = `sen(${currentVal}°)`;
        break;
      case "cos":
        result = Math.cos((currentVal * Math.PI) / 180);
        desc = `cos(${currentVal}°)`;
        break;
      case "tan":
        result = Math.tan((currentVal * Math.PI) / 180);
        desc = `tan(${currentVal}°)`;
        break;
      case "sqrt":
        if (currentVal < 0) {
          setDisplay("Erro");
          return;
        }
        result = Math.sqrt(currentVal);
        desc = `√(${currentVal})`;
        break;
      case "log":
        if (currentVal <= 0) {
          setDisplay("Erro");
          return;
        }
        result = Math.log10(currentVal);
        desc = `log(${currentVal})`;
        break;
      case "ln":
        if (currentVal <= 0) {
          setDisplay("Erro");
          return;
        }
        result = Math.log(currentVal);
        desc = `ln(${currentVal})`;
        break;
      case "pow2":
        result = Math.pow(currentVal, 2);
        desc = `(${currentVal})²`;
        break;
      case "pow3":
        result = Math.pow(currentVal, 3);
        desc = `(${currentVal})³`;
        break;
      case "inv":
        if (currentVal === 0) {
          setDisplay("Erro");
          return;
        }
        result = 1 / currentVal;
        desc = `1/(${currentVal})`;
        break;
      case "abs":
        result = Math.abs(currentVal);
        desc = `|${currentVal}|`;
        break;
      case "factorial":
        if (currentVal < 0 || !Number.isInteger(currentVal)) {
          setDisplay("Erro");
          return;
        }
        result = rFactorial(currentVal);
        desc = `${currentVal}!`;
        break;
      default:
        return;
    }

    // Format output
    const formattedResult = Number(result.toFixed(8)).toString();
    setEquation(desc);
    setDisplay(formattedResult);
    
    // Add to history
    setHistory(prev => [`${desc} = ${formattedResult}`, ...prev.slice(0, 19)]);
  };

  const rFactorial = (n: number): number => {
    if (n <= 1) return 1;
    let res = 1;
    for (let i = 2; i <= n; i++) {
      res *= i;
    }
    return res;
  };

  const handleConstant = (constant: string) => {
    const value = constant === "pi" ? Math.PI.toFixed(8) : Math.E.toFixed(8);
    if (display === "0" || display === "Erro") {
      setDisplay(Number(value).toString());
    } else {
      // If ends with number, multiply by constant. Else append it
      const lastChar = display.slice(-1);
      if (/[0-9]/.test(lastChar)) {
        setDisplay(display + "*" + Number(value).toString());
      } else {
        setDisplay(display + Number(value).toString());
      }
    }
  };

  const handleEvaluate = () => {
    if (display === "Erro") return;

    try {
      // Replace display symbols for safer calculation evaluation
      // Prevent arbitrary code execution by cleaning string
      const sanitized = display
        .replace(/×/g, "*")
        .replace(/÷/g, "/")
        .replace(/[^0-9\+\-\*\/\.\(\)]/g, ""); // Allow only math characters
      
      if (!sanitized) return;

      // evaluate using safely built evaluator
      const result = Function(`"use strict"; return (${sanitized})`)();
      
      if (result === undefined || isNaN(result) || !isFinite(result)) {
        setDisplay("Erro");
        return;
      }

      const formattedResult = Number(result.toFixed(8)).toString();
      setEquation(display + " =");
      setDisplay(formattedResult);

      // Add to history
      setHistory(prev => [`${display} = ${formattedResult}`, ...prev.slice(0, 19)]);
    } catch (err) {
      setDisplay("Erro");
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(display);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const clearHistory = () => {
    setHistory([]);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div 
        ref={containerRef}
        className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg md:max-w-2xl shadow-2xl flex flex-col overflow-hidden max-h-[92vh] animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-rose-500/10 text-rose-400 rounded-xl">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <rect x="4" y="3" width="16" height="18" rx="2" />
                <line x1="9" y1="7" x2="15" y2="7" />
                <line x1="9" y1="11" x2="15" y2="11" />
                <line x1="9" y1="15" x2="15" y2="15" />
                <line x1="9" y1="19" x2="15" y2="19" />
              </svg>
            </div>
            <div>
              <h3 className="font-extrabold text-white text-sm md:text-base font-display">Calculadora Integrada</h3>
              <p className="text-[10px] text-slate-400">Comum e Científica para apoiar a pesagem e faturamentos</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 bg-slate-950/40 hover:bg-slate-850 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Panel (Grid: Left Calculator / Right History on desktop) */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
          
          {/* Main Calculator Screen & Buttons (8 cols on desktop) */}
          <div className="md:col-span-8 p-5 flex flex-col justify-between space-y-4">
            
            {/* Mode Switcher Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-850">
              <button
                onClick={() => setCalcMode("common")}
                className={`py-1.5 text-[10px] md:text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                  calcMode === "common" 
                    ? "bg-slate-800 text-white shadow-sm" 
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Comum
              </button>
              <button
                onClick={() => setCalcMode("scientific")}
                className={`py-1.5 text-[10px] md:text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                  calcMode === "scientific" 
                    ? "bg-slate-800 text-white shadow-sm" 
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Científica
              </button>
              <button
                onClick={() => setCalcMode("plate")}
                className={`py-1.5 text-[10px] md:text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                  calcMode === "plate" 
                    ? "bg-slate-800 text-white shadow-sm" 
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                CALCULAR CHAPA
              </button>
              <button
                onClick={() => setCalcMode("box")}
                className={`py-1.5 text-[10px] md:text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                  calcMode === "box" 
                    ? "bg-slate-800 text-white shadow-sm" 
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                CALCULAR CAIXA
              </button>
            </div>

            {calcMode === "common" || calcMode === "scientific" ? (
              <>
                {/* Display Readout */}
                <div className="bg-slate-950/70 border border-slate-850/60 rounded-2xl p-4 flex flex-col justify-end text-right min-h-[90px] font-mono relative overflow-hidden select-all">
                  {equation && (
                    <div className="text-slate-500 text-xs truncate mb-1">
                      {equation}
                    </div>
                  )}
                  <div className="text-white text-2xl md:text-3xl font-bold tracking-tight break-all scrollbar-thin">
                    {display}
                  </div>
                  
                  {/* Clipboard Action */}
                  <button 
                    onClick={handleCopy}
                    className="absolute top-2 left-2 p-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 rounded-lg text-slate-400 hover:text-white transition-all flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider cursor-pointer active:scale-95"
                    title="Copiar resultado"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>

                  {/* Mode indicator */}
                  <span className="absolute bottom-2 left-3 text-[8px] uppercase tracking-widest font-black text-slate-600">
                    {calcMode === "scientific" ? "Modo Científico" : "Modo Padrão"}
                  </span>
                </div>

                {/* Scientific Pad (only visible when in scientific mode) */}
                {calcMode === "scientific" && (
                  <div className="grid grid-cols-4 gap-1.5 animate-in slide-in-from-top-2 duration-150">
                    <button 
                      onClick={() => handleScientificFunction("sin")}
                      className="py-2.5 bg-slate-950 hover:bg-slate-800/80 text-rose-300 font-mono text-xs rounded-xl font-bold border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="Seno (em graus)"
                    >
                      sen
                    </button>
                    <button 
                      onClick={() => handleScientificFunction("cos")}
                      className="py-2.5 bg-slate-950 hover:bg-slate-800/80 text-rose-300 font-mono text-xs rounded-xl font-bold border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="Cosseno (em graus)"
                    >
                      cos
                    </button>
                    <button 
                      onClick={() => handleScientificFunction("tan")}
                      className="py-2.5 bg-slate-950 hover:bg-slate-800/80 text-rose-300 font-mono text-xs rounded-xl font-bold border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="Tangente (em graus)"
                    >
                      tan
                    </button>
                    <button 
                      onClick={() => handleScientificFunction("sqrt")}
                      className="py-2.5 bg-slate-950 hover:bg-slate-800/80 text-amber-400 font-mono text-xs rounded-xl font-bold border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="Raiz Quadrada"
                    >
                      √
                    </button>

                    <button 
                      onClick={() => handleScientificFunction("pow2")}
                      className="py-2.5 bg-slate-950 hover:bg-slate-800/80 text-slate-300 font-mono text-xs rounded-xl border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="Elevado ao Quadrado"
                    >
                      x²
                    </button>
                    <button 
                      onClick={() => handleScientificFunction("pow3")}
                      className="py-2.5 bg-slate-950 hover:bg-slate-800/80 text-slate-300 font-mono text-xs rounded-xl border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="Elevado ao Cubo"
                    >
                      x³
                    </button>
                    <button 
                      onClick={() => handleScientificFunction("inv")}
                      className="py-2.5 bg-slate-950 hover:bg-slate-800/80 text-slate-300 font-mono text-xs rounded-xl border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="1 sobre x"
                    >
                      1/x
                    </button>
                    <button 
                      onClick={() => handleScientificFunction("factorial")}
                      className="py-2.5 bg-slate-950 hover:bg-slate-800/80 text-amber-400 font-mono text-xs rounded-xl border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="Fatorial"
                    >
                      n!
                    </button>

                    <button 
                      onClick={() => handleScientificFunction("log")}
                      className="py-2.5 bg-slate-950 hover:bg-slate-800/80 text-slate-300 font-mono text-xs rounded-xl border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="Logaritmo Base 10"
                    >
                      log
                    </button>
                    <button 
                      onClick={() => handleScientificFunction("ln")}
                      className="py-2.5 bg-slate-950 hover:bg-slate-800/80 text-slate-300 font-mono text-xs rounded-xl border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="Logaritmo Natural"
                    >
                      ln
                    </button>
                    <button 
                      onClick={() => handleConstant("pi")}
                      className="py-2.5 bg-slate-950 hover:bg-slate-800/80 text-amber-400 font-mono text-xs rounded-xl border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="Número Pi"
                    >
                      π
                    </button>
                    <button 
                      onClick={() => handleConstant("e")}
                      className="py-2.5 bg-slate-950 hover:bg-slate-800/80 text-amber-400 font-mono text-xs rounded-xl border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="Constante de Euler"
                    >
                      e
                    </button>

                    <button 
                      onClick={() => handleNumber("(")}
                      className="py-2 bg-slate-950 hover:bg-slate-800/80 text-sky-400 font-mono text-xs rounded-xl border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                    >
                      (
                    </button>
                    <button 
                      onClick={() => handleNumber(")")}
                      className="py-2 bg-slate-950 hover:bg-slate-800/80 text-sky-400 font-mono text-xs rounded-xl border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                    >
                      )
                    </button>
                    <button 
                      onClick={() => handleScientificFunction("abs")}
                      className="py-2 bg-slate-950 hover:bg-slate-800/80 text-slate-300 font-mono text-xs rounded-xl border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="Valor Absoluto"
                    >
                      |x|
                    </button>
                    <button 
                      onClick={() => handleOperator("%")}
                      className="py-2 bg-slate-950 hover:bg-slate-800/80 text-rose-400 font-mono text-xs rounded-xl border border-slate-850/50 cursor-pointer active:scale-95 transition-all"
                      title="Módulo / Resto"
                    >
                      %
                    </button>
                  </div>
                )}

                {/* Standard Number & Operator Pad */}
                <div className="grid grid-cols-4 gap-2">
                  {/* Row 1: Clear, Backspace, ToggleSign, Divide */}
                  <button 
                    onClick={handleClear}
                    className="py-3.5 bg-slate-800/50 hover:bg-rose-950/40 hover:border-rose-900/40 text-rose-400 hover:text-rose-300 border border-slate-750 font-bold font-display text-sm rounded-xl cursor-pointer active:scale-95 transition-all"
                  >
                    C
                  </button>
                  <button 
                    onClick={handleBackspace}
                    className="py-3.5 bg-slate-800/50 hover:bg-slate-700 text-slate-300 border border-slate-750 font-bold text-sm rounded-xl flex items-center justify-center cursor-pointer active:scale-95 transition-all"
                    title="Apagar caractere"
                  >
                    ←
                  </button>
                  <button 
                    onClick={handleToggleSign}
                    className="py-3.5 bg-slate-800/50 hover:bg-slate-700 text-slate-300 border border-slate-750 font-bold text-sm rounded-xl cursor-pointer active:scale-95 transition-all"
                  >
                    ±
                  </button>
                  <button 
                    onClick={() => handleOperator("/")}
                    className="py-3.5 bg-rose-950/25 hover:bg-rose-950/55 border border-rose-900/30 text-rose-300 font-black text-base rounded-xl cursor-pointer active:scale-95 transition-all font-mono"
                  >
                    ÷
                  </button>

                  {/* Row 2: 7, 8, 9, Multiply */}
                  <button 
                    onClick={() => handleNumber("7")}
                    className="py-4 bg-slate-950 hover:bg-slate-800 border border-slate-850 text-white font-black text-sm rounded-xl font-mono cursor-pointer active:scale-95 transition-all"
                  >
                    7
                  </button>
                  <button 
                    onClick={() => handleNumber("8")}
                    className="py-4 bg-slate-950 hover:bg-slate-800 border border-slate-850 text-white font-black text-sm rounded-xl font-mono cursor-pointer active:scale-95 transition-all"
                  >
                    8
                  </button>
                  <button 
                    onClick={() => handleNumber("9")}
                    className="py-4 bg-slate-950 hover:bg-slate-800 border border-slate-850 text-white font-black text-sm rounded-xl font-mono cursor-pointer active:scale-95 transition-all"
                  >
                    9
                  </button>
                  <button 
                    onClick={() => handleOperator("*")}
                    className="py-4 bg-rose-950/25 hover:bg-rose-950/55 border border-rose-900/30 text-rose-300 font-black text-base rounded-xl cursor-pointer active:scale-95 transition-all font-mono"
                  >
                    ×
                  </button>

                  {/* Row 3: 4, 5, 6, Subtract */}
                  <button 
                    onClick={() => handleNumber("4")}
                    className="py-4 bg-slate-950 hover:bg-slate-800 border border-slate-850 text-white font-black text-sm rounded-xl font-mono cursor-pointer active:scale-95 transition-all"
                  >
                    4
                  </button>
                  <button 
                    onClick={() => handleNumber("5")}
                    className="py-4 bg-slate-950 hover:bg-slate-800 border border-slate-850 text-white font-black text-sm rounded-xl font-mono cursor-pointer active:scale-95 transition-all"
                  >
                    5
                  </button>
                  <button 
                    onClick={() => handleNumber("6")}
                    className="py-4 bg-slate-950 hover:bg-slate-800 border border-slate-850 text-white font-black text-sm rounded-xl font-mono cursor-pointer active:scale-95 transition-all"
                  >
                    6
                  </button>
                  <button 
                    onClick={() => handleOperator("-")}
                    className="py-4 bg-rose-950/25 hover:bg-rose-950/55 border border-rose-900/30 text-rose-300 font-black text-lg rounded-xl cursor-pointer active:scale-95 transition-all font-mono"
                  >
                    -
                  </button>

                  {/* Row 4: 1, 2, 3, Add */}
                  <button 
                    onClick={() => handleNumber("1")}
                    className="py-4 bg-slate-950 hover:bg-slate-800 border border-slate-850 text-white font-black text-sm rounded-xl font-mono cursor-pointer active:scale-95 transition-all"
                  >
                    1
                  </button>
                  <button 
                    onClick={() => handleNumber("2")}
                    className="py-4 bg-slate-950 hover:bg-slate-800 border border-slate-850 text-white font-black text-sm rounded-xl font-mono cursor-pointer active:scale-95 transition-all"
                  >
                    2
                  </button>
                  <button 
                    onClick={() => handleNumber("3")}
                    className="py-4 bg-slate-950 hover:bg-slate-800 border border-slate-850 text-white font-black text-sm rounded-xl font-mono cursor-pointer active:scale-95 transition-all"
                  >
                    3
                  </button>
                  <button 
                    onClick={() => handleOperator("+")}
                    className="py-4 bg-rose-950/25 hover:bg-rose-950/55 border border-rose-900/30 text-rose-300 font-black text-lg rounded-xl cursor-pointer active:scale-95 transition-all font-mono"
                  >
                    +
                  </button>

                  {/* Row 5: 0, Decimal, Equals */}
                  <button 
                    onClick={() => handleNumber("0")}
                    className="col-span-2 py-4 bg-slate-950 hover:bg-slate-800 border border-slate-850 text-white font-black text-sm rounded-xl font-mono cursor-pointer active:scale-95 transition-all"
                  >
                    0
                  </button>
                  <button 
                    onClick={handleDecimal}
                    className="py-4 bg-slate-950 hover:bg-slate-800 border border-slate-850 text-white font-black text-sm rounded-xl font-mono cursor-pointer active:scale-95 transition-all"
                  >
                    .
                  </button>
                  <button 
                    onClick={handleEvaluate}
                    className="py-4 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black text-lg rounded-xl shadow-lg shadow-emerald-500/10 cursor-pointer active:scale-[0.97] transition-all flex items-center justify-center gap-1"
                    title="Calcular"
                  >
                    <CornerDownLeft className="w-4 h-4 shrink-0" />
                    <span>=</span>
                  </button>
                </div>
              </>
            ) : calcMode === "plate" ? (
              /* STEEL PLATE CALCULATION FORM */
              <div className="flex-1 flex flex-col justify-between space-y-4 animate-in fade-in duration-150">
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Espessura (mm)
                      </label>
                      <input
                        type="number"
                        step="any"
                        placeholder="Ex: 9.5"
                        value={thickness}
                        onChange={(e) => setThickness(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/25"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Largura (mm)
                      </label>
                      <input
                        type="number"
                        step="any"
                        placeholder="Ex: 1200"
                        value={width}
                        onChange={(e) => setWidth(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/25"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Comprimento (mm)
                      </label>
                      <input
                        type="number"
                        step="any"
                        placeholder="Ex: 3000"
                        value={length}
                        onChange={(e) => setLength(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/25"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Quantidade Existente
                      </label>
                      <input
                        type="number"
                        step="1"
                        placeholder="Ex: 1"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/25"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Material / Densidade (g/cm³)
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        value={density}
                        onChange={(e) => setDensity(e.target.value)}
                        className="col-span-2 w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/25"
                      >
                        <option value="7.85">Aço Carbono (7.85)</option>
                        <option value="8.00">Aço Inoxidável (8.00)</option>
                        <option value="2.70">Alumínio (2.70)</option>
                        <option value="8.96">Cobre (8.96)</option>
                        <option value="8.50">Latão (8.50)</option>
                      </select>
                      <input
                        type="number"
                        step="any"
                        placeholder="7.85"
                        value={density}
                        onChange={(e) => setDensity(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/25"
                      />
                    </div>
                  </div>
                </div>

                {/* Weight Results Card */}
                <div className="bg-slate-950/70 border border-slate-850/60 rounded-2xl p-4 space-y-2 font-mono">
                  <div className="flex justify-between items-center text-[11px] text-slate-400">
                    <span>Peso Unitário:</span>
                    <span className="text-white font-semibold">
                      {((parseFloat(thickness) || 0) * (parseFloat(width) || 0) * (parseFloat(length) || 0) * (parseFloat(density) || 7.85) / 1000000).toLocaleString("pt-BR", { maximumFractionDigits: 3 })} kg
                    </span>
                  </div>
                  <div className="h-px bg-slate-800/60" />
                  <div className="flex justify-between items-end">
                    <span className="text-xs text-rose-400 font-bold">PESO TOTAL:</span>
                    <div className="text-right">
                      <div className="text-xl md:text-2xl font-black text-emerald-400 tracking-tight">
                        {((parseFloat(thickness) || 0) * (parseFloat(width) || 0) * (parseFloat(length) || 0) * (parseFloat(quantity) || 0) * (parseFloat(density) || 7.85) / 1000000).toLocaleString("pt-BR", { maximumFractionDigits: 3 })} kg
                      </div>
                      <div className="text-xs md:text-sm font-semibold text-slate-300">
                        {(((parseFloat(thickness) || 0) * (parseFloat(width) || 0) * (parseFloat(length) || 0) * (parseFloat(quantity) || 0) * (parseFloat(density) || 7.85) / 1000000) / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 6 })} t
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions Grid */}
                <div className="grid grid-cols-2 gap-2 text-[10px] font-bold uppercase tracking-wider">
                  <button
                    onClick={() => {
                      const kg = (parseFloat(thickness) || 0) * (parseFloat(width) || 0) * (parseFloat(length) || 0) * (parseFloat(quantity) || 0) * (parseFloat(density) || 7.85) / 1000000;
                      navigator.clipboard.writeText(kg.toFixed(3));
                      setCopiedPlate("kg");
                      setTimeout(() => setCopiedPlate(null), 1500);
                    }}
                    className="py-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-xl cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1.5"
                  >
                    {copiedPlate === "kg" ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copiado kg</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-500" />
                        <span>Copiar em kg</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      const tVal = ((parseFloat(thickness) || 0) * (parseFloat(width) || 0) * (parseFloat(length) || 0) * (parseFloat(quantity) || 0) * (parseFloat(density) || 7.85) / 1000000) / 1000;
                      navigator.clipboard.writeText(tVal.toFixed(6));
                      setCopiedPlate("t");
                      setTimeout(() => setCopiedPlate(null), 1500);
                    }}
                    className="py-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-xl cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1.5"
                  >
                    {copiedPlate === "t" ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copiado t</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-500" />
                        <span>Copiar em t</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      const kg = (parseFloat(thickness) || 0) * (parseFloat(width) || 0) * (parseFloat(length) || 0) * (parseFloat(quantity) || 0) * (parseFloat(density) || 7.85) / 1000000;
                      setDisplay(Number(kg.toFixed(3)).toString());
                      setEquation(`Chapa ${thickness}x${width}x${length}mm (x${quantity})`);
                      setCalcMode("common");
                    }}
                    className="py-2.5 bg-rose-950/20 hover:bg-rose-950/45 border border-rose-900/30 text-rose-300 rounded-xl cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1.5 col-span-2"
                  >
                    <span>Jogar na Calculadora</span>
                  </button>

                  <button
                    onClick={() => {
                      const kg = (parseFloat(thickness) || 0) * (parseFloat(width) || 0) * (parseFloat(length) || 0) * (parseFloat(quantity) || 0) * (parseFloat(density) || 7.85) / 1000000;
                      const tVal = kg / 1000;
                      const detailStr = `Chapa ${thickness}x${width}x${length}mm (x${quantity}) = ${kg.toLocaleString("pt-BR", { maximumFractionDigits: 3 })} kg (${tVal.toLocaleString("pt-BR", { maximumFractionDigits: 6 })} t)`;
                      setHistory(prev => [detailStr, ...prev.slice(0, 19)]);
                    }}
                    className="py-2.5 bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-500/20 text-emerald-400 hover:text-emerald-300 rounded-xl cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1.5 col-span-2"
                  >
                    <span>Salvar no Histórico</span>
                  </button>
                </div>
              </div>
            ) : (
              /* BOX CALCULATION FORM */
              <div className="flex-1 flex flex-col justify-between space-y-4 animate-in fade-in duration-150">
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Unidades por Caixa / Embalagem
                    </label>
                    <input
                      type="number"
                      step="any"
                      placeholder="Ex: 12"
                      value={unitsPerBox}
                      onChange={(e) => setUnitsPerBox(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/25"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Quantidade de Caixas
                    </label>
                    <input
                      type="number"
                      step="any"
                      placeholder="Ex: 5"
                      value={boxQuantity}
                      onChange={(e) => setBoxQuantity(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/25"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Unidades Avulsas (Opcional - Sobras)
                    </label>
                    <input
                      type="number"
                      step="any"
                      placeholder="Ex: 0"
                      value={looseUnits}
                      onChange={(e) => setLooseUnits(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/25"
                    />
                  </div>
                </div>

                {/* Weight Results Card */}
                <div className="bg-slate-950/70 border border-slate-850/60 rounded-2xl p-4 space-y-2 font-mono">
                  <div className="flex justify-between items-center text-[11px] text-slate-400">
                    <span>Multiplicação Base:</span>
                    <span className="text-white font-semibold">
                      {(parseFloat(unitsPerBox) || 0)} x {(parseFloat(boxQuantity) || 0)} = {((parseFloat(unitsPerBox) || 0) * (parseFloat(boxQuantity) || 0)).toLocaleString("pt-BR")} un
                    </span>
                  </div>
                  {looseUnits && parseFloat(looseUnits) > 0 && (
                    <div className="flex justify-between items-center text-[11px] text-slate-400">
                      <span>Mais Unidades Avulsas:</span>
                      <span className="text-emerald-400 font-semibold">
                        + {parseFloat(looseUnits).toLocaleString("pt-BR")} un
                      </span>
                    </div>
                  )}
                  <div className="h-px bg-slate-800/60" />
                  <div className="flex justify-between items-end">
                    <span className="text-xs text-rose-400 font-bold">TOTAL GERAL:</span>
                    <div className="text-right">
                      <div className="text-2xl md:text-3xl font-black text-emerald-400 tracking-tight">
                        {(((parseFloat(unitsPerBox) || 0) * (parseFloat(boxQuantity) || 0)) + (parseFloat(looseUnits) || 0)).toLocaleString("pt-BR")} <span className="text-xs font-semibold text-slate-300">unidades</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions Grid */}
                <div className="grid grid-cols-2 gap-2 text-[10px] font-bold uppercase tracking-wider">
                  <button
                    onClick={() => {
                      const total = ((parseFloat(unitsPerBox) || 0) * (parseFloat(boxQuantity) || 0)) + (parseFloat(looseUnits) || 0);
                      navigator.clipboard.writeText(total.toString());
                      setCopiedBox(true);
                      setTimeout(() => setCopiedBox(false), 1500);
                    }}
                    className="py-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-xl cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1.5 col-span-2"
                  >
                    {copiedBox ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-500" />
                        <span>Copiar Resultado</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      const total = ((parseFloat(unitsPerBox) || 0) * (parseFloat(boxQuantity) || 0)) + (parseFloat(looseUnits) || 0);
                      setDisplay(total.toString());
                      const equationText = looseUnits && parseFloat(looseUnits) > 0 
                        ? `(${unitsPerBox} x ${boxQuantity}) + ${looseUnits}`
                        : `${unitsPerBox} x ${boxQuantity}`;
                      setEquation(equationText);
                      setCalcMode("common");
                    }}
                    className="py-2.5 bg-rose-950/20 hover:bg-rose-950/45 border border-rose-900/30 text-rose-300 rounded-xl cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1.5 col-span-2"
                  >
                    <span>Jogar na Calculadora</span>
                  </button>

                  <button
                    onClick={() => {
                      const total = ((parseFloat(unitsPerBox) || 0) * (parseFloat(boxQuantity) || 0)) + (parseFloat(looseUnits) || 0);
                      const equationText = looseUnits && parseFloat(looseUnits) > 0 
                        ? `(${unitsPerBox} x ${boxQuantity}) + ${looseUnits}`
                        : `${unitsPerBox} x ${boxQuantity}`;
                      const detailStr = `${equationText} = ${total.toLocaleString("pt-BR")} unidades`;
                      setHistory(prev => [detailStr, ...prev.slice(0, 19)]);
                    }}
                    className="py-2.5 bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-500/20 text-emerald-400 hover:text-emerald-300 rounded-xl cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1.5 col-span-2"
                  >
                    <span>Salvar no Histórico</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar: History of Operations (4 cols on desktop, hidden or bottom on mobile depending on size) */}
          <div className="md:col-span-4 border-t md:border-t-0 md:border-l border-slate-800 bg-slate-950/30 p-5 flex flex-col h-[280px] md:h-auto overflow-hidden">
            <div className="flex items-center justify-between mb-3 shrink-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                Histórico
              </span>
              {history.length > 0 && (
                <button 
                  onClick={clearHistory}
                  className="text-[9px] text-rose-400 hover:text-rose-300 font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 scrollbar-thin">
              {history.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-4">
                  <HelpCircle className="w-7 h-7 text-slate-700 mb-2" />
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Nenhum cálculo registrado ainda. Use a calculadora para registrar.
                  </p>
                </div>
              ) : (
                history.map((item, index) => {
                  const parts = item.split(" = ");
                  return (
                    <div 
                      key={index} 
                      onClick={() => {
                        if (parts[1]) {
                          setDisplay(parts[1]);
                          setEquation(parts[0]);
                        }
                      }}
                      className="p-2.5 bg-slate-900 hover:bg-slate-850 border border-slate-800/60 rounded-xl cursor-pointer text-right font-mono transition-all group"
                      title="Clique para recuperar o valor"
                    >
                      <div className="text-[10px] text-slate-500 truncate group-hover:text-slate-400">
                        {parts[0]}
                      </div>
                      <div className="text-white text-xs font-bold truncate group-hover:text-emerald-400">
                        = {parts[1]}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

        {/* Keyboard Tips Footer */}
        <div className="bg-slate-950 border-t border-slate-850 px-6 py-2.5 text-center shrink-0">
          <p className="text-[9px] text-slate-500 font-medium">
            Atalhos: <span className="font-mono bg-slate-900 px-1 py-0.5 rounded border border-slate-800 text-slate-400">0-9</span>, <span className="font-mono bg-slate-900 px-1 py-0.5 rounded border border-slate-800 text-slate-400">.</span>, <span className="font-mono bg-slate-900 px-1 py-0.5 rounded border border-slate-800 text-slate-400">+</span>, <span className="font-mono bg-slate-900 px-1 py-0.5 rounded border border-slate-800 text-slate-400">-</span>, <span className="font-mono bg-slate-900 px-1 py-0.5 rounded border border-slate-800 text-slate-400">*</span>, <span className="font-mono bg-slate-900 px-1 py-0.5 rounded border border-slate-800 text-slate-400">/</span>, <span className="font-mono bg-slate-900 px-1 py-0.5 rounded border border-slate-800 text-slate-400">Enter</span> (=) e <span className="font-mono bg-slate-900 px-1 py-0.5 rounded border border-slate-800 text-slate-400">Backspace</span>
          </p>
        </div>
      </div>
    </div>
  );
};
