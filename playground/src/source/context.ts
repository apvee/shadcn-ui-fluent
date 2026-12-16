import { createContext } from "react";

// Keep both contexts stable when a demo and its source viewer refresh together.
export const SourceFile = createContext<string | undefined>(undefined);
export const Group = createContext<{ active: string | null; select: (id: string | null) => void } | null>(null);
