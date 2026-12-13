export const LANGUAGE_LABELS = {
    en: 'English',
    hi: 'हिन्दी',
    kn: 'ಕನ್ನಡ',
};
const SPEECH_LOCALES = {
    en: 'en-IN',
    hi: 'hi-IN',
    kn: 'kn-IN',
};
let cachedVoices = [];
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    cachedVoices = window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => {
        cachedVoices = window.speechSynthesis.getVoices();
    };
}
function pickVoice(locale) {
    const voices = cachedVoices.length ? cachedVoices : window.speechSynthesis.getVoices();
    if (!voices.length)
        return null;
    const lowerLocale = locale.toLowerCase();
    const langPrefix = lowerLocale.split('-')[0];
    const exactMatches = voices.filter((v) => v.lang.toLowerCase() === lowerLocale);
    const prefixMatches = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
    const pool = exactMatches.length ? exactMatches : prefixMatches;
    if (!pool.length)
        return null;
    return (pool.find((v) => /google|microsoft|natural/i.test(v.name)) ||
        pool[0]);
}
let activeAudio = null;

export function speak(text, lang, onEnd) {
    if (typeof window === 'undefined') {
        onEnd?.();
        return;
    }
    if (activeAudio) {
        activeAudio.onended = null;
        activeAudio.onerror = null;
        activeAudio.pause();
        activeAudio.src = '';
        activeAudio = null;
    }
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
    }
    let called = false;
    const finish = () => {
        if (called)
            return;
        called = true;
        onEnd?.();
    };
    const audio = new Audio(`/api/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(text)}`);
    activeAudio = audio;
    audio.onended = finish;
    audio.onerror = () => {
        if (activeAudio !== audio)
            return;
        finish();
    };
    audio.play().catch(() => {
        if (activeAudio === audio)
            finish();
    });
}
export const TRANSLATIONS = {
    en: {
        hello: 'Hello',
        patientSubtitle: 'Your daily memory games and reminders are ready. Choose a game below to begin.',
        caregiver: 'Caregiver',
        voiceOn: 'Voice On',
        voiceOff: 'Voice Off',
        back: 'Back',
        restart: 'Restart',
        level: 'Level',
        moves: 'Moves',
        nextLevel: 'Next Level',
        retry: 'Retry',
        playAgain: 'Play Again',
        games: {
            'match-pairs': {
                title: 'Match the Pairs',
                description: 'Flip cards to find and match all identical symbol pairs.',
                badge: 'Memory',
                startSpeech: 'Match the Pairs. Flip two cards at a time to find all matching pairs.',
                winSpeech: 'Well done! You matched all pairs.',
            },
            'color-sequence': {
                title: 'Color Sequence',
                description: 'Memorize the random color sequence before it vanishes, then enter it.',
                badge: 'Recall',
                startSpeech: 'Color Sequence. Memorize the colors before they vanish.',
                inputSpeech: 'Now tap the colors in order.',
                winSpeech: 'Great memory! You got all colors right.',
                loseSpeech: 'Not quite. Try again.',
            },
            'memory-blocks': {
                title: 'Memory Blocks',
                description: 'Remember which blocks light up on the grid and tap them.',
                badge: 'Visual',
                startSpeech: 'Memory Blocks. Remember which blocks light up.',
                guessSpeech: 'Now tap the blocks that were highlighted.',
                winSpeech: 'Nice! You found all blocks.',
                loseSpeech: 'Oops! That block was not highlighted.',
            },
            'path-match': {
                title: 'Path Match',
                description: 'Watch the path light up step-by-step and repeat it in order.',
                badge: 'Sequence',
                startSpeech: 'Path Match. Watch the path light up step by step.',
                inputSpeech: 'Now tap the tiles in the exact same order.',
                winSpeech: 'Perfect! You matched the path.',
                loseSpeech: 'Wrong step. Try again.',
            },
            'quick-tap': {
                title: 'Quick Tap',
                description: 'Tap the highlighted target as quickly as you can.',
                badge: 'Reflex',
                startSpeech: 'Quick Tap. Tap the green target as fast as you can.',
                winSpeech: 'Finished! Great job.',
            },
            'fish-trace': {
                title: 'Fish Trace',
                description: 'Watch the fish swim across the pond, then trace its path in order.',
                badge: 'Focus',
                startSpeech: 'Fish Trace. Watch where the fish swims.',
                traceSpeech: 'Now tap the spots in the same order.',
                winSpeech: 'Great! You traced the fish path.',
                loseSpeech: 'Not quite. Try again.',
            },
            'frog-leap': {
                title: 'Frog Leap',
                description: 'Help the green and amber frogs swap sides by hopping onto empty lily pads.',
                badge: 'Logic',
                startSpeech: 'Frog Leap. Tap a frog to hop onto an empty lily pad.',
                winSpeech: 'Well done! All frogs crossed safely.',
            },
        },
    },
    hi: {
        hello: 'नमस्ते',
        patientSubtitle: 'आपके दैनिक मेमोरी गेम और रिमाइंडर तैयार हैं। शुरू करने के लिए नीचे एक गेम चुनें।',
        caregiver: 'देखभालकर्ता',
        voiceOn: 'आवाज़ चालू',
        voiceOff: 'आवाज़ बंद',
        back: 'वापस',
        restart: 'फिर से शुरू',
        level: 'स्तर',
        moves: 'चालें',
        nextLevel: 'अगला स्तर',
        retry: 'फिर से कोशिश करें',
        playAgain: 'फिर से खेलें',
        games: {
            'match-pairs': {
                title: 'जोड़े मिलाएं',
                description: 'एक जैसे चिन्हों के जोड़े खोजने के लिए कार्ड पलटें।',
                badge: 'स्मृति',
                startSpeech: 'जोड़े मिलाएं। सभी जोड़े खोजने के लिए एक बार में दो कार्ड पलटें।',
                winSpeech: 'बहुत बढ़िया! आपने सभी जोड़े मिला लिए।',
            },
            'color-sequence': {
                title: 'रंग क्रम',
                description: 'रंगों के गायब होने से पहले उनका क्रम याद रखें, फिर चुनें।',
                badge: 'याददाश्त',
                startSpeech: 'रंग क्रम। रंगों के गायब होने से पहले उनका क्रम याद रखें।',
                inputSpeech: 'अब सही क्रम में रंग चुनें।',
                winSpeech: 'शानदार! आपने सभी रंग सही चुने।',
                loseSpeech: 'सही नहीं था। फिर से कोशिश करें।',
            },
            'memory-blocks': {
                title: 'मेमोरी ब्लॉक',
                description: 'ग्रिड पर कौन से ब्लॉक चमकते हैं याद रखें और उन पर टैप करें।',
                badge: 'दृश्य',
                startSpeech: 'मेमोरी ब्लॉक। याद रखें कि कौन से ब्लॉक चमकते हैं।',
                guessSpeech: 'अब उन ब्लॉकों पर टैप करें जो चमके थे।',
                winSpeech: 'बढ़िया! आपने सभी ब्लॉक ढूंढ लिए।',
                loseSpeech: 'ओह! वह ब्लॉक नहीं चमका था।',
            },
            'path-match': {
                title: 'रास्ता मिलाएं',
                description: 'कदम-दर-कदम चमकते रास्ते को देखें और उसी क्रम में दोहराएं।',
                badge: 'क्रम',
                startSpeech: 'रास्ता मिलाएं। कदम-दर-कदम चमकते रास्ते को देखें।',
                inputSpeech: 'अब उसी क्रम में टाइलों पर टैप करें।',
                winSpeech: 'बहुत अच्छे! आपने रास्ता सही मिलाया।',
                loseSpeech: 'गलत कदम। फिर से कोशिश करें।',
            },
            'quick-tap': {
                title: 'तेज़ टैप',
                description: 'हरे लक्ष्य पर जितनी जल्दी हो सके टैप करें।',
                badge: 'फुर्ती',
                startSpeech: 'तेज़ टैप। हरे लक्ष्य पर जितनी जल्दी हो सके टैप करें।',
                winSpeech: 'पूरा हुआ! बहुत बढ़िया।',
            },
            'fish-trace': {
                title: 'मछली का रास्ता',
                description: 'तालाब में मछली को तैरते देखें, फिर उसी क्रम में रास्ता चुनें।',
                badge: 'ध्यान',
                startSpeech: 'मछली का रास्ता। देखें कि मछली कहाँ तैरती है।',
                traceSpeech: 'अब उसी क्रम में स्थानों पर टैप करें।',
                winSpeech: 'बहुत बढ़िया! आपने मछली का रास्ता सही पहचाना।',
                loseSpeech: 'सही नहीं था। फिर से कोशिश करें।',
            },
            'frog-leap': {
                title: 'मेंढक छलांग',
                description: 'खाली पत्तों पर कूदकर हरे और पीले मेंढकों को दूसरी तरफ पहुँचाएं।',
                badge: 'तर्क',
                startSpeech: 'मेंढक छलांग। खाली पत्ते पर कूदने के लिए मेंढक पर टैप करें।',
                winSpeech: 'बहुत अच्छे! सभी मेंढक सुरक्षित पार हो गए।',
            },
        },
    },
    kn: {
        hello: 'ನಮಸ್ಕಾರ',
        patientSubtitle: 'ನಿಮ್ಮ ದೈನಂದಿನ ಮೆಮೊರಿ ಆಟಗಳು ಮತ್ತು ಜ್ಞಾಪನೆಗಳು ಸಿದ್ಧವಾಗಿವೆ. ಪ್ರಾರಂಭಿಸಲು ಕೆಳಗಿನ ಆಟವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
        caregiver: 'ಆರೈಕೆದಾರರು',
        voiceOn: 'ಧ್ವನಿ ಆನ್',
        voiceOff: 'ಧ್ವನಿ ಆಫ್',
        back: 'ಹಿಂದೆ',
        restart: 'ಮತ್ತೆ ಪ್ರಾರಂಭಿಸಿ',
        level: 'ಹಂತ',
        moves: 'ನಡೆಗಳು',
        nextLevel: 'ಮುಂದಿನ ಹಂತ',
        retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
        playAgain: 'ಮತ್ತೆ ಆಡಿ',
        games: {
            'match-pairs': {
                title: 'ಜೋಡಿಗಳನ್ನು ಹೊಂದಿಸಿ',
                description: 'ಒಂದೇ ರೀತಿಯ ಚಿಹ್ನೆಗಳ ಜೋಡಿಗಳನ್ನು ಹುಡುಕಲು ಕಾರ್ಡ್‌ಗಳನ್ನು ತಿರುಗಿಸಿ.',
                badge: 'ನೆನಪು',
                startSpeech: 'ಜೋಡಿಗಳನ್ನು ಹೊಂದಿಸಿ. ಎಲ್ಲಾ ಜೋಡಿಗಳನ್ನು ಹುಡುಕಲು ಎರಡು ಕಾರ್ಡ್‌ಗಳನ್ನು ತಿರುಗಿಸಿ.',
                winSpeech: 'ಶಭಾಷ್! ನೀವು ಎಲ್ಲಾ ಜೋಡಿಗಳನ್ನು ಹೊಂದಿಸಿದ್ದೀರಿ.',
            },
            'color-sequence': {
                title: 'ಬಣ್ಣಗಳ ಕ್ರಮ',
                description: 'ಬಣ್ಣಗಳು ಮರೆಯಾಗುವ ಮೊದಲು ಅವುಗಳ ಕ್ರಮವನ್ನು ನೆನಪಿಡಿ, ನಂತರ ಆಯ್ಕೆಮಾಡಿ.',
                badge: 'ಜ್ಞಾಪಕ',
                startSpeech: 'ಬಣ್ಣಗಳ ಕ್ರಮ. ಬಣ್ಣಗಳು ಮರೆಯಾಗುವ ಮೊದಲು ಕ್ರಮವನ್ನು ನೆನಪಿಡಿ.',
                inputSpeech: 'ಈಗ ಸರಿಯಾದ ಕ್ರಮದಲ್ಲಿ ಬಣ್ಣಗಳನ್ನು ಒತ್ತಿರಿ.',
                winSpeech: 'ಅದ್ಭುತ! ನೀವು ಎಲ್ಲಾ ಬಣ್ಣಗಳನ್ನು ಸರಿಯಾಗಿ ಆರಿಸಿದ್ದೀರಿ.',
                loseSpeech: 'ಸರಿಯಾಗಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
            },
            'memory-blocks': {
                title: 'ಮೆಮೊರಿ ಬ್ಲಾಕ್‌ಗಳು',
                description: 'ಗ್ರಿಡ್‌ನಲ್ಲಿ ಯಾವ ಬ್ಲಾಕ್‌ಗಳು ಬೆಳಗುತ್ತವೆ ಎಂಬುದನ್ನು ನೆನಪಿಟ್ಟು ಒತ್ತಿರಿ.',
                badge: 'ದೃಶ್ಯ',
                startSpeech: 'ಮೆಮೊರಿ ಬ್ಲಾಕ್‌ಗಳು. ಯಾವ ಬ್ಲಾಕ್‌ಗಳು ಬೆಳಗುತ್ತವೆ ಎಂಬುದನ್ನು ನೆನಪಿಡಿ.',
                guessSpeech: 'ಈಗ ಬೆಳಗಿದ ಬ್ಲಾಕ್‌ಗಳನ್ನು ಒತ್ತಿರಿ.',
                winSpeech: 'ಚೆನ್ನಾಗಿದೆ! ನೀವು ಎಲ್ಲಾ ಬ್ಲಾಕ್‌ಗಳನ್ನು ಕಂಡುಹಿಡಿದಿದ್ದೀರಿ.',
                loseSpeech: 'ಅಯ್ಯೋ! ಆ ಬ್ಲಾಕ್ ಬೆಳಗಿರಲಿಲ್ಲ.',
            },
            'path-match': {
                title: 'ದಾರಿ ಹೊಂದಿಸಿ',
                description: 'ಹಂತ ಹಂತವಾಗಿ ಬೆಳಗುವ ದಾರಿಯನ್ನು ನೋಡಿ ಮತ್ತು ಅದೇ ಕ್ರಮದಲ್ಲಿ ಒತ್ತಿರಿ.',
                badge: 'ಕ್ರಮ',
                startSpeech: 'ದಾರಿ ಹೊಂದಿಸಿ. ಹಂತ ಹಂತವಾಗಿ ಬೆಳಗುವ ದಾರಿಯನ್ನು ಗಮನಿಸಿ.',
                inputSpeech: 'ಈಗ ಅದೇ ಕ್ರಮದಲ್ಲಿ ಟೈಲ್‌ಗಳನ್ನು ಒತ್ತಿರಿ.',
                winSpeech: 'ಅತ್ಯುತ್ತಮ! ನೀವು ದಾರಿಯನ್ನು ಸರಿಯಾಗಿ ಹೊಂದಿಸಿದ್ದೀರಿ.',
                loseSpeech: 'ತಪ್ಪು ಹೆಜ್ಜೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
            },
            'quick-tap': {
                title: 'ವೇಗದ ಟ್ಯಾಪ್',
                description: 'ಹಸಿರು ಗುರಿಯನ್ನು ಸಾಧ್ಯವಾದಷ್ಟು ಬೇಗ ಒತ್ತಿರಿ.',
                badge: 'ವೇಗ',
                startSpeech: 'ವೇಗದ ಟ್ಯಾಪ್. ಹಸಿರು ಗುರಿಯನ್ನು ಸಾಧ್ಯವಾದಷ್ಟು ಬೇಗ ಒತ್ತಿರಿ.',
                winSpeech: 'ಮುಗಿಯಿತು! ಉತ್ತಮ ಕೆಲಸ.',
            },
            'fish-trace': {
                title: 'ಮೀನಿನ ದಾರಿ',
                description: 'ಕೊಳದಲ್ಲಿ ಮೀನು ಈಜುವುದನ್ನು ನೋಡಿ, ನಂತರ ಅದೇ ಕ್ರಮದಲ್ಲಿ ದಾರಿಯನ್ನು ಒತ್ತಿರಿ.',
                badge: 'ಗಮನ',
                startSpeech: 'ಮೀನಿನ ದಾರಿ. ಮೀನು ಎಲ್ಲಿ ಈಜುತ್ತದೆ ಎಂಬುದನ್ನು ಗಮನಿಸಿ.',
                traceSpeech: 'ಈಗ ಅದೇ ಕ್ರಮದಲ್ಲಿ ಜಾಗಗಳನ್ನು ಒತ್ತಿರಿ.',
                winSpeech: 'ಶಭಾಷ್! ನೀವು ಮೀನಿನ ದಾರಿಯನ್ನು ಸರಿಯಾಗಿ ಗುರುತಿಸಿದ್ದೀರಿ.',
                loseSpeech: 'ಸರಿಯಾಗಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
            },
            'frog-leap': {
                title: 'ಕಪ್ಪೆ ಜಿಗಿತ',
                description: 'ಖಾಲಿ ಎಲೆಗಳ ಮೇಲೆ ಜಿಗಿದು ಹಸಿರು ಮತ್ತು ಹಳದಿ ಕಪ್ಪೆಗಳನ್ನು ಬದಲಾಯಿಸಿ.',
                badge: 'ತರ್ಕ',
                startSpeech: 'ಕಪ್ಪೆ ಜಿಗಿತ. ಖಾಲಿ ಎಲೆಯ ಮೇಲೆ ಜಿಗಿಯಲು ಕಪ್ಪೆಯನ್ನು ಒತ್ತಿರಿ.',
                winSpeech: 'ಅದ್ಭುತ! ಎಲ್ಲಾ ಕಪ್ಪೆಗಳು ಸುರಕ್ಷಿತವಾಗಿ ದಾಟಿದವು.',
            },
        },
    },
};
