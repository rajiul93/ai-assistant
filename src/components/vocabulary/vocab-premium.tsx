"use client";

import { createContext, useContext } from "react";

/**
 * Whether this user may read words' explanations and example sentences (a running plan or trial,
 * or staff) — decided on the server for the page; `getVocabExtras` checks again before sending.
 */
const PremiumContext = createContext(false);
export const VocabPremium = PremiumContext.Provider;
export const useVocabPremium = () => useContext(PremiumContext);
