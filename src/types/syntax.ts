export type SyntaxTopicId =
  | "yigiq_yoyiq"
  | "sodda_qoshma"
  | "gap_bolaklari"
  | "ega_kesim"
  | "ikkinchi_darajali"
  | "atov_soz_gap"
  | "egali_egasiz"
  | "uyushiq_ajratilgan";

export interface SyntaxTopicDef {
  id: SyntaxTopicId;
  title: string;
  shortTitle: string;
  lessonRef: string;
  defaultPage: string;
  summary: string;
  isPrimaryActive: boolean;
  keywords: string[];
}

export interface TextbookChunk {
  id: string;
  topicIds: SyntaxTopicId[];
  lesson: string;
  title: string;
  page: number;
  pageLabel: string;
  kind: "rule" | "note" | "exercise" | "extracted";
  content: string;
}

export interface TextbookSource {
  id: string;
  title: string;
  shortTitle: string;
  authors?: string;
  publisher?: string;
  year?: string;
  isbn?: string;
  fileType: "pdf" | "docx" | "image" | "builtin";
  fileName?: string;
  pdfUrl?: string;
  totalPages: number;
  isBuiltIn: boolean;
  uploadedAt: string;
  chunks: TextbookChunk[];
}

export type SyntaxTokenRole =
  | "ega"
  | "kesim"
  | "aniqlovchi"
  | "toldiruvchi"
  | "hol"
  | "undalma"
  | "kiritma"
  | "boshqa";

export interface SyntaxToken {
  text: string;
  role: SyntaxTokenRole;
  roleLabel: string;
  subtype?: string;
  question?: string;
  linkedTo?: string;
  linkType?: string;
  explanation: string;
}

export interface SyntaxSecondaryMember {
  text: string;
  role: "aniqlovchi" | "to‘ldiruvchi" | "hol";
  subtype: string;
  question: string;
  linkedTo: string;
  connectionType?: string;
  explanation: string;
}

export interface SentenceSyntaxAnalysis {
  sentence: string;
  grammaticalBase: string;
  subject: {
    present: boolean;
    text: string;
    question: string;
    partOfSpeech: string;
    linkedTo?: string;
    note: string;
  };
  predicate: {
    text: string;
    type: string;
    structure: string;
    question?: string;
    note: string;
  };
  secondaryMembers: SyntaxSecondaryMember[];
  tokens: SyntaxToken[];
  sentenceType: "yig‘iq" | "yoyiq" | "murakkab_yoki_boshqa";
  sentenceTypeLabel: string;
  reasoning: string;
  relations: string[];
  textbookRule: string;
  sourceFound: boolean;
  sourceCitation: {
    sourceTitle: string;
    lesson: string;
    page: string;
    note: string;
  };
}

export interface SyntaxBatchResponse {
  results: SentenceSyntaxAnalysis[];
  sourceTitle: string;
  topicId: SyntaxTopicId;
  timestamp: string;
}

export interface StudentPartFeedback {
  partName: string;
  studentValue: string;
  expectedValue: string;
  status: "correct" | "partial" | "incorrect";
  explanation: string;
}

export interface StudentSyntaxCheckResult {
  sentence: string;
  overallStatus: "correct" | "partial" | "incorrect";
  scoreLabel: string;
  summary: string;
  feedbackItems: StudentPartFeedback[];
  mistakes: string[];
  referenceAnalysis: SentenceSyntaxAnalysis;
  encouragement: string;
}

export interface TextbookQaResult {
  answer: string;
  foundInSource: boolean;
  exactQuotes: string[];
  citations: {
    sourceTitle: string;
    lesson: string;
    page: string;
  }[];
  missingNote: string;
}

export interface SyntaxExampleItem {
  id: string;
  label: string;
  sentence: string;
  sourceNote: string;
  hint: string;
  category: "yigiq" | "yoyiq" | "murakkab" | "mashq";
}
