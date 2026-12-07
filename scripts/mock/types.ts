// Shared data shapes for the JFT-Basic mock-test pipeline (tests 22-28).
// The scraper writes these structures to prisma/seeds/data/mock_test_<N>.json and
// the Prisma seeder reads them back.

export type MockSectionKey = "vocabulary" | "conversation" | "listening" | "reading";

export interface MockOption {
  id: string;
  text: string;
}

export interface MockTranscriptLine {
  sp: string;
  jp: string;
}

export interface MockGroup {
  id: string;
  kind: "AUDIO" | "PASSAGE";
  passage: string | null;
  /** Relative asset path, e.g. audio/test22/listen_1.mp3 */
  audio: string | null;
  transcripts: MockTranscriptLine[] | null;
}

export interface MockQuestion {
  id: string;
  sourceId: string;
  /** 1-based global order inside the test */
  order: number;
  /** Decimal string with two places, e.g. "5.20" */
  marks: string;
  prompt: string;
  promptBn: string | null;
  /** Relative asset path, e.g. images/test23/q14.svg */
  image: string | null;
  groupId: string | null;
  options: MockOption[];
  correctOptionId: string;
  explanationBn: string | null;
}

export interface MockSection {
  id: string;
  key: MockSectionKey;
  title: string;
  instructions: string;
  questions: MockQuestion[];
}

export interface MockTest {
  id: string;
  number: number;
  titleBn: string;
  titleEn: string;
  kind: "FULL_MOCK";
  durationMin: number;
  scaleTo: number;
  passScore: number;
  courseSlug: string;
  sourceUrl: string;
  groups: MockGroup[];
  sections: MockSection[];
}

export interface MediaManifestEntry {
  type: "image" | "audio";
  url: string | null;
  bytes?: number;
  uploadedAt?: string;
}

export interface MediaManifest {
  generatedAt: string;
  assets: Record<string, MediaManifestEntry>;
}
