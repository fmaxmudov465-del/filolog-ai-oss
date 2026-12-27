import { createContext, useContext } from "react";
import type {
  ArchiveTab,
  FavoriteCouplet,
  FavoriteMaterial,
  FavoriteWord,
  PdfDocumentPayload,
  SavedAnalysisRecord,
} from "../types/filolog";

export interface LabActionsContextValue {
  saveRecord: (
    entry: Omit<SavedAnalysisRecord, "id" | "timestamp" | "isFavorite">
  ) => SavedAnalysisRecord;
  toggleRecordFavorite: (id: string) => void;
  isRecordFavorite: (id: string) => boolean;
  toggleWordFav: (item: Omit<FavoriteWord, "addedAt">) => void;
  isWordFav: (word: string) => boolean;
  toggleMaterialFav: (item: Omit<FavoriteMaterial, "addedAt">) => void;
  isMaterialFav: (id: string) => boolean;
  toggleCoupletFav: (item: Omit<FavoriteCouplet, "addedAt">) => void;
  isCoupletFav: (id: string) => boolean;
  getCoupletNote: (id: string) => string;
  updateCoupletNote: (id: string, note: string) => void;
  exportPdf: (payload: PdfDocumentPayload) => void;
  exportWord: (payload: PdfDocumentPayload) => void;
  notify: (type: "success" | "error" | "info", text: string) => void;
  openArchive: (tab?: ArchiveTab) => void;
  openUstoz: () => void;
  archiveCount: number;
  favoritesCount: number;
}

export const LabActionsContext = createContext<LabActionsContextValue | null>(
  null
);

export function useLabActions(): LabActionsContextValue {
  const ctx = useContext(LabActionsContext);
  if (!ctx) {
    throw new Error("useLabActions must be used inside LabActionsContext.Provider");
  }
  return ctx;
}
