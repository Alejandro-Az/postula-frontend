// src/lib/i18n.ts

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import esCommon from '@/locales/es/common.json';
import enCommon from '@/locales/en/common.json';

void i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources: {
            es: { common: esCommon },
            en: { common: enCommon },
        },
        fallbackLng: 'en',
        defaultNS: 'common',
        ns: ['common'],
        interpolation: {
            escapeValue: false,
        },
        returnNull: false,
    });

export default i18n;
