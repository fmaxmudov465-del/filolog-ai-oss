export type LabId =
  | "linguist"
  | "literary"
  | "lexicographer"
  | "poetry"
  | "editor"
  | "postmaker";

export type ArchiveLabKey = LabId | "mumtoz" | "ustoz" | "essay";

export type AppRoute =
  | "home"
  | "about"
  | "ustoz"
  | "essay"
  | "syntax"
  | "converter"
  | "testing"
  | "knowledge"
  | "journal"
  | "archive"
  | "dashboard"
  | "admin"
  | LabId;

export type AccessRole = "guest" | "user" | "admin";

export interface UsageSnapshot {
  role: AccessRole;
  isAdmin: boolean;
  emailVerified: boolean;
  used: number;
  limit: number;
  remaining: number;
  resetAt: string;
  rateLimitPerMinute: number;
  maintenanceMode: boolean;
  announcement: string;
}

export interface UserProfileDoc {
  uid: string;
  email: string;
  displayName: string;
  academicRole?: string;
  role: "user" | "admin";
  isDisabled: boolean;
  bio?: string;
  preferredScript?: "latin";
  photoURL?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SavedDocumentRecord {
  id: string;
  userId: string;
  title: string;
  category: "note" | "essay" | "analysis" | "vocabulary" | "reference";
  body: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeBaseDoc {
  id: string;
  title: string;
  category: "vocabulary" | "grammar" | "literature" | "reference";
  summary: string;
  content: string;
  layer?: string;
  example?: string;
  sourceNote?: string;
  published: boolean;
  authorUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformSettingsDoc {
  guestDailyLimit: number;
  registeredDailyLimit: number;
  rateLimitPerMinute: number;
  maintenanceMode: boolean;
  announcement: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface AiRequestLogEntry {
  id: string;
  timestamp: string;
  role: AccessRole;
  subjectTag: string;
  endpoint: string;
  lab: string;
  status: number;
  durationMs: number;
  errorCode?: string;
}

export interface AdminOverviewData {
  today: string;
  requestsToday: number;
  guestRequestsToday: number;
  userRequestsToday: number;
  adminRequestsToday: number;
  activeGuestsToday: number;
  activeUsersToday: number;
  totalLoggedRequests: number;
  errorCountRecent: number;
  dailySeries: { day: string; total: number; guests: number; users: number }[];
  settings: PlatformSettingsDoc;
}

export interface GuestUsageSummaryRow {
  guestTag: string;
  dayKey: string;
  requestCount: number;
  lastRequestAt: string;
}

export interface SystemStatusData {
  uptimeSeconds: number;
  nodeVersion: string;
  memoryRssMb: number;
  memoryHeapUsedMb: number;
  geminiConfigured: boolean;
  firebaseProjectId: string;
  storageWritable: boolean;
  checkedAt: string;
}

export interface SourceCitation {
  sourceName: string;
  author?: string;
  workTitle?: string;
  pageOrLink?: string;
  reliability: "tasdiqlangan" | "taxminiy" | "tasdiqlanmagan";
  note?: string;
}

export interface PdfSection {
  heading: string;
  body?: string;
  items?: string[];
  accent?: "default" | "fact" | "interpretation" | "uncertain";
}

export interface PdfDocumentPayload {
  title: string;
  subtitle: string;
  labLabel: string;
  timestamp: string;
  originalText?: string;
  sections: PdfSection[];
  sources?: SourceCitation[];
  footerNote?: string;
}

export interface SavedAnalysisRecord {
  id: string;
  lab: ArchiveLabKey;
  labLabel: string;
  mode: string;
  title: string;
  inputPreview: string;
  inputText: string;
  copyText: string;
  pdfPayload: PdfDocumentPayload;
  timestamp: string;
  isFavorite: boolean;
}

export type ArchiveTab =
  | "tarix"
  | "sevimli_tahlil"
  | "sevimli_bayt"
  | "sevimli_soz"
  | "sevimli_material";

export interface FavoriteWord {
  word: string;
  meaning: string;
  layer?: string;
  example?: string;
  addedAt: string;
}

export interface FavoriteMaterial {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  prompt?: string;
  targetLab: LabId;
  targetMode?: string;
  addedAt: string;
}

export interface FavoriteCouplet {
  id: string;
  lines: string;
  author: string;
  source: string;
  genre?: string;
  contextNote?: string;
  note?: string;
  targetLab: "literary" | "lexicographer" | "poetry";
  addedAt: string;
}

export interface CoupletEntry {
  id: string;
  authorId: string;
  author: string;
  source: string;
  genre: string;
  lines: string;
  keyWords?: string[];
  contextNote: string;
  sourceNote: string;
  showInLexicon?: boolean;
}

export interface UstozExample {
  label: string;
  text: string;
  commentary: string;
}

export interface UstozReference {
  title: string;
  type: string;
  note: string;
}

export interface UstozResult {
  title: string;
  field: string;
  definition: string;
  explanation: string;
  examples: UstozExample[];
  verifiedFacts: string[];
  interpretations: string[];
  uncertainInfo: string[];
  references: UstozReference[];
  followUpTopics: string[];
  knowledgeSources?: { id: string; title: string }[];
}

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  text: string;
}

export interface LinguistFinding {
  category: string;
  original: string;
  suggestion: string;
  explanation: string;
}

export interface LinguistResult {
  summary: string;
  detectedStyle: string;
  correctedText?: string;
  findings: LinguistFinding[];
  sections: { title: string; content: string }[];
  recommendations: string[];
  factNote?: string;
}

export interface LiteraryResult {
  title: string;
  overview: string;
  themeAndIdea: string;
  establishedFacts: string[];
  interpretations: string[];
  artisticDevices: { name: string; excerpt: string; effect: string }[];
  characterAndComposition: string;
  comparisonNote?: string;
  uncertaintyDisclaimer?: string;
}

export interface LexicographerStylisticFeatures {
  styles: string[];
  registerNote: string;
}

export interface LexicographerParonym {
  word: string;
  difference: string;
}

export interface LexicographerHomonym {
  word: string;
  meaning: string;
}

export interface ClassicalEquivalentDetail {
  term: string;
  explanation: string;
  sourceName?: string;
  sourceAuthor?: string;
  sourceWork?: string;
  pageOrLink?: string;
  verificationStatus: "tasdiqlangan" | "taxminiy" | "tasdiqlanmagan";
}

export interface LexicographerResult {
  word: string;
  partOfSpeech: string;
  pronunciationNote?: string;
  usageDomain?: string;
  stylisticFeatures?: LexicographerStylisticFeatures;
  meanings: string[];
  synonyms: string[];
  antonyms: string[];
  paronyms?: LexicographerParonym[];
  homonyms?: LexicographerHomonym[];
  etymology: {
    origin: string;
    certainty: string;
  };
  wordFormation: string;
  grammarNotes: string;
  examples: string[];
  literaryUsage: string;
  classicalEquivalents: string[];
  classicalDetails?: ClassicalEquivalentDetail[];
  sources?: SourceCitation[];
  knowledgeSources?: { id: string; title: string }[];
}

export interface PoetryResult {
  formAndMeter: {
    tradition: string;
    meterName: string;
    rhythmNote: string;
  };
  rhymeAndRadif: {
    rhymeScheme: string;
    radif: string;
    harmonyNote: string;
  };
  artisticDevices: { device: string; lineRef: string; analysis: string }[];
  imageryAndEmotion: string;
  thematicInterpretation: string;
  craftSuggestions: string[];
  note?: string;
}

export interface EditorResult {
  editedText: string;
  summary: string;
  changes: { before: string; after: string; reason: string }[];
  meaningPreservedNote: string;
}

export interface PostMakerResult {
  title: string;
  content: string;
  callToAction: string;
  hashtags: string[];
  interactiveOptions?: string[];
  correctAnswerNote?: string;
  factCheckNote?: string;
}

export interface FollowUpMessage {
  role: "user" | "assistant";
  text: string;
  timestamp: string;
}

export interface SessionHistoryItem {
  id: string;
  lab: LabId;
  mode: string;
  inputPreview: string;
  timestamp: string;
}

export interface ScholarProfile {
  name: string;
  role: string;
}

export interface ClassicalCommentaryResult {
  title: string;
  authorAndEra: string;
  executiveSummary: string;
  verifiedHistoricalFacts: string[];
  literaryAnalysis: string;
  keyWorksCommentary: { workTitle: string; note: string }[];
  interpretations: string[];
  uncertaintiesAndDebates: string[];
  studyDirections: string[];
  integrityNotice: string;
}

/* ---------- Essay Laboratory Types ---------- */

export type EssayMode = "create" | "check" | "mentor" | "certificate";

export type EssayMentorStep =
  | "topic_analysis"
  | "thesis"
  | "arguments"
  | "paragraphs"
  | "draft_review"
  | "final_summary";

export interface EssayCreateResult {
  title: string;
  essayTypeLabel: string;
  outline: string[];
  introduction: string;
  bodyParagraphs: string[];
  conclusion: string;
  arguments: string[];
  realWorldExamples: string[];
  fullEssay: string;
  styleNotes: string[];
  factualityNotice: string;
}

export interface EssayCheckIssue {
  category: string;
  severity: string;
  original: string;
  suggestion: string;
  explanation: string;
}

export interface EssayCheckResult {
  overallSummary: string;
  rubricChecks: { criterion: string; status: string; note: string }[];
  issues: EssayCheckIssue[];
  repeatedWords: { word: string; count: number; alternatives: string[] }[];
  logicAndCoherenceNote: string;
  introConclusionAlignment: string;
  correctedText: string;
  improvementPriorities: string[];
}

export interface EssayMentorResult {
  step: string;
  stepTitle: string;
  guidingExplanation: string;
  probingQuestions: string[];
  actionableTips: string[];
  feedbackOnStudentWork: string;
  sampleFrame: string;
  nextStepAdvice: string;
  checklist: string[];
}

export interface EssayCertificateCriterion {
  name: string;
  scoreLabel: string;
  percent: number;
  strengths: string;
  weaknesses: string;
  recommendation: string;
}

export interface EssayCertificateResult {
  estimatedScore: string;
  estimatedPercent: number;
  scoreExplanation: string;
  criteria: EssayCertificateCriterion[];
  keyDeficiencies: string[];
  improvementPlan: string[];
  officialDisclaimer: string;
}

/* ---------- Educational Experience & Learning Journal Types ---------- */

export type KnowledgeLevelId = "boshlangich" | "orta" | "yuqori";

export interface KnowledgeLevelInfo {
  id: KnowledgeLevelId;
  label: string;
  subtitle: string;
  minCount: number;
  maxCount: number | null;
  encouragement: string;
  recommendations: {
    title: string;
    description: string;
    route: AppRoute;
    mode?: string;
    prompt?: string;
  }[];
}

export interface DailyWordEntry {
  key: string;
  word: string;
  partOfSpeech: string;
  layer: string;
  meaning: string;
  originNote: string;
  originVerified: boolean;
  synonyms: string[];
  example: string;
  exampleNote: string;
  level: KnowledgeLevelId;
}

export interface DailyQuestionItem {
  id: string;
  category: string;
  level: KnowledgeLevelId;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceHint: string;
}

export interface DetectiveCase {
  id: string;
  kind: "shaxs" | "asar" | "qahramon";
  level: KnowledgeLevelId;
  title: string;
  clues: [string, string, string];
  options: string[];
  correctIndex: number;
  answerLabel: string;
  explanation: string;
  sourceHint: string;
  targetLab: LabId;
  targetMode?: string;
  followUpPrompt: string;
}

export interface FeaturedLiteraryTopic {
  id: string;
  label: string;
  title: string;
  summary: string;
  level: KnowledgeLevelId;
  targetLab: LabId;
  targetMode?: string;
  prompt: string;
}

export interface DiscoveryItem {
  id: string;
  kind: "laboratoriya" | "soz" | "mavzu" | "savol" | "detektiv" | "esse";
  kindLabel: string;
  title: string;
  summary: string;
  accent: "emerald" | "burgundy" | "gold" | "purple" | "blue" | "forest";
  actionLabel: string;
  route: AppRoute;
  prefillText?: string;
  prefillMode?: string;
  refId?: string;
}

export type JournalEntryKind =
  | "word"
  | "quiz"
  | "detective"
  | "analysis"
  | "activity";

export interface JournalEntry {
  id: string;
  kind: JournalEntryKind;
  itemKey: string;
  title: string;
  detail: string;
  level: KnowledgeLevelId;
  isCorrect?: boolean;
  score?: number;
  createdAt: string;
}


