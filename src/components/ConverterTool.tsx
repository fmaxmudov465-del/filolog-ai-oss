import { useState } from "react";
import { ArrowLeft, Copy, Download, RefreshCw, FileText } from "lucide-react";
import { convertCyrillicToLatin, convertLatinToCyrillic } from "../lib/converter";
import { OrnamentalDivider } from "./Ornament";

interface ConverterToolProps {
  onBack: () => void;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

export function ConverterTool({ onBack, onNotify }: ConverterToolProps) {
  const [inputText, setInputText] = useState("");
  const [outputText, setOutputText] = useState("");
  const [mode, setMode] = useState<"latin-to-cyr" | "cyr-to-latin">("latin-to-cyr");

  const handleConvert = () => {
    if (!inputText.trim()) {
      setOutputText("");
      onNotify("info", "Iltimos, matn kiriting.");
      return;
    }
    if (mode === "latin-to-cyr") {
      setOutputText(convertLatinToCyrillic(inputText));
      onNotify("success", "Lotin yozuvidan kirillga o‘girildi.");
    } else {
      setOutputText(convertCyrillicToLatin(inputText));
      onNotify("success", "Kirill yozuvidan lotinga o‘girildi.");
    }
  };

  const handleCopy = () => {
    if (!outputText) return;
    navigator.clipboard.writeText(outputText);
    onNotify("success", "Natija nusxalandi.");
  };

  const handleDownloadWord = () => {
    if (!outputText) return;
    const html = `<html><head><meta charset="utf-8"><title>Konvertatsiya qilingan matn</title></head><body style="font-family: Arial, sans-serif; padding: 20px;"><h2>FILOLOG AI — Lotin-Kirill konvertori</h2><p>${outputText.replace(/\n/g, "<br/>")}</p></body></html>`;
    const blob = new Blob([html], { type: "application/msword;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "filolog_ai_konvertatsiya.doc";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify("success", "DOCX formatida yuklab olindi.");
  };

  return (
    <div className="paper-texture min-h-[calc(100vh-5rem)] pb-20 animate-view-enter">
      <div className="border-b border-gold/25 bg-parchment/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest cursor-pointer min-h-[36px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Bosh sahifa</span>
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
        <header className="text-center space-y-2">
          <p className="text-xs font-medium text-forest tracking-wide">
            O‘zbek yozuvi · Professional vosita
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
            Lotin-Kirill konvertori
          </h1>
          <p className="text-sm text-ink-muted max-w-xl mx-auto leading-relaxed">
            O‘zbek tiliga xos o‘, g‘, sh, ch, ng birikmalari hamda apostrof/tutuq belgilarini to‘g‘ri va ishonchli o‘g‘iring.
          </p>
          <OrnamentalDivider className="mt-4" />
        </header>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setMode("latin-to-cyr")}
            className={`px-4 py-2 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
              mode === "latin-to-cyr"
                ? "bg-forest text-ivory border-forest"
                : "bg-ivory-light text-ink border-gold/30"
            }`}
          >
            Lotin → Kirill
          </button>
          <button
            type="button"
            onClick={() => setMode("cyr-to-latin")}
            className={`px-4 py-2 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
              mode === "cyr-to-latin"
                ? "bg-forest text-ivory border-forest"
                : "bg-ivory-light text-ink border-gold/30"
            }`}
          >
            Kirill → Lotin
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-ink">
              Asl matn ({mode === "latin-to-cyr" ? "Lotin" : "Kirill"}):
            </label>
            <textarea
              rows={10}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                mode === "latin-to-cyr"
                  ? "O‘zbek tilining boy imlo qoidalari..."
                  : "Ўзбек тилининг бой имло қоидалари..."
              }
              className="w-full p-4 text-sm bg-ivory-light border border-gold/35 rounded-sm focus:outline-none focus:border-forest leading-relaxed"
            />
            <button
              type="button"
              onClick={handleConvert}
              className="w-full py-3 text-sm font-medium rounded-sm bg-forest text-ivory hover:bg-emerald transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Konvertatsiya qilish</span>
            </button>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-ink">
              Natija ({mode === "latin-to-cyr" ? "Kirill" : "Lotin"}):
            </label>
            <textarea
              rows={10}
              value={outputText}
              onChange={(e) => setOutputText(e.target.value)}
              placeholder="Konvertatsiya qilingan matn shu yerda chiqadi va uni tahrirlashingiz mumkin..."
              className="w-full p-4 text-sm bg-ivory-light border border-gold/35 rounded-sm focus:outline-none focus:border-forest leading-relaxed"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!outputText}
                className="flex-1 py-3 text-xs font-medium rounded-sm border border-gold/40 bg-ivory text-ink hover:bg-parchment transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Nusxalash</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadWord}
                disabled={!outputText}
                className="flex-1 py-3 text-xs font-medium rounded-sm border border-gold/40 bg-ivory text-ink hover:bg-parchment transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <FileText className="w-3.5 h-3.5 text-academic-blue" />
                <span>Word yuklash</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
