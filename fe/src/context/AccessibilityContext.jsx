import { createContext, useContext, useState, useEffect } from "react";
import { MotionConfig } from "framer-motion";

const AccessibilityContext = createContext();

export function AccessibilityProvider({ children }) {
    const [preferences, setPreferences] = useState({
        highContrast: localStorage.getItem("a11y-high-contrast") === "true",
        largeText: localStorage.getItem("a11y-large-text") === "true",
        dyslexiaFont: localStorage.getItem("a11y-dyslexia-font") === "true",
        reduceMotion: localStorage.getItem("a11y-reduce-motion") === "true"
    });

    useEffect(() => {
        const body = document.body;
        
        // High Contrast
        if (preferences.highContrast) body.classList.add("high-contrast");
        else body.classList.remove("high-contrast");

        // Large Text
        if (preferences.largeText) body.classList.add("large-text");
        else body.classList.remove("large-text");

        // Dyslexia Font
        if (preferences.dyslexiaFont) body.classList.add("dyslexia-font");
        else body.classList.remove("dyslexia-font");

        // Reduce Motion
        if (preferences.reduceMotion) body.classList.add("reduce-motion");
        else body.classList.remove("reduce-motion");

        // Save to localStorage
        localStorage.setItem("a11y-high-contrast", preferences.highContrast);
        localStorage.setItem("a11y-large-text", preferences.largeText);
        localStorage.setItem("a11y-dyslexia-font", preferences.dyslexiaFont);
        localStorage.setItem("a11y-reduce-motion", preferences.reduceMotion);
    }, [preferences]);

    const togglePreference = (key) => {
        setPreferences(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const resetPreferences = () => {
        setPreferences({
            highContrast: false,
            largeText: false,
            dyslexiaFont: false,
            reduceMotion: false
        });
    };

    return (
        <AccessibilityContext.Provider value={{ preferences, togglePreference, resetPreferences }}>
            <MotionConfig 
                reducedMotion={preferences.reduceMotion ? "always" : "user"}
                transition={preferences.reduceMotion ? { 
                    duration: 0, 
                    delay: 0, 
                    staggerChildren: 0,
                    staggerDirection: 0
                } : undefined}
            >
                {children}
            </MotionConfig>
        </AccessibilityContext.Provider>
    );
}

export const useAccessibility = () => {
    const context = useContext(AccessibilityContext);
    if (!context) {
        throw new Error("useAccessibility must be used within an AccessibilityProvider");
    }
    return context;
};
