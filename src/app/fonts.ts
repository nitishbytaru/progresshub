import { Saira, Saira_Condensed, Saira_Semi_Condensed } from "next/font/google";

/** Race Day type: Saira for words, Semi Condensed for numbers, Condensed for the few biggest numbers. */
const saira = Saira({ variable: "--font-saira", subsets: ["latin"] });
const numbers = Saira_Semi_Condensed({ variable: "--font-numbers", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const display = Saira_Condensed({ variable: "--font-race-face", subsets: ["latin"], weight: ["800"] });

export const raceFonts = `${saira.variable} ${numbers.variable} ${display.variable}`;
