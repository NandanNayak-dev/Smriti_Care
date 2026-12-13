import { createContext, useContext, useState, useCallback } from 'react';
import { TRANSLATIONS, speak } from './i18n';
const LanguageContext = createContext(null);
export function LanguageProvider({ children }) {
    const [lang, setLangState] = useState(() => {
        const saved = localStorage.getItem('smrithicare_lang');
        return saved === 'hi' || saved === 'kn' ? saved : 'en';
    });
    const [voiceEnabled, setVoiceEnabledState] = useState(() => {
        const saved = localStorage.getItem('smrithicare_voice');
        return saved !== 'false';
    });
    const setLang = useCallback((next) => {
        setLangState(next);
        localStorage.setItem('smrithicare_lang', next);
    }, []);
    const setVoiceEnabled = useCallback((enabled) => {
        setVoiceEnabledState(enabled);
        localStorage.setItem('smrithicare_voice', String(enabled));
        if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
    }, []);
    const speakText = useCallback((text, onEnd) => {
        if (voiceEnabled) {
            speak(text, lang, onEnd);
        }
        else {
            onEnd?.();
        }
    }, [voiceEnabled, lang]);
    return (<LanguageContext.Provider value={{
            lang,
            setLang,
            voiceEnabled,
            setVoiceEnabled,
            t: TRANSLATIONS[lang],
            speakText,
        }}>
      {children}
    </LanguageContext.Provider>);
}
export function useLanguage() {
    const ctx = useContext(LanguageContext);
    if (!ctx) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return ctx;
}
