import type { Metadata } from "next";
import AppearanceForm from "./appearance-form";
import styles from "../admin.module.css";

export const metadata: Metadata = { title: "Giao diện | Khu phố 34" };

export default function AppearancePage() {
  return (
    <section className={styles.section} aria-labelledby="appearance-title">
      <h1 id="appearance-title">Giao diện</h1>
      <AppearanceForm />
    </section>
  );
}
