import React, { useState } from "react";
import { LogIn, PackageOpen, LayoutGrid, CheckCircle2, Settings } from "lucide-react";
import { motion } from "motion/react";
import { SettingsModal } from "./SettingsModal";

interface LoginScreenProps {
  onLogin: () => void;
  isLoggingIn: boolean;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, isLoggingIn }) => {
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-200 px-4">
      {/* Background Decorative Accent */}
      <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1.5px)] [background-size:24px_24px] opacity-45 pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="max-w-md w-full relative z-10"
      >
        <div className="bg-slate-800/95 border border-slate-700/80 rounded-2xl p-8 shadow-2xl text-center backdrop-blur-md">
          
          {/* Visual Brand App Icon & Name */}
          <div className="inline-flex items-center justify-center p-3.5 bg-emerald-500 text-slate-950 rounded-2xl mb-6 shadow-lg shadow-emerald-500/20">
            <PackageOpen className="w-8 h-8" />
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-white mb-2 font-display">
            Estoque Integrado
          </h1>
          <p className="text-slate-400 text-sm mb-8 leading-relaxed max-w-sm mx-auto">
            Organize e movimente o seu estoque de materiais diretamente do seu Google Sheets com sincronização em tempo real.
          </p>

          {/* Benefits Feature Grid */}
          <div className="space-y-3.5 text-left mb-8 max-w-xs mx-auto border-t border-b border-slate-700/60 py-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <span className="text-xs text-slate-300">Cabeçalho com colunas identificadas</span>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <span className="text-xs text-slate-300">Entradas e saídas de estoque automatizadas</span>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <span className="text-xs text-slate-300">Integrado diretamente no seu Google Sheets</span>
            </div>

            {/* Configurações Button */}
            <div className="pt-3 border-t border-slate-700/40 mt-3">
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="w-full py-2.5 px-3 bg-slate-900 border border-slate-700 hover:border-slate-600 rounded-xl text-xs font-semibold text-slate-300 hover:text-white flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
              >
                <Settings className="w-3.5 h-3.5 text-emerald-400" />
                <span>Configurações</span>
              </button>
            </div>
          </div>

          {/* Sign in Button GSI Standard */}
          <button
            onClick={onLogin}
            disabled={isLoggingIn}
            className={`w-full relative flex items-center justify-center gap-3 py-3 px-4 border border-slate-700 rounded-xl font-semibold text-sm text-slate-200 bg-slate-900 hover:bg-slate-850 hover:border-slate-600 transition-all cursor-pointer select-none active:scale-[0.98] ${
              isLoggingIn ? "opacity-60 pointer-events-none" : ""
            }`}
          >
            {isLoggingIn ? (
              <div className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5 text-emerald-400" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Conectando...</span>
              </div>
            ) : (
              <>
                <div className="w-5 h-5 flex items-center justify-center">
                  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: "block", width: "18px", height: "18px" }}>
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                    <path fill="none" d="M0 0h48v48H0z"></path>
                  </svg>
                </div>
                <span className="font-semibold tracking-wide">Acessar com o Google</span>
              </>
            )}
          </button>

          <div className="mt-8 text-[11px] text-slate-500 font-mono uppercase tracking-wider">
            Acesso seguro via Google Drive API
          </div>
        </div>
      </motion.div>

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  );
};
