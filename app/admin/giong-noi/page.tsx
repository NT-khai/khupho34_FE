import type { Metadata } from "next";
import SpeechTool from "./speech-tool";
import styles from "./speech.module.css";

export const metadata: Metadata = {
  title: "Tạo giọng nói | Khu phố 34",
  robots: { index: false, follow: false },
};

export default function SpeechPage() {
  return (
    <section className={styles.page} aria-labelledby="speech-title">
      <h1 id="speech-title">Tạo giọng nói</h1>
      <SpeechTool />
    </section>
  );
}
